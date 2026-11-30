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

test('shared clock excludes waiting and background, clips at deadlines, splits at Tokyo midnight and merges overlaps',async()=>{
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
  clock.beginPractice();now+=500;clock.pause();assert.equal(clock.summary().totalMs,0);
  app.app='rhythm';clock.beginPractice(1500,1000);now+=300;clock.pause();assert.equal(clock.summary().totalMs,0);
  clock.beginPractice(1500,200);now+=1800;clock.pause();assert.equal(clock.summary().totalMs,1500);
  app.app='notes';clock.beginPractice();now=midnight+500;doc.hidden=true;events.visibilitychange();
  const after=clock.summary();assert.equal(after.localMs,500);assert.equal(after.totalMs,2400);
  now+=60000;assert.equal(clock.summary().totalMs,after.totalMs);
  doc.hidden=false;app.app='ear';clock.beginAnswer(1200);now+=2100;clock.pause();assert.equal(clock.summary().localMs,1700);
  const end=now;ctx.MusikTimeStore.snapshot({id:'overlap',start:end-2000,end:end-1000});assert.equal(clock.summary().localMs,1700);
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
