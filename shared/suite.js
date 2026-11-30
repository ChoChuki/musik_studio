(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const languages = {'zh-CN':'简体中文','zh-TW':'繁體中文',en:'English',de:'Deutsch',nl:'Nederlands',fr:'Français',it:'Italiano',ja:'日本語',el:'Ελληνικά'};
  const copy = {
    'zh-CN':['切换应用','语言','今日训练','累计训练','节拍器','音感训练','节奏训练','读谱练习','无法打开应用，请重新加载页面。','练习时间无法保存到此设备。'],
    'zh-TW':['切換應用程式','語言','今日練習','累計練習','節拍器','音感訓練','節奏訓練','讀譜練習','無法開啟應用程式，請重新載入頁面。','無法將練習時間儲存到此裝置。'],
    en:['Switch app','Language','Practice today','Total practice','Metronome','Ear Trainer','Rhythm Trainer','Sight Reading','Could not open the app. Reload this page.','Practice time could not be saved on this device.'],
    de:['Anwendung wechseln','Sprache','Heute geübt','Übungszeit gesamt','Metronom','Gehörbildung','Rhythmustraining','Notenlesen','Die Anwendung konnte nicht geöffnet werden. Bitte lade die Seite neu.','Die Übungszeit konnte auf diesem Gerät nicht gespeichert werden.'],
    nl:['Oefening kiezen','Taal','Vandaag geoefend','Totaal geoefend','Metronoom','Gehoortraining','Ritmetrainer','Noten lezen','De toepassing kon niet worden geopend. Laad de pagina opnieuw.','De oefentijd kon niet op dit apparaat worden opgeslagen.'],
    fr:['Changer d’application','Langue','Pratique du jour','Pratique cumulée','Métronome','Éducation de l’oreille','Entraînement rythmique','Lecture de notes','Impossible d’ouvrir l’application. Rechargez cette page.','Impossible d’enregistrer le temps de pratique sur cet appareil.'],
    it:['Cambia applicazione','Lingua','Pratica di oggi','Pratica totale','Metronomo','Allenamento uditivo','Allenamento ritmico','Lettura delle note','Impossibile aprire l’applicazione. Ricarica la pagina.','Impossibile salvare il tempo di pratica su questo dispositivo.'],
    ja:['アプリを切り替え','言語','今日の練習','累計練習','メトロノーム','音感トレーニング','リズム練習','読譜練習','アプリを開けません。ページを再読み込みしてください。','この端末に練習時間を保存できませんでした。'],
    el:['Επιλογή εφαρμογής','Γλώσσα','Εξάσκηση σήμερα','Συνολική εξάσκηση','Μετρονόμος','Ακουστική εξάσκηση','Ρυθμική εξάσκηση','Ανάγνωση νοτών','Η εφαρμογή δεν άνοιξε. Φορτώστε ξανά τη σελίδα.','Δεν αποθηκεύτηκε ο χρόνος εξάσκησης σε αυτή τη συσκευή.']
  };
  const apps = ['metronome','ear','rhythm','notes'];
  const scripts = {
    metronome:['metronome/rhythm','metronome/audio','metronome/i18n','metronome/display','metronome/app'],
    ear:['shared/vendor/WebAudioFontPlayer','shared/instruments','ear/training-core','ear/answer-timer','ear/ap-science','ear/ap-focus-model','ear/relative-course','ear/unified-model','ear/unified-copy','ear/app'],
    rhythm:['rhythm/i18n','rhythm/app'],
    notes:['shared/vendor/WebAudioFontPlayer','shared/instruments','ear/answer-timer','notes/music-core','notes/symbol-paths','notes/i18n','notes/audio','notes/app']
  };
  function read(key, fallback = null) {
    try { const raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); }
    catch (_) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (_) { return false; }
  }
  function normalize(locale) {
    if (!locale || typeof locale !== 'string') return null;
    if (/^zh([_-]|$)/i.test(locale)) return /hant|tw|hk|mo/i.test(locale) ? 'zh-TW' : 'zh-CN';
    const code = locale.toLowerCase().split(/[-_]/)[0];
    return Object.hasOwn(languages, code) ? code : null;
  }
  const lastKey = 'musik-suite-app-v1', localeKey = 'musik-suite-language-v1';
  const requested = new URLSearchParams(location.search).get('app');
  const last = apps.includes(requested) ? requested : read(lastKey);
  const app = apps.includes(last) ? last : 'metronome';
  let oldEarLanguage;
  try { oldEarLanguage = localStorage.getItem('earTrainerLanguage'); } catch (_) {}
  let locale = [read(localeKey),read('musik-metronome.settings.v1')?.language,read('note-studio-language-v2'),
    oldEarLanguage,read('rhythm_lab_v1')?.language,...(navigator.languages || []),navigator.language]
    .map(normalize).find(Boolean) || 'zh-CN';
  let leaving = false;
  const leaveHandlers = [], languageHandlers = [];
  const appSelect = $('musik-app'), langSelect = $('musik-language');
  for (const key of apps) appSelect.add(new Option('', key));
  for (const [key, name] of Object.entries(languages)) langSelect.add(new Option(name, key));
  appSelect.setAttribute('aria-labelledby','musik-app-label');langSelect.setAttribute('aria-labelledby','musik-language-label');
  function translate(lang) {
    if (!Object.hasOwn(languages, lang)) return;
    locale = lang; document.documentElement.lang = lang;
    const labels = copy[lang];
    for (const [i, key] of ['app','language','today','total'].entries()) $('musik-' + key + '-label').textContent = labels[i];
    for (const [i, option] of [...appSelect.options].entries()) option.textContent = labels[4+i];
    document.title = labels[4+apps.indexOf(app)] + ' · Musik';
    appSelect.value = app; langSelect.value = lang;
    window.TrainingTracker?.setLanguage(lang);
    for (const handler of languageHandlers) handler(lang);
  }
  function showError(index) { const node = $('musik-error'); node.textContent = copy[locale][index]; node.hidden = false; }
  async function openApp(next, restart = false) {
    if (leaving || !apps.includes(next) || (!restart && next === app)) return;
    leaving = true; appSelect.disabled = true;
    rememberScreen();
    window.TrainingTracker?.pause();
    try {
      for (const handler of leaveHandlers) await handler();
    } finally {
      const saved = write(lastKey, next);
      // The regular entry URL is stable for bookmarks and installed launches.
      const url = new URL(location.href);
      url.searchParams.delete('app');
      if (!saved) url.searchParams.set('app', next);
      if (url.href === location.href) location.reload();
      else location.replace(url.href);
    }
  }
  function rememberScreen() {
    const details = {};
    for (const el of document.querySelectorAll('[data-remember-open][id]')) details[el.id] = el.open;
    write('musik-screen-v1-' + app, {details, scroll: Math.round(window.scrollY)});
  }
  function restoreScreen() {
    const saved = read('musik-screen-v1-' + app);
    if (!saved) return;
    for (const el of document.querySelectorAll('[data-remember-open][id]')) el.open = saved.details?.[el.id] === true;
    if (saved.scroll > 0) requestAnimationFrame(() => window.scrollTo(0, saved.scroll));
  }
  function loadScript(path) {
    return new Promise((resolve,reject) => {
      const el = document.createElement('script'); el.src = './' + path + '.js';
      el.async = false; el.onload = resolve; el.onerror = reject; document.head.append(el);
    });
  }
  window.Musik = {app, read, write, get language(){return locale;}, get name(){return copy[locale][4+apps.indexOf(app)];},
    onLanguage:fn=>languageHandlers.push(fn), beforeLeave:fn=>leaveHandlers.push(fn),
    restart:()=>openApp(app,true), timeStorageError:()=>showError(9)};
  appSelect.addEventListener('change', () => openApp(appSelect.value));
  langSelect.addEventListener('change', () => { write(localeKey,langSelect.value); translate(langSelect.value); });
  window.addEventListener('storage', e => { if (e.key === localeKey) translate(read(localeKey,locale)); });
  window.addEventListener('pagehide', () => { if (!leaving) rememberScreen(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (!leaving) rememberScreen(); }
    else if (!leaving) { write(lastKey,app); const current=read(localeKey,locale); if(current!==locale)translate(current); }
  });
  window.addEventListener('focus', () => { if (!leaving) write(lastKey, app); });
  window.addEventListener('pageshow', e => { if (e.persisted) {leaving=false;appSelect.disabled=false;write(lastKey,app);translate(read(localeKey,locale));} });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!document.hidden) write(lastKey, app);
  write(localeKey,locale);
  document.body.dataset.app = app;
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = './' + app + '/styles.css';
  const styled = new Promise((resolve,reject) => { css.onload=resolve; css.onerror=reject; });
  document.head.insertBefore(css,document.querySelector('link[href="./shared/suite.css"]'));
  translate(locale);
  const view = $('musik-view');
  view.hidden = true; view.append($('view-' + app).content.cloneNode(true));
  if (window.ResizeObserver) {
    const nav=$('musik-nav'), style=document.documentElement.style;
    new ResizeObserver(() => requestAnimationFrame(() => {
      const height=nav.offsetHeight+'px';
      if(style.getPropertyValue('--musik-nav-height')!==height)style.setProperty('--musik-nav-height',height);
    })).observe(nav);
  }
  async function start() {
    // Classic scripts also work directly from an extracted ZIP without fetch or a server.
    await styled; view.hidden = false;
    await Promise.all(['shared/time-store','shared/training-tracker',...scripts[app]].map(loadScript));
    restoreScreen(); document.body.dataset.ready = app;
  }
  start().catch(() => showError(8));
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol))
    navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
