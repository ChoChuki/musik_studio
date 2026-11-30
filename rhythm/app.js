(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const KEY = 'rhythm_lab_v1';
  const I18N = window.RHYTHM_I18N;
  const t = (key,vars={}) => {
    let msg=(I18N.translations[key]||{})[store?.language] || (I18N.translations[key]||{})['zh-CN'] || key;
    return msg.replace(/\{(\w+)\}/g,(_,$1)=>String(vars[$1]??''));
  };
  const INTRO = {
    pulse:'introPulse', silent:'introSilent', reading:'introReading'
  };
  const MODE_NAME = { pulse:'modePulse',silent:'modeSilent',reading:'modeReading',calibration:'modeCalibration' };
  const NOTE = {
    q:{dur:1,kind:'note',short:'1'},h:{dur:2,kind:'half',short:'2'},e:{dur:.5,kind:'eighth',short:'½'},
    dq:{dur:1.5,kind:'dotted',short:'1½'},rQ:{dur:1,kind:'restQ',short:'休1'},rE:{dur:.5,kind:'restE',short:'休½'}
  };
  const TEMPLATES = {
    4:{
      1:[['q','q','q','q'],['h','q','q'],['q','h','q'],['q','rQ','q','q'],['e','e','q','q','q'],['q','e','e','q','q'],['q','q','e','e','q'],['h','h'],['rQ','q','q','q'],['e','e','e','e','q','q'],['q','e','e','h'],['q','q','rQ','q']],
      2:[['dq','e','q','q'],['q','dq','e','q'],['e','q','e','q','q'],['q','e','q','e','q'],['e','rE','e','e','q','q'],['q','rE','e','q','q'],['e','e','dq','e','q'],['rE','e','q','e','e','q'],['dq','e','dq','e'],['rQ','e','e','dq','e']]
    },
    3:{
      1:[['q','q','q'],['h','q'],['q','h'],['e','e','q','q'],['q','e','e','q'],['rQ','q','q'],['q','rQ','q'],['e','e','e','e','q']],
      2:[['dq','e','q'],['q','dq','e'],['e','q','e','q'],['q','rE','e','q'],['rE','e','q','q'],['e','e','dq','e'],['e','rE','e','e','q'],['dq','e','e','e']]
    }
  };

  const defaultStore = { tempo:80,meter:4,difficulty:1,mode:'pulse',calibrationMs:null,history:[],language:null };
  let saved;
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { saved = {}; }
  const store = { ...defaultStore,...saved };
  store.language=Musik.language;
  store.history = Array.isArray(store.history) ? store.history.slice(0,200) : [];
  store.tempo = Math.max(40,Math.min(160,Number(store.tempo)||80));
  store.meter = [3,4].includes(Number(store.meter)) ? Number(store.meter) : 4;
  store.difficulty = [1,2].includes(Number(store.difficulty)) ? Number(store.difficulty) : 1;
  store.mode = INTRO[store.mode] ? store.mode : 'pulse';
  store.calibrationMs = Number.isFinite(store.calibrationMs) ? store.calibrationMs : null;
  let audio = null, session = null, measures = [], lastPatternKey = '', lastOutcome=null,viewState='ready';
  const viewKey='musik-suite-rhythm-view-v1';
  let startTicket=0,starting=false;
  function rememberRhythm(){
    Musik.write(viewKey,{mode:store.mode,meter:store.meter,difficulty:store.difficulty,pattern:lastPatternKey,outcome:lastOutcome,state:viewState});
  }
  function restoreRhythm(){
    const saved=Musik.read(viewKey), pool=TEMPLATES[store.meter][store.difficulty];
    if(saved && saved.mode===store.mode && saved.meter===store.meter && saved.difficulty===store.difficulty){
      const [a,b,meter,level]=String(saved.pattern).split('-').map(Number);
      if(meter===store.meter&&level===store.difficulty&&pool[a]&&pool[b]){measures=[pool[a].slice(),pool[b].slice()];lastPatternKey=saved.pattern;}
      if(saved.state==='done'&&saved.outcome?.raw&&Array.isArray(saved.outcome.raw.pairs)){
        lastOutcome=saved.outcome;viewState='done';
      }else if(['stopped','pattern'].includes(saved.state))viewState=saved.state;
    }
    if(!measures.length)makeMeasures();
  }
  const settingsControls = [...document.querySelectorAll('.tab'), $('minusTempo'),$('plusTempo'),$('tempoSlider'),$('meter'),$('difficulty'),$('startBtn'),$('regenerateBtn'),$('calibrateBtn'),$('testAudioBtn')];
  const duration = type => NOTE[type].dur;
  const fmt = n => Number(n).toFixed(0);
  const sign = n => n > 0 ? `+${fmt(n)}` : fmt(n);
  const median = vals => { if (!vals.length) return null; const x = [...vals].sort((a,b)=>a-b); const i=Math.floor(x.length/2); return x.length%2?x[i]:(x[i-1]+x[i])/2; };
  const round1 = n => Math.round(n*10)/10;
  function persist() { try { localStorage.setItem(KEY,JSON.stringify(store)); } catch {} }
  function setText(id,text) { $(id).textContent = text; }
  function translateStatic() {
    document.documentElement.lang=store.language;
    document.title=t('title')+' · Rhythm Lab';
    
    document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));
    document.querySelectorAll('[data-i18n-aria]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.i18nAria)));
    // Results headings are also updated when a completed session is revisited.
    setText('resultTitle',t('results'));


  }
  function switchLanguage(language) {
    if(!I18N.languages.includes(language))return;
    store.language=language;persist();translateStatic();updateSettings();updateHistory();
    if(session){
      setText('statusText',t(session.mode==='calibration'?'statusCalActive':'statusActive'));
      setText('padBig',t('padActive'));setText('padSmall',t('padActiveSmall'));
      updateSession(session);
    } else {
      const stateKey={ready:'ready',stopped:'statusStopped',done:'statusDone',pattern:'newRhythmStatus'}[viewState]||'ready';
      setText('statusText',t(stateKey));
      if(viewState==='done') {resetUI();setText('phaseTag',t('doneTag'));setText('phaseText',t('phaseDone'));}
      else resetUI();
    }
    if(lastOutcome){
      if(lastOutcome.calibration)showCalibration(lastOutcome.raw,lastOutcome.offset);
      else {showResult(lastOutcome.session,lastOutcome.raw);if(lastOutcome.session.mode==='reading')renderStaff(new Set(lastOutcome.raw.pairs.map(p=>lastOutcome.session.targets[p.i].noteIndex)));}
    }
  }

  function setRunning(running) {
    settingsControls.forEach(el=>el.disabled=running);
    $('startBtn').classList.toggle('hidden',running);
    $('stopBtn').classList.toggle('hidden',!running);
    $('tapPad').classList.toggle('live',running);
    $('tapPad').setAttribute('aria-disabled',String(!running));
  }
  function updateSettings() {
    setText('tempoValue',store.tempo); $('tempoSlider').value=store.tempo;
    $('meter').value=String(store.meter); $('difficulty').value=String(store.difficulty);
    document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.mode===store.mode)));
    setText('modeIntro',t(INTRO[store.mode]));
    $('difficultyGroup').classList.toggle('hidden',store.mode!=='reading');
    $('regenerateBtn').classList.toggle('hidden',store.mode!=='reading');
    $('staffArea').classList.toggle('hidden',store.mode!=='reading');
    setText('modeHint',t(store.mode==='silent' ? 'modeHintSilent' : store.mode==='reading' ? 'modeHintReading' : 'modeHintPulse'));
    setText('settingsHint',t(store.mode==='reading'?'hintSettingsReading':'hintSettings'));
    updateStats();
    if (store.mode==='reading') renderStaff();
  }
  function updateStats() {
    const recent = store.history.find(h=>h.mode!=='calibration');
    setText('statSessions',t('sessionsStat',{n:store.history.filter(h=>h.mode!=='calibration').length}));
    setText('statRecent',t('recentStat',{n:recent ? recent.hitRate+'%' : '—'}));
    setText('statCal',t('calStat',{n:store.calibrationMs===null?t('notSet'):sign(store.calibrationMs)+' ms'}));
  }
  function setMode(mode) { if(session||starting||!INTRO[mode]) return; store.mode=mode; lastOutcome=null;viewState='ready';$('resultCard').classList.remove('visible');persist(); updateSettings(); resetUI();setText('statusText',t('ready')); rememberRhythm(); }
  function makeMeasures() {
    const pool=TEMPLATES[store.meter][store.difficulty];
    let a,b,key;
    for(let i=0;i<15;i++) { a=Math.floor(Math.random()*pool.length); b=Math.floor(Math.random()*pool.length); if(a===b) continue; key=a+'-'+b+'-'+store.meter+'-'+store.difficulty; if(key!==lastPatternKey) break; }
    if(a===b) b=(a+1)%pool.length;
    measures=[pool[a].slice(),pool[b].slice()];
    for(const m of measures) { const sum=m.reduce((s,t)=>s+duration(t),0); if(Math.abs(sum-store.meter)>0.00001) throw new Error(`节奏模板拍数不正确: ${m} = ${sum}`); }
    lastPatternKey=`${a}-${b}-${store.meter}-${store.difficulty}`;
    rememberRhythm();
  }
  function noteOnsets() {
    let events=[];
    measures.forEach((m,bar)=> { let t=bar*store.meter; m.forEach(type=> { if(NOTE[type].kind.startsWith('rest')) { t+=duration(type); return; } events.push({beat:t,type,bar}); t+=duration(type); }); });
    return events;
  }
  // Hand-drawn SVG notation: five staff lines, treble clef, correctly proportioned note values and rests.
  function renderStaff(matchSet=null) {
    if(!measures.length) makeMeasures();
    const area=$('staffArea'); area.innerHTML='';
    let globalIdx=0;
    measures.forEach((measure,bar)=> {
      const box=document.createElement('div'); box.className='measure';
      const head=document.createElement('div'); head.className='measure-head'; head.innerHTML=`<span>${t('measureHead',{n:bar+1,m:store.meter})}</span><span>${t('beatsPerBar',{n:store.meter})}</span>`;
      box.appendChild(head);
      const NS='http://www.w3.org/2000/svg';
      const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 520 152');svg.setAttribute('role','img');svg.setAttribute('aria-label',t('measureAria',{n:bar+1,notes:measure.map(x=>t(({q:'quarter',h:'half',e:'eighth',dq:'dotted',rQ:'restQuarter',rE:'restEighth'})[x])).join('、')}));
      function add(tag,attrs,klass,textContent){const el=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs||{})) el.setAttribute(k,String(v)); if(klass)el.setAttribute('class',klass);if(textContent!==undefined)el.textContent=textContent;svg.appendChild(el);return el;}
      for(let i=0;i<5;i++)add('line',{x1:22,x2:501,y1:45+i*12,y2:45+i*12},'staff-line');
      add('line',{x1:500,x2:500,y1:45,y2:93,stroke:'#384b46','stroke-width':2});
      if(bar===0) {
        // Stylized treble clef, purely decorative; duration is encoded by notehead/stems.
        add('text',{x:23,y:101,'font-family':'Georgia, serif','font-size':64,fill:'#4c5d58'},null,'𝄞');
        add('text',{x:70,y:67,'font-family':'Georgia, serif','font-size':17,fill:'#46564e'},null,String(store.meter));
        add('text',{x:70,y:88,'font-family':'Georgia, serif','font-size':17,fill:'#46564e'},null,'4');
      }
      let beatCursor=0;
      const notesLeft=bar===0?108:57;
      const beatWidth=(478-notesLeft)/store.meter;
      measure.forEach(type => {
        const info=NOTE[type], x=notesLeft+(beatCursor+.24)*beatWidth, y=69;
        const isRest=info.kind.startsWith('rest');
        let paint='notemark';
        if(!isRest && matchSet) paint=matchSet.has(globalIdx)?'notehit':'notemiss';
        if(isRest && info.kind==='restQ') {
          add('path',{d:`M ${x+1} 48 l -7 12 l 7 10 l -6 9 l 9 7 l -6 6`,fill:'none','stroke-width':3.5,'stroke-linejoin':'round'},'notemark');
        } else if(isRest) {
          add('circle',{cx:x-3,cy:68,r:4.2},'notemark');
          add('path',{d:`M ${x} 68 L ${x+9} 53 L ${x+9} 90`,fill:'none','stroke-width':3},'notemark');
        } else {
          const half=info.kind==='half';
          const el=add('ellipse',{cx:x,cy:y,rx:10,ry:6.4,transform:`rotate(-19 ${x} ${y})`,fill:half?'#fffefa':undefined,'stroke-width':half?2.2:1},paint);
          if(half)el.style.fill='#fffefa';
          add('line',{x1:x+8.5,x2:x+8.5,y1:y-1,y2:31,'stroke-width':2.3},paint);
          if(info.kind==='eighth') add('path',{d:`M ${x+8.5} 31 Q ${x+30} 35 ${x+27} 51 Q ${x+25} 39 ${x+8.5} 39`,fill:'none','stroke-width':3},paint);
          if(info.kind==='dotted')add('circle',{cx:x+20,cy:y-4,r:2.8},paint);
          globalIdx++;
        }
        add('text',{x,y:125,'text-anchor':'middle'},'notation-label',isRest?t('restShort')+info.short.slice(1):info.short);
        beatCursor+=info.dur;
      });
      add('text',{x:485,y:143,'text-anchor':'end','font-size':10,fill:'#8b9891'},null,t('beatUnits'));
      box.appendChild(svg);area.appendChild(box);
    });
  }
  function ensureAudio() {
    if(!audio) { const AC=window.AudioContext||window.webkitAudioContext; if(!AC) throw new Error(t('noWebAudio')); audio=new AC({latencyHint:'interactive'});
      const ctx=audio;
      ctx.addEventListener('statechange',()=>{if(ctx===audio && session && ctx.state!=='running')stop();}); }
    return audio.resume().then(()=>audio);
  }
  function clickAt(when,accent=false) {
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(accent?1000:760,when);
    osc.frequency.exponentialRampToValueAtTime(accent?680:520,when+.048);
    gain.gain.setValueAtTime(.0001,when);
    gain.gain.exponentialRampToValueAtTime(accent?.18:.12,when+.003);
    gain.gain.exponentialRampToValueAtTime(.0001,when+.075);
    osc.connect(gain);gain.connect(audio.destination);osc.start(when);osc.stop(when+.083);
    osc.onended=()=>{try{osc.disconnect();gain.disconnect();}catch{}};
  }
  function makeSession(mode) {
    const meter=store.meter, beatSec=60/store.tempo;
    let lead=meter, totalBeats, targets=[], sounds=[], phases=[];
    if(mode==='pulse') {
      totalBeats=lead+4*meter;
      for(let b=0;b<totalBeats;b++)sounds.push(b);
      for(let b=lead;b<totalBeats;b++)targets.push({sec:b*beatSec,label:String(b-lead+1)});
      phases=[{start:0,end:lead,key:'phasePulseLead'},{start:lead,end:totalBeats,key:'phasePulseActive'}];
    } else if(mode==='silent') {
      const silentStart=lead+2*meter,silentEnd=silentStart+2*meter;
      totalBeats=silentEnd+meter;
      for(let b=0;b<totalBeats;b++)if(b<silentStart||b>=silentEnd)sounds.push(b);
      for(let b=silentStart;b<silentEnd;b++)targets.push({sec:b*beatSec,label:String(b-silentStart+1)});
      phases=[{start:0,end:lead,key:'phaseSilentLead'},{start:lead,end:silentStart,key:'phaseSilentGuide'},{start:silentStart,end:silentEnd,key:'phaseSilentMute'},{start:silentEnd,end:totalBeats,key:'phaseSilentReturn'}];
    } else if(mode==='reading') {
      totalBeats=lead+2*meter;
      for(let b=0;b<lead;b++)sounds.push(b);
      targets=noteOnsets().map((n,i)=>({sec:(lead+n.beat)*beatSec,label:String(i+1),noteIndex:i}));
      phases=[{start:0,end:lead,key:'phaseReadingLead'},{start:lead,end:totalBeats,key:'phaseReadingActive'}];
    } else { // calibration
      totalBeats=lead+3*meter;
      for(let b=0;b<totalBeats;b++)sounds.push(b);
      for(let b=lead;b<totalBeats;b++)targets.push({sec:b*beatSec,label:String(b-lead+1)});
      phases=[{start:0,end:lead,key:'phaseCalLead'},{start:lead,end:totalBeats,key:'phaseCalActive'}];
    }
    let spacing=Infinity;
    for(let i=1;i<targets.length;i++)spacing=Math.min(spacing,(targets[i].sec-targets[i-1].sec)*1000);
    const tolerance=mode==='calibration' ? Math.round(Math.min(350,beatSec*420,spacing*.48)) : Math.round(Math.min(210,beatSec*220,spacing*.43));
    const activeStart=targets.length?targets[0].sec:0;
    // Reading and silent-mode targets deliberately exclude rests/guide periods.
    return {mode,meter,tempo:store.tempo,difficulty:store.difficulty,beatSec,lead,totalBeats,targets,sounds,phases,tolerance,activeStart,activeEnd:mode==='silent'? (lead+4*meter)*beatSec : totalBeats*beatSec, taps:[], nextSound:0, audioStart:0, perfStart:0,timer:0,raf:0,done:false};
  }
  function resetUI() { setText('phaseTag',t('waiting')); setText('phaseText',t('initialPhase')); setText('tapCount',t('spaceTouch')); setText('padBig',t('padBig')); setText('padSmall',t('padSmall')); }
  async function begin(mode=store.mode) {
    if(session||starting) return;
    const ticket=++startTicket;
    starting=true;
    const startedMode=mode;
    $('resultCard').classList.remove('visible');lastOutcome=null;
    if(mode==='reading')renderStaff();
    try {
      await ensureAudio();
      if(session||ticket!==startTicket||document.hidden||!document.hasFocus())return;
      session=makeSession(startedMode);
      const s=session;
      s.audioStart=audio.currentTime+.22;
      s.perfStart=performance.now() + (s.audioStart-audio.currentTime)*1000;
      // Schedule the training clock against the audio timeline. A delayed animation
      // frame must not shorten the exercise. Stopping during the count-in credits zero.
      if(startedMode!=='calibration'){
        const from=s.lead*s.beatSec, delay=s.audioStart-audio.currentTime+from;
        TrainingTracker.beginPractice((s.activeEnd-from)*1000,delay*1000);
      }
      // Audio time is used for sound scheduling. Performance time is used for pointer/key timestamps.
      setRunning(true);viewState='active';
      setText('statusText',t(startedMode==='calibration'?'statusCalActive':'statusActive'));
      setText('padBig',t('padActive'));
      setText('padSmall',t('padActiveSmall'));
      $('statusText').closest('section').scrollIntoView({behavior:'auto',block:'start'});
      scheduleAudio(s);
      s.timer=window.setInterval(()=>scheduleAudio(s),25);
      function tick(){if(session!==s||s.done)return; updateSession(s);s.raf=requestAnimationFrame(tick);}
      tick();
    } catch(err) {
      if(ticket===startTicket){stop();setText('statusText',t('audioFail',{msg:err.message||String(err)}));setRunning(false);}
    } finally { if(ticket===startTicket)starting=false; }
  }
  function scheduleAudio(s) {
    if(session!==s||s.done)return;
    const ahead=audio.currentTime+.14;
    while(s.nextSound<s.sounds.length && s.audioStart+s.sounds[s.nextSound]*s.beatSec<=ahead) {
      const b=s.sounds[s.nextSound++];
      clickAt(s.audioStart+b*s.beatSec,b%s.meter===0);
    }
  }
  function updateSession(s) {
    const elapsed=(audio.currentTime-s.audioStart),beatPos=elapsed/s.beatSec;
    if(elapsed>=s.totalBeats*s.beatSec+.45){finish();return;}
    if(elapsed<0) {setText('phaseText',t('aboutToStart'));setText('phaseTag',t('preparing'));return;}
    const current=s.phases.find(p=>beatPos>=p.start&&beatPos<p.end) || s.phases.at(-1);
    const inCountIn=beatPos<s.lead;
    let display=t(current.key);
    if(inCountIn) display+=` · ${Math.floor(beatPos)+1}/${s.lead}`;
    // Crucially, NO visual beat position, progress bar, or remaining time in silent/reading phases.
    setText('phaseText',display);
    const phaseTag = s.mode==='silent'&&beatPos>=s.lead+2*s.meter&&beatPos<s.lead+4*s.meter?'muteTag':inCountIn?'leadTag':s.mode==='reading'?'readingTag':s.mode==='calibration'?'calTag':'activeTag';
    setText('phaseTag',t(phaseTag));
    setText('tapCount',t('tapCount',{n:s.taps.length}));
  }
  function tap(eventTime) {
    if(!session||session.done)return;
    const s=session;
    const now=performance.now();
    const inputTime=Number.isFinite(eventTime)&&Math.abs(now-eventTime)<2000?eventTime:now;
    const tapAt=inputTime-s.perfStart;
    const begin=s.activeStart*1000-220;
    const end=s.activeEnd*1000+Math.min(250,s.beatSec*300);
    if(tapAt>=begin&&tapAt<=end) s.taps.push(tapAt);
    $('tapPad').classList.add('pressed');
    window.setTimeout(()=>$('tapPad').classList.remove('pressed'),110);
    setText('tapCount',t('tapCount',{n:s.taps.length}));
  }
  function stop() {
    ++startTicket;starting=false;TrainingTracker.pause();
    const s=session;if(!s)return;
    s.done=true;clearInterval(s.timer);cancelAnimationFrame(s.raf);session=null;
    // Discard already-scheduled sounds; resuming a suspended context would replay them.
    if(audio){const old=audio;audio=null;old.close().catch(()=>{});}
    setRunning(false);viewState='stopped';lastOutcome=null;resetUI();setText('statusText',t('statusStopped'));
  }
  function matchEvents(targets,taps,tol,shift=0) {
    // Ordered dynamic programming: prefer more matches, then lower total absolute timing error.
    const A=targets.map(x=>x.sec*1000),B=taps.map(x=>x-shift),n=A.length,m=B.length;
    const memo=new Map();
    function solve(i,j) {
      if(i>=n||j>=m)return {hit:0,cost:0,pairs:[]};
      const key=i+','+j;if(memo.has(key))return memo.get(key);
      const a=solve(i+1,j),b=solve(i,j+1);
      let best=a.hit>b.hit||(a.hit===b.hit&&a.cost<=b.cost)?a:b;
      const err=B[j]-A[i];
      if(Math.abs(err)<=tol){const nxt=solve(i+1,j+1);const cand={hit:nxt.hit+1,cost:nxt.cost+Math.abs(err),pairs:[{i,j,error:err},...nxt.pairs]};if(cand.hit>best.hit||(cand.hit===best.hit&&cand.cost<best.cost))best=cand;}
      memo.set(key,best);return best;
    }
    const best=solve(0,0),hit=best.pairs.length;
    const errors=best.pairs.map(x=>x.error);
    const mae=hit?errors.reduce((a,b)=>a+Math.abs(b),0)/hit:null;
    const bias=hit?errors.reduce((a,b)=>a+b,0)/hit:null;
    return {pairs:best.pairs,hit,total:n,extras:m-hit,misses:n-hit,mae,bias,hitRate:n?Math.round(hit/n*100):0,errors};
  }
  function finish() {
    const s=session;if(!s||s.done)return;
    TrainingTracker.pause();
    s.done=true;clearInterval(s.timer);cancelAnimationFrame(s.raf);session=null;setRunning(false);
    const raw=matchEvents(s.targets,s.taps,s.tolerance,s.mode==='calibration'?0:(store.calibrationMs||0));
    if(s.mode==='calibration'){
      let offset=null;
      if(raw.hit>=Math.max(5,Math.ceil(raw.total*.5)))offset=median(raw.errors);
      if(offset!==null){store.calibrationMs=round1(offset);persist();}
      lastOutcome={calibration:true,raw,offset};showCalibration(raw,offset);
    } else {
      const entry={date:new Date().toISOString(),mode:s.mode,meter:s.meter,tempo:s.tempo,difficulty:s.mode==='reading'?s.difficulty:null,hit:raw.hit,total:raw.total,hitRate:raw.hitRate,mae:raw.mae===null?null:round1(raw.mae),bias:raw.bias===null?null:round1(raw.bias),extras:raw.extras,tolerance:s.tolerance,calibration:store.calibrationMs};
      store.history.unshift(entry);store.history=store.history.slice(0,200);persist();
      lastOutcome={calibration:false,session:s,raw};showResult(s,raw);
      if(s.mode==='reading')renderStaff(new Set(raw.pairs.map(p=>s.targets[p.i].noteIndex)));
      updateHistory();
    }
    viewState='done';rememberRhythm();resetUI();updateStats();setText('statusText',t('statusDone'));setText('phaseTag',t('doneTag'));setText('phaseText',t('phaseDone'));setText('tapCount',t('spaceTouch'));
  }
  function metric(value,label){return `<div class="metric"><div class="number">${value}</div><div class="caption">${label}</div></div>`;}
  function showCalibration(res,offset){
    $('resultCard').classList.add('visible');setText('resultTitle',t('calResults'));
    $('resultMetrics').innerHTML=metric(`${res.hit}/${res.total}`,t('validTaps'))+metric(offset===null?'—':`${sign(offset)} ms`,t('measuredOffset'))+metric(res.mae===null?'—':`${fmt(res.mae)} ms`,t('rawMae'));
    setText('resultFeedback',t(offset===null?'calFail':'calSaved'));
    $('errorSummary').innerHTML='<div class="calib-note">'+t('calNote')+'</div>';
  }
  function showResult(s,res){
    $('resultCard').classList.add('visible');setText('resultTitle',t('resultHeading',{mode:t(MODE_NAME[s.mode])}));
    $('resultMetrics').innerHTML=metric(`${res.hit}/${res.total}`,t('matched'))+metric(`${res.hitRate}%`,t('hitRate'))+metric(res.mae===null?'—':`${fmt(res.mae)} ms`,t('meanAbs'))+metric(res.bias===null?'—':`${sign(res.bias)} ms`,t('meanBias'))+metric(String(res.misses),t('misses'))+metric(String(res.extras),t('extras'));
    let msg=t('resultExplanation',{n:s.tolerance});
    if(s.mode==='silent') {
      const e=res.pairs;
      if(e.length>=2){const drift=e.at(-1).error-e[0].error;msg+=' '+t('silentDrift',{n:sign(drift)});}
      msg+=' '+t('silentOutside');
    }
    if(s.mode==='reading')msg+=' '+t('readingFeedback');
    if(store.calibrationMs===null)msg+=' '+t('notCalibrated');
    setText('resultFeedback',msg);
    const match=new Map(res.pairs.map(p=>[p.i,p.error]));
    let h='<div class="hint">'+t('errorHead')+'</div><div class="errors">';
    s.targets.forEach((t,i)=>{const err=match.get(i);h+=`<div class="error-cell ${err===undefined?'missing':''}"><span class="index">${i+1}</span><span class="val">${err===undefined?'—':sign(err)}</span></div>`;});
    $('errorSummary').innerHTML=h+'</div>';
  }
  function updateHistory(){
    const data=store.history.filter(h=>h.mode!=='calibration').slice(0,15);
    if(!data.length){$('historyContent').innerHTML='<div class="empty">'+t('historyEmpty')+'</div>';return;}
    let html='<table class="history-table"><thead><tr><th>'+t('histTime')+'</th><th>'+t('histMode')+'</th><th>BPM</th><th>'+t('histHit')+'</th><th>'+t('histError')+'</th><th class="hide-small">'+t('histExtra')+'</th></tr></thead><tbody>';
    for(const h of data){const d=new Date(h.date);const date=`${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
      html+=`<tr><td>${date}</td><td>${t(MODE_NAME[h.mode]||'modeGeneric')}</td><td>${h.tempo}</td><td>${h.hitRate}%</td><td>${h.mae===null?'—':fmt(h.mae)+'ms'}</td><td class="hide-small">${h.extras}</td></tr>`;
    }
    $('historyContent').innerHTML=html+'</tbody></table>';
  }
  function exportCSV(){
    if(!store.history.length){setText('statusText',t('exportEmpty'));return;}
    const fields=['date','mode','meter','tempo','difficulty','hit','total','hitRate','mae','bias','extras','tolerance','calibration'];
    const rows=[fields.join(',')];
    for(const h of store.history){rows.push(fields.map(f=>{const v=h[f]??'';return `"${String(v).replaceAll('"','""')}"`;}).join(','));}
    const blob=new Blob(['\ufeff'+rows.join('\r\n')],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='rhythm-lab-history.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  async function previewClick(){
    if(session)return;
    try {await ensureAudio();if(audio&&!document.hidden&&document.hasFocus())clickAt(audio.currentTime+.05,true);}
    catch(err){setText('statusText',t('previewFail',{msg:err.message||err}));}
  }
  Musik.onLanguage(switchLanguage);
  document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
  $('minusTempo').addEventListener('click',()=>{store.tempo=Math.max(40,store.tempo-5);persist();updateSettings();});
  $('plusTempo').addEventListener('click',()=>{store.tempo=Math.min(160,store.tempo+5);persist();updateSettings();});
  $('tempoSlider').addEventListener('input',e=>{store.tempo=Number(e.target.value);persist();updateSettings();});
  $('meter').addEventListener('change',e=>{store.meter=Number(e.target.value);makeMeasures();persist();updateSettings();});
  $('difficulty').addEventListener('change',e=>{store.difficulty=Number(e.target.value);makeMeasures();persist();updateSettings();});
  $('startBtn').addEventListener('click',()=>begin());
  $('stopBtn').addEventListener('click',stop);
  $('regenerateBtn').addEventListener('click',()=>{if(session)return;lastOutcome=null;viewState='pattern';makeMeasures();renderStaff();setText('statusText',t('newRhythmStatus'));});
  $('calibrateBtn').addEventListener('click',()=>begin('calibration'));
  $('testAudioBtn').addEventListener('click',previewClick);
  $('tapPad').addEventListener('pointerdown',e=>{e.preventDefault();tap(e.timeStamp);});
  document.addEventListener('keydown',e=>{if(e.code!=='Space'||e.repeat||!session)return; if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))return;e.preventDefault();tap(e.timeStamp);});
  $('exportBtn').addEventListener('click',exportCSV);
  $('clearBtn').addEventListener('click',()=>{if(session)return;if(!store.history.length)return;if(confirm(t('clearConfirm'))){store.history=[];lastOutcome=null;viewState='ready';$('resultCard').classList.remove('visible');persist();switchLanguage(store.language);rememberRhythm();}});
  function leaveRhythm(){stop();rememberRhythm();}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)leaveRhythm();});
  window.addEventListener('blur',()=>{if(session||starting)leaveRhythm();});
  window.addEventListener('pagehide',leaveRhythm);
  Musik.beforeLeave(leaveRhythm);
  restoreRhythm();switchLanguage(store.language);
})();
