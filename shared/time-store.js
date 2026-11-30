/* Local practice intervals. The synchronous journal survives closing a page while
 * its IndexedDB transaction is pending. Unioning intervals also deduplicates tabs. */
window.MusikTimeStore = (() => {
  'use strict';
  const journal = 'musik-time-window-v2:', dayMs = 86400000, tokyo = 9 * 3600000;
  const days = new Map();
  let total = 0, db = null, waitCount = 0;
  const dayStart = ms => Math.floor((ms + tokyo) / dayMs) * dayMs - tokyo;
  const dayName = ms => new Date(dayStart(ms) + tokyo).toISOString().slice(0,10);
  function valid(r) {
    return r && typeof r.id === 'string' && Number.isFinite(r.start) && Number.isFinite(r.end)
      && r.end > r.start && r.end-r.start <= dayMs && Math.abs(r.start) < 8e15 && Math.abs(r.end) < 8e15;
  }
  function merge(existing, additions) {
    const sorted = [...existing,...additions].sort((a,b) => a[0]-b[0]);
    const ranges = [];
    for (const [start,end] of sorted) {
      const previous = ranges.at(-1);
      if (previous && start <= previous[1]) previous[1] = Math.max(previous[1],end);
      else ranges.push([start,end]);
    }
    return ranges;
  }
  function include(day, ranges) {
    const prior = days.get(day);
    const joined = merge(prior?.ranges || [],ranges);
    const ms = joined.reduce((sum,[a,b])=>sum+b-a,0);
    total += ms - (prior?.ms || 0);
    days.set(day,{ranges:joined,ms});
  }
  function byDay(rows) {
    const result = new Map();
    for (const row of rows) {
      if (!valid(row)) continue;
      for (let start = row.start; start < row.end;) {
        const day = dayName(start), end = Math.min(row.end,dayStart(start)+dayMs);
        if (!result.has(day)) result.set(day,[]);
        result.get(day).push([start,end]); start=end;
      }
    }
    return result;
  }
  function observe(rows) { for (const [day,ranges] of byDay(rows)) include(day,ranges); }
  function snapshot(row) {
    if (!valid(row)) return;
    observe([row]);
    try { localStorage.setItem(journal+row.id,JSON.stringify(row)); }
    catch (_) { if (db) commit(db,[row],[row]).catch(Musik.timeStorageError); else Musik.timeStorageError(); }
  }
  function journalRows() {
    const rows = [];
    try {
      for (let i=0;i<localStorage.length;i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(journal)) { const row=Musik.read(key); if(valid(row)) rows.push(row); }
      }
    } catch (_) {}
    return rows;
  }
  function clearSaved(rows) {
    for (const row of rows) {
      try {
        const key = journal + row.id, saved = Musik.read(key);
        if (saved && saved.end <= row.end) localStorage.removeItem(key);
      } catch (_) {}
    }
  }
  const request = query => new Promise((resolve,reject) => {
    query.onsuccess = () => resolve(query.result);
    query.onerror = () => reject(query.error);
  });
  const complete = tx => new Promise((resolve,reject) => {
    tx.oncomplete = resolve; tx.onabort = tx.onerror = () => reject(tx.error);
  });
  async function commit(database, rows, pending, migration = false) {
    if (!rows.length && !migration) return;
    const stores = ['days','outbox',...(migration?['meta']:[])];
    const tx = database.transaction(stores,'readwrite'), done = complete(tx);
    const buckets = tx.objectStore('days'), outbox = tx.objectStore('outbox');
    for (const [day,ranges] of byDay(rows)) {
      const q = buckets.get(day);
      q.onsuccess = () => { buckets.put({day,ranges:merge(q.result?.ranges||[],ranges)}); };
    }
    const unique = new Map();
    for (const row of pending) if(valid(row) && (unique.get(row.id)?.end || 0)<row.end) unique.set(row.id,row);
    for (const row of unique.values()) {
      const q=outbox.get(row.id);
      q.onsuccess=()=>{ if (!q.result || q.result.end < row.end) outbox.put({id:row.id,start:row.start,end:row.end}); };
    }
    if (migration) tx.objectStore('meta').put(1,'legacy-v1');
    await done;
  }
  async function initialize() {
    const saved = Musik.read('musik-training-tracker-v1',{}) || {};
    const pending = [...(Array.isArray(saved.pending)?saved.pending:[]),saved.checkpoint].filter(valid);
    const legacy = [...(Array.isArray(saved.segments)?saved.segments:[]),...pending].filter(valid);
    const recovery = journalRows(); observe(recovery);
    try {
      const q = indexedDB.open('musik-suite-time-v2',1);
      q.onupgradeneeded = () => {
        q.result.createObjectStore('days',{keyPath:'day'});
        q.result.createObjectStore('outbox',{keyPath:'id'});
        q.result.createObjectStore('meta');
      };
      db = await request(q);
      db.onversionchange = () => db.close();
      if (!await request(db.transaction('meta').objectStore('meta').get('legacy-v1')))
        await commit(db,legacy,pending,true);
      const savedDays = await request(db.transaction('days').objectStore('days').getAll());
      for (const bucket of savedDays) include(bucket.day,bucket.ranges);
      await commit(db,recovery,recovery);
      clearSaved(recovery);
      waitCount = await request(db.transaction('outbox').objectStore('outbox').count());
    } catch (_) {
      // Browsers without IndexedDB can keep completed windows in the local journal.
      db=null; observe(legacy); waitCount=0;
    }
  }
  const ready = initialize();
  async function finish(row) {
    if (!valid(row)) return;
    snapshot(row);
    await ready;
    if (!db) return;
    try {
      await commit(db,[row],[row]); clearSaved([row]);
      waitCount = await request(db.transaction('outbox').objectStore('outbox').count());
    } catch (_) { /* The journal will be retried at next launch. */ }
  }
  window.addEventListener('storage', e => {
    if (e.key?.startsWith(journal) && e.newValue) {
      try {observe([JSON.parse(e.newValue)]);} catch (_) {}
    }
  });
  async function queued() {
    await ready;
    return db ? request(db.transaction('outbox').objectStore('outbox').getAll(null,30)) : [];
  }
  async function acknowledge(row) {
    if (!db) return;
    const tx=db.transaction('outbox','readwrite'), done=complete(tx), box=tx.objectStore('outbox');
    const q=box.get(row.id); q.onsuccess=()=>{if(q.result?.end <= row.end)box.delete(row.id);};
    await done; waitCount=await request(db.transaction('outbox').objectStore('outbox').count());
  }
  return {ready,dayName,snapshot,finish,queued,acknowledge,day:date=>days.get(date)?.ms||0,
    get total(){return total;},get pending(){return waitCount;}};
})();
