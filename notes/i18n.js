/* Note Studio v2.0 — translations and localized note naming. All pitch computation stays in ScoreCore. */
(function(root){
'use strict';
const DICT={
'zh-CN':{
 title:'读谱 · Note Studio',brand:'读谱',language:'语言',motto:'每天一点，读出音乐',practiceKicker:'识谱练习',questionTitle:'读出这个音符',questionCount:'第 {n} 题',
 scoreTip:'观察谱号、调号与音符位置',quarterNote:'● 四分音符',answerPrompt:'先在心中说出 A–G 音名，再揭晓答案。',answerOverline:'谱面音名 · ANSWER',baseLetter:'基础音级 {letter}',localNameLabel:'唱名（固定唱名）',replay:'再听一次',reveal:'显示答案并播放',judgmentTitle:'刚才想对了吗？',judgmentHelp:'自己判断，不强制输入答案',correct:'想对了',wrong:'没想起来',next:'下一题',
 silentTip:'音符先静默呈现；只有揭晓后才播放声音。',shortcuts:' 快捷键：空格揭晓 · 1 对 · 2 错 · Enter 下一题 · P 重播',settingsKicker:'练习控制',settingsTitle:'练习设置',clefSetting:'谱号',both:'混合',trebleShort:'高音',bassShort:'低音',keySetting:'调号范围',none:'无',rangeSetting:'音域',basic:'常用音域',wide:'扩展加线',instrumentSetting:'声音',violin:'小提琴',piano:'钢琴',random:'随机',accidentalsLabel:'临时升降还原记号',accidentalsHelp:'在调号之外加入 ♯、♭、♮',progressKicker:'学习进度',statsTitle:'练习记录',sessionCount:'本轮已判题',sessionAccuracy:'本轮正确率',allCount:'累计判题',weakLabel:'近期需要注意的音级',wrongCount:'错 {n} 次',export:'导出记录 ↗',reset:'清空统计',
 helpTitle:'怎么看这类题？',helpBody:'高音谱号最下面的线是 E4；低音谱号最下面的线是 G2。依次沿“线—间—线”向上数 A–G。调号会改变对应音级；临时记号优先于调号。答案同时显示字母、升降号和八度。',helpExample:'例如：高音谱号第二线为 G4；若调号含 G♯，则发声为 G♯4。标准音高 A4 = 440 Hz。',helpNaming:'主答案统一使用国际字母音名 A–G；下方另显示当前语言的常用音名（德语采用 H / B 命名）。',footer:'适合手机 · 可离线练习 · 进度保存在本机',
 clefTreble:'高音谱号',clefBass:'低音谱号',noSignature:'无调号',keyCount:'{n} 个{kind}号',sharpWord:'升',flatWord:'降',scoreAria:'{clef}，{signature}，一个待辨认的音符',
 position:'{clef}中，此位置是 {note}。',override:'这里的{sign}覆盖调号，实际读作 {name}。',keyAlters:'调号将 {letter} 变为 {note}。',keyUnaltered:'调号不改变这个音。',keyIntro:'调号：{key}。',keyPattern:'{major}大调 · {minor}小调',sharpSign:'升号 ♯',flatSign:'降号 ♭',naturalSign:'还原号 ♮',
 audioPreparing:'准备音源…',audioError:'播放失败，请检查浏览器声音设置',storageError:'本机存储不可用',recording:'实录',soundfont:'采样',synth:'合成',lowViolin:'（该音低于小提琴音域，改用钢琴）',resetConfirm:'确定清空本机累计统计？此操作不能撤销，建议先导出记录。',sidebarAria:'练习设置与统计'
},
'zh-TW':{
 title:'讀譜 · Note Studio',brand:'讀譜',language:'語言',motto:'每天一點，讀出音樂',practiceKicker:'識譜練習',questionTitle:'讀出這個音符',questionCount:'第 {n} 題',
 scoreTip:'觀察譜號、調號與音符位置',quarterNote:'● 四分音符',answerPrompt:'先在心中說出 A–G 音名，再揭曉答案。',answerOverline:'譜面音名 · ANSWER',baseLetter:'基本音級 {letter}',localNameLabel:'唱名（固定唱名）',replay:'再聽一次',reveal:'顯示答案並播放',judgmentTitle:'剛才想對了嗎？',judgmentHelp:'自行判斷，不強制輸入答案',correct:'想對了',wrong:'沒想起來',next:'下一題',
 silentTip:'音符先靜默呈現；只有揭曉後才播放聲音。',shortcuts:' 快捷鍵：空白鍵揭曉 · 1 對 · 2 錯 · Enter 下一題 · P 重播',settingsKicker:'練習控制',settingsTitle:'練習設定',clefSetting:'譜號',both:'混合',trebleShort:'高音',bassShort:'低音',keySetting:'調號範圍',none:'無',rangeSetting:'音域',basic:'常用音域',wide:'擴展加線',instrumentSetting:'聲音',violin:'小提琴',piano:'鋼琴',random:'隨機',accidentalsLabel:'臨時升降還原記號',accidentalsHelp:'在調號之外加入 ♯、♭、♮',progressKicker:'學習進度',statsTitle:'練習紀錄',sessionCount:'本輪已判題',sessionAccuracy:'本輪正確率',allCount:'累計判題',weakLabel:'近期需要注意的音級',wrongCount:'錯 {n} 次',export:'匯出紀錄 ↗',reset:'清除統計',
 helpTitle:'怎麼看這類題？',helpBody:'高音譜號最下面的線是 E4；低音譜號最下面的線是 G2。依照「線—間—線」往上數 A–G。調號會改變對應音級；臨時記號優先於調號。答案同時顯示字母、升降號與八度。',helpExample:'例如：高音譜號第二線為 G4；若調號含 G♯，則發聲為 G♯4。標準音高 A4 = 440 Hz。',helpNaming:'主答案一律使用國際字母音名 A–G；下方另顯示目前語言的常用音名（德語使用 H / B 命名）。',footer:'適合手機 · 可離線練習 · 進度保存在本機',
 clefTreble:'高音譜號',clefBass:'低音譜號',noSignature:'無調號',keyCount:'{n} 個{kind}號',sharpWord:'升',flatWord:'降',scoreAria:'{clef}，{signature}，一個待辨認的音符',
 position:'{clef}中，此位置是 {note}。',override:'此處的{sign}會覆蓋調號，實際讀作 {name}。',keyAlters:'調號將 {letter} 變為 {note}。',keyUnaltered:'調號不改變這個音。',keyIntro:'調號：{key}。',keyPattern:'{major}大調 · {minor}小調',sharpSign:'升號 ♯',flatSign:'降號 ♭',naturalSign:'還原號 ♮',
 audioPreparing:'準備音源…',audioError:'播放失敗，請檢查瀏覽器音效設定',storageError:'無法使用本機儲存空間',recording:'實錄',soundfont:'採樣',synth:'合成',lowViolin:'（此音低於小提琴音域，改用鋼琴）',resetConfirm:'確定清除本機累計統計？此操作無法復原，建議先匯出紀錄。',sidebarAria:'練習設定與統計'
},
en:{
 title:'Sight Reading · Note Studio',brand:'Sight Reading',language:'Language',motto:'A little music reading every day',practiceKicker:'SIGHT-READING PRACTICE',questionTitle:'Name this note',questionCount:'Question {n}',
 scoreTip:'Look at the clef, key signature and note position',quarterNote:'● Quarter note',answerPrompt:'Identify its A–G letter name silently, then reveal the answer.',answerOverline:'WRITTEN PITCH · ANSWER',baseLetter:'Letter {letter}',localNameLabel:'Solfege (fixed do)',replay:'Play again',reveal:'Reveal & play',judgmentTitle:'Did you get it right?',judgmentHelp:'Self-check; no typing needed',correct:'Got it',wrong:'Not yet',next:'Next question',
 silentTip:'Questions are silent until you reveal the answer.',shortcuts:' Shortcuts: Space reveal · 1 right · 2 wrong · Enter next · P replay',settingsKicker:'YOUR PRACTICE',settingsTitle:'Practice settings',clefSetting:'Clef',both:'Mixed',trebleShort:'Treble',bassShort:'Bass',keySetting:'Key signatures',none:'None',rangeSetting:'Register',basic:'Common range',wide:'Extra ledger lines',instrumentSetting:'Instrument',violin:'Violin',piano:'Piano',random:'Random',accidentalsLabel:'Written accidentals',accidentalsHelp:'Add ♯, ♭ or ♮ beyond the key signature',progressKicker:'PROGRESS',statsTitle:'Practice history',sessionCount:'This session',sessionAccuracy:'Accuracy',allCount:'All-time',weakLabel:'Notes to revisit',wrongCount:'{n} misses',export:'Export history ↗',reset:'Reset statistics',
 helpTitle:'How do I read these notes?',helpBody:'The bottom line of the treble staff is E4; the bottom line of the bass staff is G2. Count upward through lines and spaces using A–G. Key signatures alter specific letters; an explicit accidental takes precedence. The answer shows spelling and octave.',helpExample:'Example: the second line of the treble staff is G4. In a key with G♯, it sounds G♯4. Reference pitch: A4 = 440 Hz.',helpNaming:'The main answer always uses international A–G note letters. A second line shows the selected language’s customary names (including German H/B).',footer:'Mobile-friendly · Offline-ready · Progress stored on this device',
 clefTreble:'Treble clef',clefBass:'Bass clef',noSignature:'No key signature',keyCount:'{n} {kind}{plural}',sharpWord:'sharp',flatWord:'flat',scoreAria:'{clef}, {signature}, one note to identify',
 position:'In the {clef}, this position is {note}.',override:'The {sign} overrides the key signature: read {name}.',keyAlters:'The key signature alters {letter} to {note}.',keyUnaltered:'The key signature does not alter this note.',keyIntro:'Key: {key}.',keyPattern:'{major} major · {minor} minor',sharpSign:'sharp ♯',flatSign:'flat ♭',naturalSign:'natural ♮',
 audioPreparing:'Loading audio…',audioError:'Playback failed. Check your browser audio settings.',storageError:'Local storage unavailable',recording:'recording',soundfont:'sampled instrument',synth:'synthesized',lowViolin:' (below violin range; piano used)',resetConfirm:'Clear all saved practice statistics on this device? This cannot be undone. Export first if needed.',sidebarAria:'Practice settings and statistics'
},
de:{
 title:'Notenlesen · Note Studio',brand:'Notenlesen',language:'Sprache',motto:'Jeden Tag ein bisschen Notenlesen',practiceKicker:'NOTENLESETRAINING',questionTitle:'Wie heißt diese Note?',questionCount:'Aufgabe {n}',
 scoreTip:'Schlüssel, Vorzeichen und Notenposition beachten',quarterNote:'● Viertelnote',answerPrompt:'Bestimme den Ton mit A–G und decke dann die Lösung auf.',answerOverline:'NOTIERTER TON · LÖSUNG',baseLetter:'Grundtonstufe {letter}',localNameLabel:'Deutscher Notenname',replay:'Erneut abspielen',reveal:'Lösung anzeigen & abspielen',judgmentTitle:'Richtig erkannt?',judgmentHelp:'Selbsteinschätzung ohne Eingabe',correct:'Richtig',wrong:'Nicht gewusst',next:'Nächste Aufgabe',
 silentTip:'Der Ton erklingt erst nach dem Aufdecken.',shortcuts:' Tastatur: Leertaste Lösung · 1 richtig · 2 falsch · Enter weiter · P erneut',settingsKicker:'DEIN TRAINING',settingsTitle:'Übungseinstellungen',clefSetting:'Notenschlüssel',both:'Beide',trebleShort:'Violin',bassShort:'Bass',keySetting:'Tonartvorzeichen',none:'Keine',rangeSetting:'Tonumfang',basic:'Üblicher Bereich',wide:'Mit Hilfslinien',instrumentSetting:'Instrument',violin:'Violine',piano:'Klavier',random:'Zufällig',accidentalsLabel:'Versetzungszeichen',accidentalsHelp:'Zusätzliche ♯, ♭ oder ♮',progressKicker:'FORTSCHRITT',statsTitle:'Übungsstatistik',sessionCount:'Diese Runde',sessionAccuracy:'Trefferquote',allCount:'Insgesamt',weakLabel:'Noch üben',wrongCount:'{n} Fehler',export:'Verlauf exportieren ↗',reset:'Statistik löschen',
 helpTitle:'Wie liest man diese Aufgabe?',helpBody:'Die unterste Linie im Violinschlüssel ist E4, im Bassschlüssel G2. Von Linie zu Zwischenraum aufwärts zählen; die Hauptlösung verwendet A–G. Tonartvorzeichen verändern die Töne; Versetzungszeichen haben Vorrang. Die Lösung zeigt Ton und Oktave.',helpExample:'Beispiel: Die zweite Linie im Violinschlüssel ist G4. Mit G♯ als Vorzeichen klingt G♯4. Stimmton: A4 = 440 Hz.',helpNaming:'Die Hauptlösung zeigt die internationalen Buchstaben A–G; darunter steht die deutsche Bezeichnung. Wichtig: internationales B = deutsches H; B♭ = deutsches B.',footer:'Für Smartphones · Offline nutzbar · Fortschritt lokal gespeichert',
 clefTreble:'Violinschlüssel',clefBass:'Bassschlüssel',noSignature:'Keine Tonartvorzeichen',keyCount:'{n} {kind}',sharpWord:'Kreuz-Vorzeichen',flatWord:'Be-Vorzeichen',scoreAria:'{clef}, {signature}, eine Note zum Bestimmen',
 position:'Im {clef} liegt hier {note}.',override:'Das {sign} hebt das Tonartvorzeichen auf bzw. ersetzt es: {name}.',keyAlters:'Das Tonartvorzeichen verändert {letter} zu {note}.',keyUnaltered:'Das Tonartvorzeichen verändert diesen Ton nicht.',keyIntro:'Tonart: {key}.',keyPattern:'{major}-Dur · {minor}-Moll',sharpSign:'Kreuz ♯',flatSign:'Be ♭',naturalSign:'Auflösungszeichen ♮',
 audioPreparing:'Audio wird geladen…',audioError:'Wiedergabe fehlgeschlagen. Bitte Audioeinstellungen prüfen.',storageError:'Lokaler Speicher nicht verfügbar',recording:'Aufnahme',soundfont:'Sample',synth:'synthetisch',lowViolin:' (unterhalb des Violinenumfangs; Klavier verwendet)',resetConfirm:'Alle lokal gespeicherten Statistiken löschen? Dies kann nicht rückgängig gemacht werden. Ggf. zuerst exportieren.',sidebarAria:'Übungseinstellungen und Statistik'
},
it:{
 title:'Lettura delle note · Note Studio',brand:'Lettura note',language:'Lingua',motto:'Un po’ di lettura musicale ogni giorno',practiceKicker:'LETTURA MUSICALE',questionTitle:'Qual è questa nota?',questionCount:'Domanda {n}',
 scoreTip:'Osserva chiave, armatura e posizione della nota',quarterNote:'● Semiminima',answerPrompt:'Individua mentalmente la lettera A–G, poi mostra la risposta.',answerOverline:'NOTA SCRITTA · RISPOSTA',baseLetter:'Lettera {letter}',localNameLabel:'Nome italiano',replay:'Riascolta',reveal:'Mostra e ascolta',judgmentTitle:'Hai indovinato?',judgmentHelp:'Autovalutazione senza digitare',correct:'Esatto',wrong:'Da ripassare',next:'Prossima nota',
 silentTip:'Il suono parte solo quando mostri la risposta.',shortcuts:' Tasti: Spazio risposta · 1 giusto · 2 sbagliato · Invio avanti · P riascolta',settingsKicker:'ESERCIZIO',settingsTitle:'Impostazioni',clefSetting:'Chiave',both:'Miste',trebleShort:'Violino',bassShort:'Basso',keySetting:'Armatura di chiave',none:'Nessuna',rangeSetting:'Registro',basic:'Estensione comune',wide:'Tagli addizionali',instrumentSetting:'Strumento',violin:'Violino',piano:'Pianoforte',random:'Casuale',accidentalsLabel:'Alterazioni accidentali',accidentalsHelp:'Aggiungi ♯, ♭ o ♮ oltre all’armatura',progressKicker:'PROGRESSI',statsTitle:'Storico esercizi',sessionCount:'Questa sessione',sessionAccuracy:'Precisione',allCount:'Totale',weakLabel:'Note da ripassare',wrongCount:'{n} errori',export:'Esporta storico ↗',reset:'Azzera statistiche',
 helpTitle:'Come si legge la nota?',helpBody:'La linea inferiore in chiave di violino è E4, in chiave di basso è G2. Conta linee e spazi in ordine A–G. L’armatura altera determinate note; un’alterazione accidentale prevale sull’armatura. La risposta mostra nota e ottava.',helpExample:'Esempio: la seconda linea in chiave di violino è G4; con G♯ nell’armatura si suona G♯4. Riferimento: A4 = 440 Hz.',helpNaming:'La risposta principale usa sempre le lettere internazionali A–G; sotto trovi i nomi italiani do–re–mi–fa–sol–la–si.',footer:'Per smartphone · Utilizzabile offline · Progressi salvati sul dispositivo',
 clefTreble:'Chiave di violino',clefBass:'Chiave di basso',noSignature:'Nessuna alterazione in chiave',keyCount:'{n} {kind}',sharpWord:'diesis',flatWord:'bemolli',scoreAria:'{clef}, {signature}, una nota da riconoscere',
 position:'In {clef}, questa posizione corrisponde a {note}.',override:'Il {sign} prevale sull’armatura: si legge {name}.',keyAlters:'L’armatura altera {letter} in {note}.',keyUnaltered:'L’armatura non altera questa nota.',keyIntro:'Tonalità: {key}.',keyPattern:'{major} maggiore · {minor} minore',sharpSign:'diesis ♯',flatSign:'bemolle ♭',naturalSign:'bequadro ♮',
 audioPreparing:'Caricamento audio…',audioError:'Riproduzione non riuscita. Controlla le impostazioni audio.',storageError:'Archiviazione locale non disponibile',recording:'registrazione',soundfont:'campione',synth:'sintetizzato',lowViolin:' (sotto l’estensione del violino: pianoforte)',resetConfirm:'Eliminare tutte le statistiche salvate su questo dispositivo? Operazione irreversibile. Se serve, esportale prima.',sidebarAria:'Impostazioni e statistiche'
},
fr:{
 title:'Lecture de notes · Note Studio',brand:'Lecture de notes',language:'Langue',motto:'Quelques notes chaque jour',practiceKicker:'LECTURE DE NOTES',questionTitle:'Quelle est cette note ?',questionCount:'Question {n}',
 scoreTip:'Observe la clé, l’armure et la position de la note',quarterNote:'● Noire',answerPrompt:'Trouve mentalement la lettre A–G, puis révèle la réponse.',answerOverline:'NOTE ÉCRITE · RÉPONSE',baseLetter:'Lettre {letter}',localNameLabel:'Nom français',replay:'Réécouter',reveal:'Révéler et écouter',judgmentTitle:'Tu avais trouvé ?',judgmentHelp:'Autoévaluation sans saisie',correct:'Correct',wrong:'À revoir',next:'Note suivante',
 silentTip:'Le son n’est joué qu’après la révélation.',shortcuts:' Raccourcis : Espace révéler · 1 juste · 2 faux · Entrée suivant · P rejouer',settingsKicker:'ENTRAÎNEMENT',settingsTitle:'Réglages',clefSetting:'Clé',both:'Mixte',trebleShort:'Sol',bassShort:'Fa',keySetting:'Armure',none:'Aucune',rangeSetting:'Registre',basic:'Tessiture courante',wide:'Lignes supplémentaires',instrumentSetting:'Instrument',violin:'Violon',piano:'Piano',random:'Aléatoire',accidentalsLabel:'Altérations accidentelles',accidentalsHelp:'Ajouter ♯, ♭ ou ♮ en plus de l’armure',progressKicker:'PROGRÈS',statsTitle:'Historique',sessionCount:'Cette session',sessionAccuracy:'Réussite',allCount:'Total',weakLabel:'Notes à revoir',wrongCount:'{n} erreurs',export:'Exporter ↗',reset:'Effacer les statistiques',
 helpTitle:'Comment lire cette note ?',helpBody:'La ligne du bas en clé de sol est E4 ; en clé de fa, c’est G2. Compte les lignes et interlignes dans l’ordre A–G. L’armure modifie certaines notes ; une altération accidentelle prévaut. La réponse montre la note et son octave.',helpExample:'Exemple : la deuxième ligne en clé de sol est G4. Avec G♯ à l’armure, le son est G♯4. Référence : A4 = 440 Hz.',helpNaming:'La réponse principale utilise toujours les lettres internationales A–G ; dessous figurent les noms français do–ré–mi–fa–sol–la–si.',footer:'Adapté au mobile · Hors ligne · Progrès enregistrés localement',
 clefTreble:'Clé de sol',clefBass:'Clé de fa',noSignature:'Aucune altération à l’armure',keyCount:'{n} {kind}',sharpWord:'dièses',flatWord:'bémols',scoreAria:'{clef}, {signature}, une note à identifier',
 position:'En {clef}, cette position correspond à {note}.',override:'Le {sign} remplace l’armure : la note s’écrit {name}.',keyAlters:'L’armure modifie {letter} en {note}.',keyUnaltered:'L’armure ne modifie pas cette note.',keyIntro:'Tonalité : {key}.',keyPattern:'{major} majeur · {minor} mineur',sharpSign:'dièse ♯',flatSign:'bémol ♭',naturalSign:'bécarre ♮',
 audioPreparing:'Chargement du son…',audioError:'Lecture impossible. Vérifie les paramètres audio.',storageError:'Stockage local indisponible',recording:'enregistrement',soundfont:'échantillon',synth:'synthèse',lowViolin:' (hors tessiture du violon : piano utilisé)',resetConfirm:'Effacer les statistiques enregistrées sur cet appareil ? Action irréversible. Pense à exporter les données.',sidebarAria:'Réglages et statistiques'
},
ja:{
 title:'読譜 · Note Studio',brand:'読譜',language:'言語',motto:'毎日少しずつ、楽譜を読もう',practiceKicker:'読譜トレーニング',questionTitle:'この音符の音名は？',questionCount:'第 {n} 問',
 scoreTip:'音部記号・調号・音符の位置を確認',quarterNote:'● 四分音符',answerPrompt:'まず頭の中で A–G の音名を答えてから確認しましょう。',answerOverline:'記譜上の音名 · ANSWER',baseLetter:'基本音名 {letter}',localNameLabel:'階名（固定ド）',replay:'もう一度聴く',reveal:'答えを表示・再生',judgmentTitle:'正しく答えられましたか？',judgmentHelp:'自己採点（入力不要）',correct:'正解',wrong:'不正解',next:'次の問題',
 silentTip:'答えを表示するまで音は鳴りません。',shortcuts:' キー操作：Space 答え · 1 正解 · 2 不正解 · Enter 次へ · P 再生',settingsKicker:'練習メニュー',settingsTitle:'練習設定',clefSetting:'音部記号',both:'両方',trebleShort:'ト音',bassShort:'ヘ音',keySetting:'調号の範囲',none:'なし',rangeSetting:'音域',basic:'基本音域',wide:'加線あり',instrumentSetting:'音色',violin:'ヴァイオリン',piano:'ピアノ',random:'ランダム',accidentalsLabel:'臨時記号',accidentalsHelp:'調号以外の ♯・♭・♮ を追加',progressKicker:'学習状況',statsTitle:'練習記録',sessionCount:'今回の回答数',sessionAccuracy:'今回の正答率',allCount:'累計回答数',weakLabel:'復習したい音名',wrongCount:'{n} 回間違い',export:'記録を出力 ↗',reset:'統計を消去',
 helpTitle:'音符はどう読む？',helpBody:'ト音記号の一番下の線は E4、ヘ音記号では G2 です。線と間を順番に A–G で数えます。調号は特定の音を変え、臨時記号が優先されます。答えには音名・変化記号・オクターブを表示します。',helpExample:'例：ト音記号の下から2本目の線は G4。調号に G♯ があれば G♯4 として鳴ります。基準音は A4 = 440 Hz。',helpNaming:'主な答えは国際式 A–G の文字音名で統一します。その下に選択した言語で一般的な呼び名を表示します（ドイツ語では H / B を区別）。',footer:'スマホ対応 · オフラインで練習可能 · 記録は端末に保存',
 clefTreble:'ト音記号',clefBass:'ヘ音記号',noSignature:'調号なし',keyCount:'{n}個の{kind}',sharpWord:'♯ が',flatWord:'♭ が',scoreAria:'{clef}、{signature}、音符1つ',
 position:'{clef}では、この位置は {note} です。',override:'ここでは{sign}が調号より優先され、{name} になります。',keyAlters:'調号により {letter} が {note} になります。',keyUnaltered:'この音は調号の影響を受けません。',keyIntro:'調：{key}。',keyPattern:'{major}長調 · {minor}短調',sharpSign:'シャープ ♯',flatSign:'フラット ♭',naturalSign:'ナチュラル ♮',
 audioPreparing:'音源を準備中…',audioError:'再生できません。ブラウザーの音声設定を確認してください。',storageError:'端末に保存できません',recording:'実録音',soundfont:'サンプル音源',synth:'合成音',lowViolin:'（ヴァイオリンの音域外のためピアノを使用）',resetConfirm:'この端末の累計統計を削除しますか？元に戻せません。必要なら先に記録を出力してください。',sidebarAria:'練習設定と統計'
},
el:{
 title:'Ανάγνωση νοτών · Note Studio',brand:'Ανάγνωση νοτών',language:'Γλώσσα',motto:'Λίγη εξάσκηση στην ανάγνωση κάθε μέρα',practiceKicker:'ΕΞΑΣΚΗΣΗ ΣΤΗΝ ΠΑΡΤΙΤΟΥΡΑ',questionTitle:'Ποια είναι αυτή η νότα;',questionCount:'Ερώτηση {n}',
 scoreTip:'Δες το κλειδί, τον οπλισμό και τη θέση της νότας',quarterNote:'● Τέταρτο',answerPrompt:'Βρες νοερά το γράμμα A–G και μετά εμφάνισε την απάντηση.',answerOverline:'ΓΡΑΠΤΗ ΝΟΤΑ · ΑΠΑΝΤΗΣΗ',baseLetter:'Βασικό γράμμα {letter}',localNameLabel:'Ελληνική ονομασία',replay:'Άκου ξανά',reveal:'Απάντηση και αναπαραγωγή',judgmentTitle:'Το βρήκες σωστά;',judgmentHelp:'Αυτοαξιολόγηση χωρίς πληκτρολόγηση',correct:'Σωστά',wrong:'Δεν το θυμήθηκα',next:'Επόμενη νότα',
 silentTip:'Ο ήχος ακούγεται μόνο αφού εμφανιστεί η απάντηση.',shortcuts:' Πλήκτρα: Space απάντηση · 1 σωστό · 2 λάθος · Enter επόμενο · P ξανά',settingsKicker:'ΕΞΑΣΚΗΣΗ',settingsTitle:'Ρυθμίσεις',clefSetting:'Κλειδί',both:'Και τα δύο',trebleShort:'Σολ',bassShort:'Φα',keySetting:'Οπλισμός',none:'Χωρίς',rangeSetting:'Έκταση',basic:'Συνήθης',wide:'Βοηθητικές γραμμές',instrumentSetting:'Όργανο',violin:'Βιολί',piano:'Πιάνο',random:'Τυχαίο',accidentalsLabel:'Αλλοιώσεις',accidentalsHelp:'Πρόσθεσε ♯, ♭ ή ♮ πέρα από τον οπλισμό',progressKicker:'ΠΡΟΟΔΟΣ',statsTitle:'Ιστορικό εξάσκησης',sessionCount:'Σε αυτή τη συνεδρία',sessionAccuracy:'Επιτυχία',allCount:'Σύνολο',weakLabel:'Νότες για επανάληψη',wrongCount:'{n} λάθη',export:'Εξαγωγή ιστορικού ↗',reset:'Διαγραφή στατιστικών',
 helpTitle:'Πώς διαβάζω τη νότα;',helpBody:'Η κάτω γραμμή στο κλειδί του σολ είναι E4· στο κλειδί του φα είναι G2. Μέτρα προς τα πάνω γραμμές και διαστήματα με A–G. Ο οπλισμός μεταβάλλει συγκεκριμένους φθόγγους, ενώ οι πρόσθετες αλλοιώσεις υπερισχύουν. Η απάντηση δείχνει όνομα και οκτάβα.',helpExample:'Παράδειγμα: η δεύτερη γραμμή στο κλειδί του σολ είναι G4. Με G♯ στον οπλισμό ακούγεται G♯4. Τόνος αναφοράς: A4 = 440 Hz.',helpNaming:'Η κύρια απάντηση χρησιμοποιεί πάντα τα διεθνή γράμματα A–G. Από κάτω εμφανίζεται η ονομασία στη γλώσσα που επέλεξες (στα γερμανικά γίνεται διάκριση H / B).',footer:'Για κινητά · Λειτουργεί εκτός σύνδεσης · Η πρόοδος αποθηκεύεται στη συσκευή',
 clefTreble:'Κλειδί του σολ',clefBass:'Κλειδί του φα',noSignature:'Χωρίς οπλισμό',keyCount:'{n} {kind}',sharpWord:'διέσεις',flatWord:'υφέσεις',scoreAria:'{clef}, {signature}, μία νότα προς αναγνώριση',
 position:'Στο {clef}, η θέση αυτή είναι {note}.',override:'Η {sign} υπερισχύει του οπλισμού: {name}.',keyAlters:'Ο οπλισμός μεταβάλλει το {letter} σε {note}.',keyUnaltered:'Ο οπλισμός δεν μεταβάλλει αυτή τη νότα.',keyIntro:'Τονικότητα: {key}.',keyPattern:'{major} μείζονα · {minor} ελάσσονα',sharpSign:'δίεση ♯',flatSign:'ύφεση ♭',naturalSign:'αναίρεση ♮',
 audioPreparing:'Φόρτωση ήχου…',audioError:'Αποτυχία αναπαραγωγής. Έλεγξε τις ρυθμίσεις ήχου.',storageError:'Δεν είναι διαθέσιμη η τοπική αποθήκευση',recording:'ηχογράφηση',soundfont:'δείγμα ήχου',synth:'συνθετικός ήχος',lowViolin:' (κάτω από την έκταση του βιολιού· χρήση πιάνου)',resetConfirm:'Να διαγραφούν όλα τα τοπικά στατιστικά; Δεν είναι δυνατή η αναίρεση. Κάνε εξαγωγή πρώτα αν χρειάζεται.',sidebarAria:'Ρυθμίσεις και στατιστικά'
}
};

const SOUND_COPY={
  "zh-CN": {
    "soundEnabled": "播放声音",
    "soundHelp": "揭晓时自动播放；关闭后纯识谱",
    "revealSilent": "显示答案",
    "soundOffTip": "声音已关闭：仅进行识谱练习。",
    "acousticSample": "原声乐器采样"
  },
  "zh-TW": {
    "soundEnabled": "播放聲音",
    "soundHelp": "揭曉時自動播放；關閉後純識譜",
    "revealSilent": "顯示答案",
    "soundOffTip": "聲音已關閉：僅進行識譜練習。",
    "acousticSample": "原聲樂器取樣"
  },
  "en": {
    "soundEnabled": "Play sound",
    "soundHelp": "Play on reveal; turn off for silent reading",
    "revealSilent": "Reveal answer",
    "soundOffTip": "Sound is off: notation practice only.",
    "acousticSample": "Acoustic instrument sample"
  },
  "de": {
    "soundEnabled": "Ton abspielen",
    "soundHelp": "Ton beim Aufdecken; ohne Ton nur Notenlesen",
    "revealSilent": "Antwort anzeigen",
    "soundOffTip": "Ton aus: nur Notenlesen.",
    "acousticSample": "Akustische Instrumentenaufnahme (Sample)"
  },
  "it": {
    "soundEnabled": "Riproduci audio",
    "soundHelp": "Riproduci alla risposta; disattiva per leggere in silenzio",
    "revealSilent": "Mostra risposta",
    "soundOffTip": "Audio disattivato: solo lettura delle note.",
    "acousticSample": "Campione di strumento acustico"
  },
  "fr": {
    "soundEnabled": "Jouer le son",
    "soundHelp": "Son à la révélation ; désactiver pour lire en silence",
    "revealSilent": "Afficher la réponse",
    "soundOffTip": "Son désactivé : lecture seule.",
    "acousticSample": "Échantillon d’instrument acoustique"
  },
  "ja": {
    "soundEnabled": "音を再生する",
    "soundHelp": "答えの表示時に再生。オフで読譜のみ",
    "revealSilent": "答えを表示",
    "soundOffTip": "音声オフ：読譜練習のみ。",
    "acousticSample": "アコースティック楽器のサンプル"
  },
  "el": {
    "soundEnabled": "Αναπαραγωγή ήχου",
    "soundHelp": "Ήχος με την απάντηση· απενεργοποίηση για σιωπηλή ανάγνωση",
    "revealSilent": "Εμφάνιση απάντησης",
    "soundOffTip": "Ήχος ανενεργός: μόνο ανάγνωση νοτών.",
    "acousticSample": "Δείγμα ακουστικού οργάνου"
  }
};
for(const [locale,copy] of Object.entries(SOUND_COPY))Object.assign(DICT[locale],copy);
DICT.nl = {
  "title": "Noten lezen · Note Studio",
  "brand": "Noten lezen",
  "language": "Taal",
  "motto": "Elke dag even noten lezen",
  "practiceKicker": "NOTEN LEZEN",
  "questionTitle": "Welke noot is dit?",
  "questionCount": "Opgave {n}",
  "scoreTip": "Let op de sleutel, de voortekens en de plaats van de noot",
  "quarterNote": "● Kwartnoot",
  "answerPrompt": "Bedenk eerst de letternaam (A–G) en toon dan het antwoord.",
  "answerOverline": "GESCHREVEN NOOT",
  "baseLetter": "Stamtoon {letter}",
  "localNameLabel": "Nederlandse nootnaam",
  "replay": "Opnieuw beluisteren",
  "reveal": "Toon antwoord en speel af",
  "judgmentTitle": "Had je het goed?",
  "judgmentHelp": "Beoordeel zelf je antwoord",
  "correct": "Goed",
  "wrong": "Nog niet",
  "next": "Volgende opgave",
  "silentTip": "Je hoort de noot zodra je het antwoord toont.",
  "shortcuts": " Sneltoetsen: spatie = antwoord, 1 = goed, 2 = fout, Enter = volgende, P = opnieuw afspelen",
  "settingsKicker": "OEFENING",
  "settingsTitle": "Oefeninstellingen",
  "clefSetting": "Sleutel",
  "both": "Beide",
  "trebleShort": "Vioolsleutel",
  "bassShort": "Bassleutel",
  "keySetting": "Voortekens",
  "none": "Geen",
  "rangeSetting": "Toonbereik",
  "basic": "Basisbereik",
  "wide": "Extra hulplijnen",
  "instrumentSetting": "Instrument",
  "violin": "Viool",
  "piano": "Piano",
  "random": "Willekeurig",
  "accidentalsLabel": "Incidentele voortekens",
  "accidentalsHelp": "Voeg ♯, ♭ of ♮ toe aan de vaste voortekens",
  "progressKicker": "VOORTGANG",
  "statsTitle": "Oefengeschiedenis",
  "sessionCount": "Deze sessie",
  "sessionAccuracy": "Goed beantwoord",
  "allCount": "Totaal",
  "weakLabel": "Extra oefenen",
  "wrongCount": "{n} keer fout",
  "export": "Geschiedenis exporteren ↗",
  "reset": "Statistieken wissen",
  "helpTitle": "Hoe lees ik deze noten?",
  "helpBody": "De onderste lijn is E4 bij de vioolsleutel en G2 bij de bassleutel. Tel vanaf daar via lijnen en tussenruimten omhoog met de letters A–G. Vaste voortekens gelden voor alle noten met die naam. Een incidenteel voorteken bij de noot gaat voor. Het antwoord geeft de nootnaam en het octaaf.",
  "helpExample": "De tweede lijn bij de vioolsleutel is G4. Met een kruis voor G wordt dat Gis4. De stemtoon is A4 = 440 Hz.",
  "helpNaming": "Het hoofdantwoord gebruikt de internationale letters A–G met ♯ en ♭. Daaronder staat de Nederlandse naam, bijvoorbeeld Fis of Bes.",
  "footer": "Voor mobiel · Ook offline · Voortgang op dit apparaat",
  "clefTreble": "Vioolsleutel",
  "clefBass": "Bassleutel",
  "noSignature": "Geen vaste voortekens",
  "keyCount": "{n} {kind}",
  "sharpWord": "kruis",
  "flatWord": "mol",
  "scoreAria": "{clef}, {signature}, één te benoemen noot",
  "position": "Op deze plaats bij de sleutel ({clef}) staat {note}.",
  "override": "Het {sign} bij de noot krijgt voorrang. Het antwoord is {name}.",
  "keyAlters": "Het vaste voorteken verandert {letter} in {note}.",
  "keyUnaltered": "De vaste voortekens veranderen deze noot niet.",
  "keyIntro": "Toonsoort: {key}.",
  "keyPattern": "{major} majeur · {minor} mineur",
  "sharpSign": "kruis ♯",
  "flatSign": "molteken ♭",
  "naturalSign": "herstellingsteken ♮",
  "audioPreparing": "Klank wordt geladen…",
  "audioError": "Afspelen mislukt. Controleer de geluidsinstellingen van je browser.",
  "storageError": "Lokale opslag is niet beschikbaar",
  "recording": "opname",
  "soundfont": "gesampled instrument",
  "synth": "synthetisch",
  "lowViolin": " (onder het bereik van de viool, gespeeld op piano)",
  "resetConfirm": "Alle oefenstatistieken op dit apparaat wissen? Dit kun je niet ongedaan maken. Exporteer ze eerst als je ze wilt bewaren.",
  "sidebarAria": "Oefeninstellingen en statistieken",
  "soundEnabled": "Geluid afspelen",
  "soundHelp": "Speel de noot bij het tonen van het antwoord. Zet dit uit om in stilte te lezen.",
  "revealSilent": "Toon antwoord",
  "soundOffTip": "Geluid uit. Lees de noot in stilte.",
  "acousticSample": "Instrumentensample"
};
// Match Ear Trainer's answer-window terminology in all suite languages.
const PRACTICE_COPY={
 'zh-CN':['开始练习','结束','作答时间（秒）','留空或输入 0 表示不限时。','时间到','设置练习参数，然后开始练习。'],
 'zh-TW':['開始練習','結束','作答時間（秒）','留空或輸入 0 表示不限時。','時間到','設定練習參數，然後開始練習。'],
 en:['Start practice','Stop','Answer time (seconds)','Leave blank or enter 0 for no time limit.','Time up','Choose your settings, then start practice.'],
 de:['Übung starten','Stopp','Antwortzeit (Sek.)','Leer lassen oder 0 eingeben: kein Zeitlimit.','Zeit abgelaufen','Wähle deine Einstellungen und starte die Übung.'],
 nl:['Start de oefening','Stop','Antwoordtijd (seconden)','Laat leeg of voer 0 in voor onbeperkte tijd.','Tijd om','Kies je instellingen en start de oefening.'],
 fr:['Commencer','Arrêter','Temps de réponse (secondes)','Laissez vide ou saisissez 0 pour un temps illimité.','Temps écoulé','Choisissez vos réglages, puis commencez.'],
 it:['Inizia pratica','Termina','Tempo di risposta (s)','Lascia vuoto o inserisci 0 per non avere limiti di tempo.','Tempo scaduto','Scegli le impostazioni, poi inizia la pratica.'],
 ja:['練習開始','終了','回答時間（秒）','空欄または 0 で時間制限なし。','時間切れ','練習の設定を選んでから開始してください。'],
 el:['Έναρξη','Διακοπή','Χρόνος απάντησης (δ)','Αφήστε κενό ή εισαγάγετε 0 για απεριόριστο χρόνο.','Τέλος χρόνου','Επιλέξτε τις ρυθμίσεις σας και ξεκινήστε την εξάσκηση.']
};
for(const [locale,values] of Object.entries(PRACTICE_COPY))
 ['startPractice','stopPractice','answerTime','timeHint','timeout','readyPrompt'].forEach((key,i)=>DICT[locale][key]=values[i]);
const LANGUAGES=Object.keys(DICT);
const SOLFEGE={C:0,D:1,E:2,F:3,G:4,A:5,B:6};
const SOLFEGE_NAMES={
 'zh-CN':['Do','Re','Mi','Fa','Sol','La','Si'],
 'zh-TW':['Do','Re','Mi','Fa','Sol','La','Si'],
 en:['Do','Re','Mi','Fa','Sol','La','Ti'],
 it:['Do','Re','Mi','Fa','Sol','La','Si'],
 fr:['do','ré','mi','fa','sol','la','si'],
 ja:['ド','レ','ミ','ファ','ソ','ラ','シ'],
 el:['Ντο','Ρε','Μι','Φα','Σολ','Λα','Σι']
};
const GERMAN={C:['C','Cis','Ces'],D:['D','Dis','Des'],E:['E','Eis','Es'],F:['F','Fis','Fes'],G:['G','Gis','Ges'],A:['A','Ais','As'],B:['H','His','B']};
function get(lang,key,values={}){
 const template=(DICT[lang]||DICT['zh-CN'])[key]??DICT['zh-CN'][key]??key;
 return template.replace(/\{([\w]+)\}/g,(_,name)=>String(values[name]??''));
}
function note(lang,letter,accidental=0,octave=null){
 const loc=DICT[lang]?lang:'zh-CN';
 let name;
 if(loc==='nl' && letter==='B') name=['B','Bis','Bes'][accidental===1?1:accidental===-1?2:0];
 else if(loc==='de'||loc==='nl')name=GERMAN[letter][accidental===1?1:accidental===-1?2:0];
 else{
  name=SOLFEGE_NAMES[loc][SOLFEGE[letter]];
  if(accidental===1)name+='♯';
  if(accidental===-1)name+='♭';
 }
 return name+(octave===null?'':octave);
}
function keyName(lang,signature,core){
 const [major,minor]=core.SIG_LABELS[signature];
 const localized=token=>{
  const m=/^([A-Ga-g])([♯♭]?)$/.exec(token);
  if(!m)return token;
  return note(lang,m[1].toUpperCase(),m[2]==='♯'?1:m[2]==='♭'?-1:0);
 };
 return get(lang,'keyPattern',{major:localized(major),minor:localized(minor)});
}
root.NoteI18n={DICT,LANGUAGES,get,note,keyName};
if(typeof module!=='undefined'&&module.exports)module.exports=root.NoteI18n;
})(typeof window!=='undefined'?window:globalThis);
