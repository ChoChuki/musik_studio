/* Today's practice intervals (Tokyo time). A synchronous journal survives a
 * page close during IndexedDB writes. Unioning intervals deduplicates tabs. */
window.MusikTimeStore = (() => {
  'use strict';
  const journal = 'musik-time-window-v2:', legacyKey = 'musik-training-tracker-v1';
  const dayMs = 86400000, tokyo = 9 * 3600000;
  const dayStart = ms => Math.floor((ms + tokyo) / dayMs) * dayMs - tokyo;
  const dayName = ms => new Date(dayStart(ms) + tokyo).toISOString().slice(0,10);
  let currentDay = dayName(Date.now()), ranges = [], ms = 0, db = null, waitCount = 0;
  function valid(r) {
    return r && typeof r.id === 'string' && Number.isFinite(r.start) && Number.isFinite(r.end)
      && r.end > r.start && r.end-r.start <= dayMs && Math.abs(r.start) < 8e15 && Math.abs(r.end) < 8e15;
  }
  function todayRow(row) {
    if (!valid(row)) return null;
    const start = Math.max(row.start,dayStart(Date.now())), end = Math.min(row.end,dayStart(Date.now())+dayMs);
    return end>start ? {id:row.id,start,end} : null;
  }
  function merge(existing, additions) {
    const sorted = [...existing,...additions].sort((a,b) => a[0]-b[0]);
    const joined = [];
    for (const [start,end] of sorted) {
      const previous = joined.at(-1);
      if (previous && start <= previous[1]) previous[1] = Math.max(previous[1],end);
      else joined.push([start,end]);
    }
    return joined;
  }
  function include(day, additions) {
    rollover();
    if (day!==currentDay) return;
    ranges=merge(ranges,additions);
    ms=ranges.reduce((sum,[a,b])=>sum+b-a,0);
  }
  function observe(rows) {
    const clipped=rows.map(todayRow).filter(Boolean);
    include(dayName(Date.now()),clipped.map(r=>[r.start,r.end]));
  }
  function snapshot(row) {
    rollover(); row=todayRow(row); if (!row) return;
    observe([row]);
    try { localStorage.setItem(journal+row.id,JSON.stringify(row)); }
    catch (_) { if (db) commit(db,[row],[row]).catch(Musik.timeStorageError); else Musik.timeStorageError(); }
  }
  function journalRows() {
    const rows = [];
    try {
      const keys=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i));
      for (const key of keys) if (key?.startsWith(journal)) {
        const original=Musik.read(key), row=todayRow(original);
        if (!row) localStorage.removeItem(key);
        else { rows.push(row); if (row.start!==original.start||row.end!==original.end) localStorage.setItem(key,JSON.stringify(row)); }
      }
    } catch (_) {}
    return rows;
  }
  function trimLegacy() {
    const saved=Musik.read(legacyKey,null);
    if (!saved||typeof saved!=='object') return;
    // Keep current-day recovery data and the old connection settings only.
    const clean={endpoint:saved.endpoint||'',key:saved.key||''};
    for(const key of ['segments','pending']) if(Array.isArray(saved[key]))clean[key]=saved[key].map(todayRow).filter(Boolean);
    if(saved.checkpoint)clean.checkpoint=todayRow(saved.checkpoint);
    if(saved.remote?.date===dayName(Date.now()))clean.remote={date:saved.remote.date,ms:saved.remote.ms};
    Musik.write(legacyKey,clean);
  }
  function clearSaved(rows) {
    for (const row of rows) {
      try {
        const key=journal+row.id, saved=Musik.read(key);
        if (saved && saved.end<=row.end) localStorage.removeItem(key);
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
  async function prune(database) {
    const tx=database.transaction(['days','outbox'],'readwrite'), done=complete(tx);
    const dates=tx.objectStore('days').openCursor();
    dates.onsuccess=()=>{const c=dates.result;if(c){if(c.key!==dayName(Date.now()))c.delete();c.continue();}};
    const queued=tx.objectStore('outbox').openCursor();
    queued.onsuccess=()=>{const c=queued.result;if(c){const row=todayRow(c.value);if(!row)c.delete();else if(row.start!==c.value.start||row.end!==c.value.end)c.update(row);c.continue();}};
    await done;
    waitCount=await request(database.transaction('outbox').objectStore('outbox').count());
  }
  function rollover() {
    const date=dayName(Date.now()); if(date===currentDay)return;
    currentDay=date;ranges=[];ms=0;waitCount=0;
    journalRows();trimLegacy();
    if(db)prune(db).catch(Musik.timeStorageError);
  }
  async function commit(database, rows, pending, migration = false) {
    rows=rows.map(todayRow).filter(Boolean);pending=pending.map(todayRow).filter(Boolean);
    if (!rows.length && !migration) return;
    const stores=['days','outbox',...(migration?['meta']:[])];
    const tx=database.transaction(stores,'readwrite'), done=complete(tx);
    const buckets=tx.objectStore('days'), outbox=tx.objectStore('outbox');
    const day=dayName(Date.now());
    if(rows.length){const q=buckets.get(day);q.onsuccess=()=>{if(day===dayName(Date.now()))buckets.put({day,ranges:merge(q.result?.ranges||[],rows.map(r=>[r.start,r.end]))});};}
    const unique=new Map();
    for(const row of pending)if((unique.get(row.id)?.end||0)<row.end)unique.set(row.id,row);
    for(const row of unique.values()){
      const q=outbox.get(row.id);q.onsuccess=()=>{const current=todayRow(row);if(current&&(!q.result||q.result.end<current.end))outbox.put(current);};
    }
    if(migration)tx.objectStore('meta').put(1,'legacy-v1');
    await done;
  }
  async function initialize() {
    trimLegacy();
    const saved=Musik.read(legacyKey,{})||{};
    const pending=[...(Array.isArray(saved.pending)?saved.pending:[]),saved.checkpoint].filter(valid);
    const legacy=[...(Array.isArray(saved.segments)?saved.segments:[]),...pending].filter(valid);
    const recovery=journalRows();observe(recovery);
    try {
      const q=indexedDB.open('musik-suite-time-v2',1);
      q.onupgradeneeded=()=>{q.result.createObjectStore('days',{keyPath:'day'});q.result.createObjectStore('outbox',{keyPath:'id'});q.result.createObjectStore('meta');};
      db=await request(q);db.onversionchange=()=>db.close();
      if(!await request(db.transaction('meta').objectStore('meta').get('legacy-v1')))await commit(db,legacy,pending,true);
      await prune(db);
      const date=dayName(Date.now()), bucket=await request(db.transaction('days').objectStore('days').get(date));
      if(bucket)include(date,bucket.ranges);
      await commit(db,recovery,recovery);clearSaved(recovery);
      waitCount=await request(db.transaction('outbox').objectStore('outbox').count());
    } catch (_) {
      // If IndexedDB is unavailable, the journal and clipped legacy data remain.
      db=null;observe(legacy);waitCount=0;
    }
  }
  const ready=initialize();
  async function finish(row) {
    row=todayRow(row);if(!row)return;
    snapshot(row);await ready;if(!db)return;
    try {await commit(db,[row],[row]);clearSaved([row]);waitCount=await request(db.transaction('outbox').objectStore('outbox').count());}
    catch (_) { /* The journal will be retried at next launch. */ }
  }
  window.addEventListener('storage',e=>{if(e.key?.startsWith(journal)&&e.newValue){try{observe([JSON.parse(e.newValue)]);}catch(_){}}});
  async function queued(){await ready;rollover();if(!db)return [];await prune(db);return (await request(db.transaction('outbox').objectStore('outbox').getAll(null,30))).map(todayRow).filter(Boolean);}
  async function acknowledge(row){if(!db)return;const tx=db.transaction('outbox','readwrite'),done=complete(tx),box=tx.objectStore('outbox');const q=box.get(row.id);q.onsuccess=()=>{if(q.result?.end<=row.end)box.delete(row.id);};await done;waitCount=await request(db.transaction('outbox').objectStore('outbox').count());}
  return {ready,dayName,rollover,snapshot,finish,queued,acknowledge,day:date=>{rollover();return date===currentDay?ms:0;},get pending(){return waitCount;}};
})();
