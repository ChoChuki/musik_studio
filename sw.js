'use strict';
const scope = self.registration.scope;
const prefix = 'musik-suite:' + scope + ':';
const cacheName = prefix + '1.0.1-note-practice';
const files = [
  "ear/answer-timer.js",
  "ear/ap-focus-model.js",
  "ear/ap-science.js",
  "ear/app.js",
  "ear/relative-course.js",
  "ear/styles.css",
  "ear/training-core.js",
  "ear/unified-copy.js",
  "ear/unified-model.js",
  "index.html",
  "manifest.webmanifest",
  "metronome/app.js",
  "metronome/apple-touch-icon.png",
  "metronome/audio.js",
  "metronome/display.js",
  "metronome/i18n.js",
  "metronome/icon-192.png",
  "metronome/icon-512.png",
  "metronome/rhythm.js",
  "metronome/styles.css",
  "notes/app.js",
  "notes/audio.js",
  "notes/i18n.js",
  "notes/music-core.js",
  "notes/styles.css",
  "notes/symbol-paths.js",
  "rhythm/app.js",
  "rhythm/i18n.js",
  "rhythm/styles.css",
  "shared/instruments.js",
  "shared/suite.css",
  "shared/suite.js",
  "shared/time-store.js",
  "shared/training-tracker.js",
  "shared/vendor/0000_JCLive_sf2_file.js",
  "shared/vendor/0400_JCLive_sf2_file.js",
  "shared/vendor/WebAudioFontPlayer.js"
];
const resources = new Set(files.map(path => new URL(path,scope).href));
const entry = new URL('index.html',scope).href;
self.addEventListener('install',event => {
  // Activate the completed visual update even if an existing tab is still open.
  // Do not reload an active training session; the next navigation uses the new cache.
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    await cache.addAll([...resources].map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for (const name of await caches.keys()) if (name.startsWith(prefix) && name!==cacheName) await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  url.hash='';url.search='';
  const key=event.request.mode==='navigate' && url.href===scope ? entry : url.href;
  if(!resources.has(key))return;
  event.respondWith(caches.open(cacheName).then(async cache=>await cache.match(key)||fetch(event.request)));
});
// Earlier trainers use this message for a user-initiated update outside practice.
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting();});
