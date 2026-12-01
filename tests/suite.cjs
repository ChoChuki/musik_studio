/* Run with node --test tests/suite.cjs. Exercises the shipped application files. */
'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const path=require('node:path'), fs=require('node:fs'), vm=require('node:vm'), crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const source=name=>fs.readFileSync(path.join(root,name),'utf8');
const locales=['zh-CN','zh-TW','en','de','nl','fr','it','ja','el'];
function sameKeys(actual,expected){assert.deepEqual([...actual].sort(),[...expected].sort());}
function tokens(value){return [...value.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();}

test('all four applications have complete dictionaries, including Dutch',()=>{
  const ctx=vm.createContext({window:{}});
  vm.runInContext(source('rhythm/i18n.js')+'\n'+source('ear/unified-copy.js'),ctx);
  const rhythm=ctx.window.RHYTHM_I18N;
  sameKeys(rhythm.languages,locales);
  for(const [k,row] of Object.entries(rhythm.translations)){
    sameKeys(Object.keys(row),locales);
    for(const lang of locales){assert.ok(row[lang],k+'/'+lang);assert.deepEqual(tokens(row[lang]),tokens(row.en));}
  }
  const ear=JSON.parse(vm.runInContext('JSON.stringify({locales:UNIFIED_LANGS,labels:UNIFIED_COPY})',ctx));
  sameKeys(ear.locales,locales);
  for(const m of source('index.html').matchAll(/data-i="([^"]+)"/g))assert.ok(ear.labels[m[1]],m[1]);
  for(const [k,values] of Object.entries(ear.labels))assert.ok(values.length===9&&values.every(Boolean),k);
  const metro=require('../metronome/i18n.js'),notes=require('../notes/i18n.js');
  sameKeys(Object.keys(metro),locales);sameKeys(notes.LANGUAGES,locales);
  for(const lang of locales){
    sameKeys(Object.keys(metro[lang]),Object.keys(metro.en));
    sameKeys(Object.keys(notes.DICT[lang]),Object.keys(notes.DICT.en));
    for(const value of Object.values(notes.DICT[lang]))assert.ok(value);
  }
  assert.equal(notes.note('nl','B',-1,4),'Bes4');assert.equal(notes.note('nl','B',0,4),'B4');
  assert.equal(notes.note('nl','F',1,4),'Fis4');assert.equal(notes.note('de','B',0,4),'H4');
});

test('both trainers use the original WebAudioFont player and both original sample banks',()=>{
  const hashes={'WebAudioFontPlayer.js':'f3f3bae5fa47140eecc0c72834d3b4eaed16ca108f891456aa2625b86d3fb07f',
    '0000_JCLive_sf2_file.js':'201b5e975e6dfd30937c2c153f226e2ca5e0c413b778b5a4a22318d24381765a',
    '0400_JCLive_sf2_file.js':'923d2f2a05ad6847a662fd3e7fd14599426dfc7d711e064e1d5d54acaa398166'};
  for(const [file,hash] of Object.entries(hashes))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'shared/vendor',file))).digest('hex'),hash);
  for(const name of ['ear/app.js','notes/audio.js'])assert.match(source(name),/MusikInstruments\.create\(/);
  const ctx={window:{}};vm.runInNewContext(source('notes/audio.js'),ctx);
  for(let midi=36;midi<=95;midi++){
    const chosen=ctx.window.ScoreAudio.chooseInstrument('violin',midi);
    assert.equal(chosen.instrument,midi<55?'piano':'violin');
    assert.equal(chosen.changed,midi<55);
  }
});

test('shared clock excludes background, clips timed drills, retains only today and allows unlimited pitch practice',async()=>{
  const disk=new Map(),events={},elements=new Map();
  const storage={get length(){return disk.size;},key:i=>[...disk.keys()][i]??null,getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)};
  const midnight=Date.parse('2026-11-30T00:00:00+09:00');let now=midnight-3000;
  class Clock extends Date{static now(){return now;}}
  const doc={hidden:false,hasFocus:()=>!doc.hidden,getElementById:id=>{
    if(id.startsWith('tracker'))return null;
    if(!elements.has(id))elements.set(id,{hidden:true});return elements.get(id);
  },addEventListener:(k,fn)=>{events[k]=fn;}};
  const app={app:'metronome',language:'nl',read:(k,d=null)=>JSON.parse(storage.getItem(k))??d,write:(k,v)=>storage.setItem(k,JSON.stringify(v)),timeStorageError:()=>assert.fail('unexpected storage error')};
  const ctx=vm.createContext({Musik:app,Date:Clock,document:doc,localStorage:storage,navigator:{},crypto,
    setInterval(){},clearTimeout(){},setTimeout(){},addEventListener:(k,fn)=>{events[k]=fn;}});
  ctx.window=ctx;vm.runInContext(source('shared/time-store.js'),ctx);vm.runInContext(source('shared/training-tracker.js'),ctx);
  const clock=ctx.TrainingTracker;await clock.ready;
  clock.beginPractice();now+=500;clock.pause();assert.equal(clock.summary().ms,0);
  app.app='rhythm';clock.beginPractice(1500,1000);now+=300;clock.pause();assert.equal(clock.summary().ms,0);
  clock.beginPractice(1500,200);now+=1800;clock.pause();assert.equal(clock.summary().ms,1500);
  app.app='notes';clock.beginPractice();now=midnight+500;doc.hidden=true;events.visibilitychange();
  const after=clock.summary();assert.equal(after.localMs,500);assert.equal(ctx.MusikTimeStore.day('2026-11-29'),0);assert.equal(after.ms,500);
  now+=60000;assert.equal(clock.summary().ms,after.ms);
  doc.hidden=false;app.app='ear';clock.resumePractice();now+=16000;clock.resumePractice();now+=2100;clock.pause();assert.equal(clock.summary().localMs,18600);
  const end=now;ctx.MusikTimeStore.snapshot({id:'overlap',start:end-2000,end:end-1000});assert.equal(clock.summary().localMs,18600);
  assert.equal('totalMs' in clock.summary(),false);
  assert.ok([...disk].filter(([k])=>k.startsWith('musik-time-window-v2:')).every(([,v])=>JSON.parse(v).start>=midnight));
  now+=86400000;assert.equal(clock.summary().ms,0);assert.equal([...disk.keys()].filter(k=>k.startsWith('musik-time-window-v2:')).length,0);
});

test('offline navigation and both instrument banks survive loss of network at a subdirectory URL',async()=>{
  const scope='https://example.test/musik/', hooks={}, content=new Map();
  let activated=false;
  const cache={async addAll(requests){for(const req of requests){
    const rel=new URL(req.url).pathname.slice('/musik/'.length);
    content.set(req.url,fs.readFileSync(path.join(root,rel)));
  }},async match(key){return content.get(String(key));}};
  const ctx={self:{registration:{scope},location:new URL(scope),clients:{claim(){}},skipWaiting(){assert.ok(content.has(scope+'shared/suite.css'));activated=true;},addEventListener:(k,fn)=>hooks[k]=fn},
    caches:{open:async()=>cache,keys:async()=>[]},Request,URL,fetch:()=>{throw Error('test network is offline');}};
  vm.runInNewContext(source('sw.js'),ctx);
  let installed;hooks.install({waitUntil:p=>installed=p});await installed;assert.ok(activated,'updated worker must activate after precaching');
  for(const file of ['','index.html?app=ear','shared/instruments.js','ear/app.js','rhythm/app.js','notes/app.js','metronome/app.js','shared/vendor/0000_JCLive_sf2_file.js','shared/vendor/0400_JCLive_sf2_file.js']){
    let response;hooks.fetch({request:{url:scope+file,mode:file===''||file.startsWith('index')?'navigate':'cors',method:'GET'},respondWith:p=>response=p});
    assert.ok((await response)?.length,file);
  }
});

test('pitch state transitions keep practice running until an actual review pause',async()=>{
  // Execute the actual Ear Trainer lifecycle functions, substituting only audio,
  // rendering, persistence and the shared clock so transitions can be deterministic.
  const js=source('ear/app.js');
  const chunk=(start,end)=>js.slice(js.indexOf(start),js.indexOf(end));
  let active=false, starts=0, pauses=0, timer=null;
  const tracker={resumePractice(){if(!active){active=true;starts++;}},pause(){if(active){active=false;pauses++;}}};
  const ctx=vm.createContext({instrumentMode:'violin',TrainingTracker:tracker,performance:{now:()=>100},Date,Math,
    setTimeout(fn){timer=fn;return 1;},clearTimeout(){timer=null;},
    audioContext:{currentTime:0,state:'running'},APFocusModel:{outputClock:()=>({when:1000})},PLAY_DURATION:.7,
    queueInstrumentNote:()=>({when:0}),TrainingCore:{rememberLabel(){}},S:{markLabel(){}},
    msg(){},tr:k=>k,feedbackText:()=>'',paintFeedback(){},saveRow(){},saveSession(){},render(){},
    U:{gradeAP:(target,guess,octave)=>({correct:target===guess,octaveCorrect:octave===4})},
    reviewAllowed:()=>true,canContinue:()=>true,newQuestion(){tracker.resumePractice();},clearPreviewMark(){}});
  vm.runInContext(`let testActive=true,phase='answer',session,trial,generation=0,nextTimer=null,deadline=null,onset=0,pickName=null,pickNameAt=null;
    function cancelAudio(){generation++;clearTimeout(nextTimer);nextTimer=null;}
    function setup(auto=true,blind=false){phase='answer';session={mode:'interval',auto,blind,total:0,correct:0,rows:[],known:[]};trial={size:5,target:64,reference:59,correct:false,octaveCorrect:null,timbre:'violin'};TrainingTracker.resumePractice();}`,ctx);
  vm.runInContext(chunk('function pauseReview(){','async function previewNotes(')+chunk('function submit(','function stop('),ctx);
  vm.runInContext('setup();submit(5);',ctx);assert.equal(active,true);assert.ok(timer);assert.equal(pauses,0);
  timer();assert.equal(active,true);assert.equal(starts,1);
  vm.runInContext('setup();submit(4);',ctx);assert.equal(active,false);assert.equal(timer,null);
  vm.runInContext('replay();',ctx);assert.equal(active,false);
  vm.runInContext('newQuestion();',ctx);assert.equal(active,true);
  vm.runInContext('setup(false);submit(5);',ctx);assert.equal(active,false);assert.equal(timer,null);
  vm.runInContext('setup(true,true);submit(5);',ctx);assert.equal(active,false);
  vm.runInContext('setup();submit("timeout");',ctx);assert.equal(active,false);
  vm.runInContext('setup();submit(5);pauseReview();',ctx);assert.equal(active,false);assert.equal(timer,null);
  assert.doesNotMatch(chunk('function cancelAudio(){','function renderHeldNotes('),/TrainingTracker\.pause/);
  assert.match(chunk('async function start(){','function newQuestion('),/TrainingTracker\.resumePractice\(\)/);
  assert.match(chunk('async function playTrial(','function feedbackText('),/TrainingTracker\.resumePractice\(\)/);
  assert.doesNotMatch(chunk('async function playTrial(','function feedbackText('),/TrainingTracker\.beginAnswer|TrainingTracker\.beginPractice/);
});
