/* One clock for the three trainers. The metronome only displays the totals. */
(() => {
    'use strict';
    const $ = id => document.getElementById(id);
    const store = MusikTimeStore, GOAL = 3600000, IDLE = 15000, CHUNK = 60000;
    const configKey = 'musik-suite-time-sync-v1', reminder = 'musik-training-60-minute-reminder-day';
    const old = Musik.read(configKey) || Musik.read('musik-training-tracker-v1',{}) || {};
    let config = {endpoint:old.endpoint||'',key:old.key||'',remote:old.remote||null,days:old.days||{}};
    let active = null, until = 0, pushBusy = false, pollBusy = false, goalTimer;
    let noticeDay, announced, language = Musik.language;
    const keyPattern = /^[a-f0-9]{32}$/i;
    const id = () => crypto.randomUUID?.() || Date.now()+'-'+Math.random().toString(36).slice(2);
    const goalText = {
        'zh-CN':['今天的练习已累计满 60 分钟。','知道了'],nl:['Je hebt vandaag 60 minuten geoefend.','Sluiten'],
        fr:['Vous avez pratiqué 60 minutes aujourd’hui.','Fermer'],
        en:['You’ve practised for 60 minutes today.','Got it'], 'zh-TW':['今天的練習已累計滿 60 分鐘。','知道了'],
        ja:['今日の練習時間が合計60分に達しました。','閉じる'], de:['Du hast heute 60 Minuten geübt.','Schließen'],
        it:['Oggi hai raggiunto 60 minuti di pratica.','Chiudi'], el:['Συμπλήρωσες 60 λεπτά εξάσκησης σήμερα.','Κλείσιμο']
    };
    const LANGUAGE_TEXT = {
      'zh-CN':['训练时间同步','Cloudflare Worker 的 HTTPS 地址','个人配对码（各设备使用相同配对码）','保存同步设置','复制配对码','仅本机','云端已同步','今日训练','分钟','待上传','尚未设置跨设备同步。','配对码已复制。','设置已保存，正在同步…','已保存为本机记录。','请输入 HTTPS 地址和 32 位十六进制配对码。','历史累计欠时','豁免'],
      nl:['Oefentijd synchroniseren','HTTPS-adres van de Cloudflare Worker','Persoonlijke koppelcode (dezelfde op elk apparaat)','Instellingen opslaan','Koppelcode kopiëren','Alleen op dit apparaat','Gesynchroniseerd','Vandaag geoefend','min','In wachtrij','Synchronisatie tussen apparaten is nog niet ingesteld.','Koppelcode gekopieerd. Gebruik dezelfde code op je andere apparaten.','Opgeslagen. Bezig met synchroniseren…','Alleen lokaal opgeslagen.','Vul een HTTPS-adres en een hexadecimale koppelcode van 32 tekens in.','Opgebouwde achterstand','Vrijgesteld'],
      fr:['Synchronisation du temps de pratique','Adresse HTTPS du Worker Cloudflare','Code personnel (le même sur chaque appareil)','Enregistrer les réglages','Copier le code','Sur cet appareil','Synchronisé','Pratique du jour','min','Envois en attente','La synchronisation entre appareils n’est pas configurée.','Code copié. Utilisez le même code sur vos autres appareils.','Réglages enregistrés. Synchronisation…','Temps enregistré sur cet appareil.','Saisissez une adresse HTTPS et un code hexadécimal de 32 caractères.','Retard cumulé','Dispensé'],
      "en": ["Training time sync", "Shared Cloudflare Worker HTTPS URL", "Personal pairing code (same on both sites and devices)", "Save sync settings", "Copy pairing code", "Local only · not synced", "Cloud sync configured", "Active training", "min", "Pending uploads", "Not configured: sites and devices cannot share progress.", "Pairing code copied; paste the same code in your other site/device.", "Settings saved. Syncing…", "Saved as local-only time.", "Enter an HTTPS URL and a 32-digit hexadecimal pairing code.", "Historical overdue", "Exempt"],
      "de": ["Trainingszeit-Synchronisierung", "Gemeinsame Cloudflare-Worker-HTTPS-Adresse", "Privater Kopplungscode (auf allen Geräten identisch)", "Einstellungen speichern", "Kopplungscode kopieren", "Nur lokal · nicht synchronisiert", "Cloud-Sync konfiguriert", "Aktives Training", "Min.", "Uploads ausstehend", "Ohne Server keine geräteübergreifende Synchronisierung.", "Kopplungscode kopiert; auf anderen Geräten einfügen.", "Einstellungen gespeichert. Synchronisiere…", "Nur lokal gespeichert.", "HTTPS-Adresse und 32-stelligen Hexadezimalcode eingeben.", "Historischer Rückstand", "Befreit"],
      "ja": ["練習時間の同期", "共有 Cloudflare Worker の HTTPS アドレス", "個人ペアリングコード（両サイト・全端末で共通）", "同期設定を保存", "コードをコピー", "端末内のみ・未同期", "クラウド同期設定済み", "有効練習時間", "分", "未アップロード", "設定前は別サイト・別端末の時間を合算できません。", "コードをコピーしました。他の端末にも入力してください。", "設定を保存しました。同期中…", "端末内のみ保存しました。", "HTTPS URL と32文字の16進ペアリングコードを入力してください。", "過去の未達累計", "免除"],
      "it": ["Sincronizzazione allenamento", "URL HTTPS del Worker Cloudflare condiviso", "Codice personale (uguale su entrambi i siti e dispositivi)", "Salva impostazioni", "Copia codice", "Solo locale · non sincronizzato", "Sincronizzazione cloud configurata", "Allenamento attivo", "min", "Caricamenti in sospeso", "Senza server, siti e dispositivi non condividono i dati.", "Codice copiato; inseriscilo sugli altri dispositivi.", "Impostazioni salvate. Sincronizzazione…", "Salvato solo in locale.", "Inserisci URL HTTPS e codice esadecimale di 32 caratteri.", "Debito storico", "Esente"],
      "el": ["Συγχρονισμός χρόνου εξάσκησης", "HTTPS URL κοινού Cloudflare Worker", "Προσωπικός κωδικός ζεύξης (ίδιος παντού)", "Αποθήκευση ρυθμίσεων", "Αντιγραφή κωδικού", "Μόνο τοπικά · χωρίς συγχρονισμό", "Ο συγχρονισμός ρυθμίστηκε", "Ενεργή εξάσκηση", "λεπτά", "Εκκρεμείς μεταφορές", "Χωρίς διακομιστή δεν συνδυάζονται τα δεδομένα των συσκευών.", "Αντιγράφηκε. Χρησιμοποιήστε τον ίδιο κωδικό παντού.", "Αποθηκεύτηκε. Συγχρονισμός…", "Μόνο τοπική καταγραφή.", "Δώστε HTTPS URL και 32ψήφιο δεκαεξαδικό κωδικό.", "Ιστορική οφειλή", "Εξαίρεση"],
      "zh-TW": ["訓練時間同步", "共用 Cloudflare Worker HTTPS 網址", "個人配對碼（兩個網站與所有裝置相同）", "儲存同步設定", "複製配對碼", "僅本機 · 未同步", "雲端同步已設定", "今日有效訓練", "分鐘", "待上傳", "未設定同步服務前，無法合併不同網站與裝置的進度。", "已複製配對碼，請在其他網站與裝置填入相同代碼。", "已儲存，正在同步…", "已儲存為本機記錄。", "請輸入 HTTPS 網址和32位十六進位配對碼。", "歷史累計欠帳", "豁免"]
    };
    const t = i => LANGUAGE_TEXT[language][i];
    const foreground = () => !document.hidden && (!document.hasFocus || document.hasFocus());
    function advance(now, checkpoint) {
        if (!active) return;
        const end = Math.max(active.end,Math.min(until,now));
        while (end-active.start >= CHUNK) {
            const boundary=active.start+CHUNK;
            store.finish({...active,end:boundary});
            active={id:id(),start:boundary,end:boundary};
        }
        active.end=end;
        if (checkpoint) store.snapshot(active);
    }
    function pause() {
        if (!active) return;
        advance(Date.now(),false);
        const row=active; active=null; until=0;
        store.finish(row); render();
    }
    function beginPractice(duration = Infinity, startsInMs = 0) {
        pause();
        if (Musik.app === 'metronome' || !foreground() || !(duration>0)) return;
        const start=Date.now()+Math.max(0,Math.round(startsInMs));
        until=start+(Number.isFinite(duration)?Math.round(duration):Infinity);
        active={id:id(),start,end:start};
    }
    function beginAnswer(remainingMs = null) {
        // Retain Ear Trainer's idle guard for a single unanswered question.
        beginPractice(remainingMs===null ? IDLE : Math.min(IDLE,remainingMs));
    }
    function tick() {
        if (active) {
            if (!foreground() || Date.now()>=until) pause();
            else advance(Date.now(),true);
        }
        render();
    }
    function keepRemoteDays(){
        const remote=config.remote;
        if(!config.endpoint||!remote)return;
        config.days ||= {};
        for(const row of [...(remote.history||[]),{date:remote.date,training_ms:remote.ms}]){
            if(/^\d{4}-\d{2}-\d{2}$/.test(row.date)&&Number.isFinite(row.training_ms))
                config.days[row.date]=Math.max(config.days[row.date]||0,row.training_ms);
        }
    }
    keepRemoteDays();
    function summary() {
        const date=store.dayName(Date.now()), localMs=store.day(date);
        const remote=config.endpoint && config.remote;
        const remoteMs=remote?.date===date ? Number(remote.ms)||0 : 0;
        // The total is the local interval union. For known remote dates, only
        // add the part of that day's reported total above the local amount.
        let totalMs=store.total;
        if(config.endpoint)for (const [day,ms] of Object.entries(config.days||{}))
            totalMs+=Math.max(0,ms-store.day(day));
        return {date,localMs,ms:Math.max(localMs,remoteMs),totalMs,remoteMs,synced:remote?.date===date,pending:store.pending};
    }
    function format(ms) {
        const s=Math.floor(ms/1000), hours=Math.floor(s/3600);
        return (hours?hours+':':'')+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
    }
    function render() {
        const s=summary();
        $('musik-today').textContent=format(s.ms); $('musik-total').textContent=format(s.totalMs);
        clearTimeout(goalTimer);
        if (active && s.ms<GOAL && GOAL-s.ms<=1200) goalTimer=setTimeout(tick,Math.max(1,GOAL-s.ms));
        if (noticeDay!==s.date) $('dailyGoalNotice').hidden=true;
        if (s.ms>=GOAL && foreground() && announced!==s.date) {
            let previous;try{previous=localStorage.getItem(reminder);}catch(_){}
            announced=s.date;
            if(previous!==s.date){
                try{localStorage.setItem(reminder,s.date);}catch(_){}
                noticeDay=s.date; $('dailyGoalNotice').hidden=false;
                if (navigator.vibrate) navigator.vibrate([90,70,90]);
            }
        }
        if(!$('dailyGoalNotice').hidden) {
            $('dailyGoalText').textContent=goalText[language][0]; $('dailyGoalDismiss').textContent=goalText[language][1];
        }
        if (!$('trackerStatus')) return;
        const minutes=new Intl.NumberFormat(language,{minimumFractionDigits:1,maximumFractionDigits:1}).format(Math.floor(s.ms/6000)/10);
        $('trackerStatus').textContent=t(7)+' '+minutes+'/60 '+t(8)+' · '+t(s.synced?6:5);
        $('trackerSync').textContent=config.endpoint && s.pending ? t(9)+' '+s.pending : '';
    }
    function renderHistory() {
        if (!$('trackerHistory')) return;
        const entries=config.remote?.history||[];
        $('trackerHistory').replaceChildren();
        function line(text){const p=document.createElement('p');p.textContent=text;$('trackerHistory').append(p);}
        if(entries.length) line(t(15)+' · '+Math.round(config.remote.overdue_minutes||0)+' '+t(8));
        for(const row of entries.slice(-7).reverse())
            line(row.date+' · '+(row.training_ms/60000).toFixed(1)+'/60 · '+(row.exempt?t(16):Math.max(0,Math.round(row.overdue_minutes))+' '+t(8)));
    }
    function setLanguage(locale) {
        language=LANGUAGE_TEXT[locale]?locale:'en';
        ['trackerSettingTitle','trackerEndpointLabel','trackerKeyLabel','trackerSave','trackerCopy'].forEach((key,i)=>{
            if($(key)) $(key).textContent=t(i);
        });
        if($('trackerConfigMessage')) $('trackerConfigMessage').textContent=config.endpoint?t(6):t(10);
        render(); renderHistory();
    }
    function saveConfig() { Musik.write(configKey,config); }
    function setConfig(){
        const endpoint=$('trackerEndpoint').value.trim().replace(/\/$/,''), key=$('trackerKey').value.trim().toLowerCase();
        if(endpoint && (!/^https:\/\/[^/]+/.test(endpoint)||!keyPattern.test(key))){
            $('trackerConfigMessage').textContent=t(14);return;
        }
        const same=endpoint===config.endpoint&&key===config.key;
        config={endpoint,key,remote:same?config.remote:null,days:same?config.days:{}};saveConfig();$('trackerConfigMessage').textContent=t(endpoint?12:13);
        renderHistory();render();sync();
    }
    async function flush(){
        if(!config.endpoint||!keyPattern.test(config.key)||pushBusy)return;
        pushBusy=true;
        try {
            const {endpoint,key}=config;
            for (const row of await store.queued()) {
                if(endpoint!==config.endpoint||key!==config.key)break;
                const response=await fetch(endpoint+'/v1/segments',{method:'POST',headers:{'Content-Type':'application/json','X-Training-Key':key},body:JSON.stringify(row),cache:'no-store'});
                if(!response.ok||endpoint!==config.endpoint||key!==config.key)break;
                await store.acknowledge(row);
            }
        }catch(_){}finally{pushBusy=false;}
    }
    async function poll(){
        if(!config.endpoint||!keyPattern.test(config.key)||pollBusy)return;
        pollBusy=true;
        try {
            const {endpoint,key}=config, date=store.dayName(Date.now());
            const response=await fetch(endpoint+'/v1/summary?date='+date,{headers:{'X-Training-Key':key},cache:'no-store'});
            if(!response.ok)return;
            const info=await response.json();
            if(endpoint!==config.endpoint||key!==config.key)return;
            config.remote={date,ms:info.today_ms||0,overdue_minutes:info.historical_overdue_minutes||0,history:info.history||[]};
            keepRemoteDays();saveConfig();renderHistory();render();
        }catch(_){}finally{pollBusy=false;}
    }
    async function sync(){if(config.endpoint && !document.hidden){await flush();await poll();}}
    $('dailyGoalDismiss').onclick=()=>{$('dailyGoalNotice').hidden=true;};
    if($('trackerStatus')){
        if(!keyPattern.test(config.key)){
            config.key=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');saveConfig();
        }
        $('trackerEndpoint').value=config.endpoint; $('trackerKey').value=config.key;
        $('trackerSave').onclick=setConfig;
        $('trackerCopy').onclick=async()=>{try{await navigator.clipboard.writeText(config.key);$('trackerConfigMessage').textContent=t(11);}catch(_){$('trackerKey').select();}};
    }
    window.addEventListener('storage',e=>{
        if(e.key===configKey && e.newValue){try{config=JSON.parse(e.newValue);renderHistory();render();}catch(_){}}
    });
    window.addEventListener('blur',pause);window.addEventListener('pagehide',pause);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else{render();sync();}});
    window.addEventListener('focus',render);
    window.TrainingTracker={beginPractice,beginAnswer,pause,summary,setLanguage,ready:store.ready};
    setLanguage(Musik.language);
    store.ready.then(()=>{render();sync();});
    setInterval(tick,1000);setInterval(sync,15000);
})();
