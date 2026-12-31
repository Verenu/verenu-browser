// What counts as a dictation button. This file is data; detect.js applies it.
//
// How to read a phrase: names are lowercased, accents are removed and every
// run of punctuation becomes one space, with a space at both ends. So
// " dictat" means "a word that starts with dictat" and " mic " means exactly
// the word "mic". Languages written without spaces have no spaces here.
//
// The rules, in order (see `judge` in detect.js):
//   0. Visible text that is a sentence, or says something else: not ours. A
//      START name next to a microphone counts as no name.
//   0b. The whole name is one of HOLD: ours, next to a text box. See there.
//   1. A NEVER phrase in the name or the visible text: not ours.
//   2. A DICTATE phrase in the name: ours.
//   3. A NEVER_IDS word in an id, class, test id or icon name: not ours.
//   4. A DICTATE_IDS word there: ours, whatever the name says.
//   5. A name that says something else: not ours.
//   6. Only a microphone (a MICROPHONE name, a MIC_IDS word or a microphone
//      drawing): ours, unless it is an on/off switch or sits next to camera or
//      hang-up buttons, which means a call. Its text box must be close by.
// And always: there must be a text box to put the words in.
(() => {
  const DICTATE = [
    // English
    ' dictat', ' voice typ', ' voice input', ' voice entry', ' voice to text', ' speech to text', ' speech input',
    ' speech recogni', ' speak to type', ' type with your voice', ' type by voice',
    ' voice search', ' search by voice', ' search with your voice', ' search using voice', ' search with voice',
    ' translate by voice', ' speak to search', ' speak to translate',
    // German, Dutch
    ' diktier', ' diktat', ' spracheingabe', ' sprache zu text', ' sprache in text', ' spracherkennung', ' sprachsuche',
    ' suche per sprache', ' suchen per sprache', ' per sprache such', ' mit sprache such', ' sprachgesteuerte suche',
    ' dicteer', ' dicteren', ' spraakinvoer', ' spraak naar tekst', ' typen met spraak', ' zoeken met spraak',
    ' zoeken via spraak', ' gesproken zoekopdracht', ' spraakgestuurd zoeken',
    // French, Spanish, Portuguese, Italian, Catalan, Romanian
    ' dicter', ' dictee', ' dictez', ' saisie vocale', ' entree vocale', ' recherche vocale', ' reconnaissance vocale',
    ' recherche par commande vocale', ' effectuer une recherche vocale',
    ' dictar', ' dictado', ' dicta ', ' entrada de voz', ' entrada por voz', ' escritura por voz', ' escribir por voz',
    ' buscar por voz', ' busqueda por voz', ' buscar con la voz', ' voz a texto', ' reconocimiento de voz',
    ' ditar', ' ditado', ' digitacao por voz', ' digitar por voz', ' pesquisa por voz', ' pesquisar por voz',
    ' busca por voz', ' voz para texto', ' introducao por voz',
    ' dettatura', ' dettare', ' detta ', ' input vocale', ' inserimento vocale', ' digitazione vocale', ' ricerca vocale',
    ' cerca con la voce', ' cerca tramite voce',
    ' entrada de veu', ' cerca per veu', ' introducere vocala', ' cautare vocala', ' tastare vocala',
    // Swedish, Danish, Norwegian, Finnish
    ' diktera', ' diktering', ' dikter ', ' röstinmatning', ' röstsök', ' sök med rösten', ' tal till text',
    ' taleindtastning', ' stemmeindtastning', ' stemmesøg', ' talesøg', ' tale til tekst', ' stemmesøk', ' talesøk',
    ' taleinndata', ' sanele', ' sanelu', ' puhesyöt', ' puhehaku', ' äänihaku', ' puhe tekstiksi',
    // Polish, Czech, Slovak, Hungarian, Croatian, Serbian
    ' dykt', ' wprowadzanie głosowe', ' pisanie głosowe', ' wpisywanie głosowe', ' wyszukiwanie głosowe', ' mowa na tekst',
    ' diktov', ' hlasové zadávání', ' hlasové zadávanie', ' hlasový vstup', ' hlasové psaní', ' hlasové vyhledávání',
    ' hlasové vyhľadávanie', ' převod řeči na text', ' diktál', ' hangbevitel', ' hangalapú', ' beszédfelismerés',
    ' diktir', ' glasovni unos', ' glasovno pretraž', ' диктир', ' гласовни унос',
    // Russian, Ukrainian, Bulgarian, Greek
    ' диктов', ' надиктов', ' продиктов', ' голосовой ввод', ' голосового ввода', ' голосовой поиск', ' голосовой набор',
    ' речь в текст', ' диктув', ' голосове введення', ' голосовий ввід', ' голосовий пошук', ' мовлення в текст',
    ' гласово въвеждане', ' гласово търсене', ' υπαγόρ', ' φωνητική εισαγωγή', ' φωνητική αναζήτηση',
    ' φωνητική πληκτρολόγηση', ' ομιλία σε κείμενο',
    // Turkish, Arabic, Hebrew, Persian
    ' dikte', ' sesle yaz', ' sesli yaz', ' sesli giriş', ' sesle ara', ' sesli ara', ' konuşmayı metne', ' konuşmadan metne',
    ' إملاء', 'الإملاء', 'إدخال صوتي', 'الإدخال الصوتي', 'بحث صوتي', 'البحث الصوتي', 'البحث بالصوت', 'الكتابة بالصوت',
    'الكلام إلى نص', 'הכתבה', 'להכתיב', 'קלט קולי', 'חיפוש קולי', 'הקלדה קולית', 'דיבור לטקסט',
    'دیکته', 'تایپ صوتی', 'ورودی صوتی', 'جستجوی صوتی', 'گفتار به متن',
    // Hindi, Bengali, Tamil, Telugu
    'श्रुतलेख', 'डिक्टेट', 'बोलकर लिख', 'बोलकर टाइप', 'बोलकर खोज', 'वॉइस इनपुट', 'वॉयस इनपुट', 'वॉइस टाइपिंग', 'वॉयस टाइपिंग',
    'ভয়েস ইনপুট', 'ভয়েস টাইপিং', 'ভয়েস সার্চ', 'শ্রুতলিপি', 'குரல் உள்ளீடு', 'குரல் தேடல்', 'వాయిస్ ఇన్పుట్', 'వాయిస్ సెర్చ్',
    // Indonesian, Malay, Vietnamese, Thai
    ' imlak', ' input suara', ' masukan suara', ' ketik dengan suara', ' penelusuran suara', ' pencarian suara',
    ' telusuri dengan suara', ' cari dengan suara', ' carian suara', ' suara ke teks',
    ' đọc chính tả', ' nhập bằng giọng nói', ' nhập liệu bằng giọng nói', ' tìm kiếm bằng giọng nói', ' giọng nói thành văn bản',
    'ป้อนตามคำบอก', 'เขียนตามคำบอก', 'พิมพ์ด้วยเสียง', 'ป้อนด้วยเสียง', 'ป้อนข้อมูลด้วยเสียง', 'ค้นหาด้วยเสียง',
    // Japanese, Chinese, Korean
    '音声入力', '音声で入力', 'ディクテーション', '口述', '音声検索', '音声で検索',
    '听写', '聽寫', '语音输入', '語音輸入', '语音键入', '语音搜索', '語音搜尋', '语音转文字', '語音轉文字', '语音识别', '語音辨識',
    '받아쓰기', '음성 입력', '음성으로 입력', '음성 타이핑', '음성 검색', '음성으로 검색',
  ];

  const MICROPHONE = [
    ' mic ', ' microphone ', ' tap to speak', ' click to speak', ' start speaking', ' mikrofon', ' micro ', ' microfono',
    ' microfone', ' microfon', ' microfoon', ' mikropon', ' micrô ', ' μικρόφωνο', ' микрофон', ' мікрофон', 'ميكروفون',
    'מיקרופון', 'میکروفون', 'माइक', 'মাইক্রোফোন', 'ไมโครโฟน', 'マイク', '麦克风', '麥克風', '话筒', '마이크',
  ];

  // Whole names that say nothing about what is started.
  const START = [
    'start', 'start stop', 'start pause', 'speak', 'speak now', 'start listening', 'sprechen', 'jetzt sprechen', 'parler', 'hablar',
    'falar', 'parla', 'spreken', 'говорить', '話す', '说话', '說話', '말하기',
  ];

  // How a name ends that says whether something is on, such as "Microphone on". That is a switch, not a start.
  const STATE = [
    ' on ', ' off ', ' ein ', ' an ', ' aus ', ' active ', ' desactive ', ' activado ', ' desactivado ', ' ativado ', ' desativado ',
    ' attivo ', ' disattivato ', ' aan ', ' uit ', ' включен ', ' выключен ', 'オン ', 'オフ ', '开 ', '关 ', '켜짐 ', '꺼짐 ',
  ];

  // Whole names of a button that records speech while it is held. Claude names its dictation like this. "Record"
  // in any other name stays in NEVER: it is a voice message, a screen recorder or a voice memo. "Hold to talk" is a
  // walkie-talkie or a call. These names say as little as a drawing of a microphone, so the box must be close by.
  const HOLD = [
    'hold to record', 'press and hold to record', 'press hold to record', 'click and hold to record', 'tap and hold to record',
    'touch and hold to record', 'long press to record', 'hold to speak', 'press and hold to speak', 'click and hold to speak',
    'gedrückt halten zum aufnehmen', 'zum aufnehmen gedrückt halten', 'maintenir pour enregistrer', 'appuyer et maintenir pour enregistrer',
    'appuyez et maintenez pour enregistrer', 'maintenez appuyé pour enregistrer', 'mantén pulsado para grabar', 'mantén presionado para grabar',
    'mantener pulsado para grabar', 'pressione e segure para gravar', 'segure para gravar', 'tieni premuto per registrare',
    'tekan dan tahan untuk merekam', '長押しして録音', '長押しで録音', '길게 눌러 녹음', '길게 눌러서 녹음', '按住以录音', '按住以錄音',
  ];

  const NEVER = [
    // What to do with text that is already there
    ' dictated', ' accept', ' clear', ' delete', ' erase', ' copy', ' save', ' download', ' export', ' print', ' insert ', ' undo',
    // Trying out a microphone
    ' test ', ' check ', ' allow', ' access', ' source ', ' channel ',
    // Mute and unmute, microphone permission and device settings
    ' mute', ' unmute', ' turn on mic', ' turn off mic', ' turn on your mic', ' turn off your mic', ' turn mic', ' enable mic',
    ' disable mic', ' allow mic', ' permission', ' settings', ' select mic', ' choose mic', ' test mic', ' input device',
    ' stumm', ' stummschalt', ' mikrofon ein', ' mikrofon aus', ' mikrofon aktivieren', ' mikrofon deaktivieren', ' einstellungen',
    ' dempen', ' dempen opheffen', ' microfoon aan', ' microfoon uit', ' activer le micro', ' desactiver le micro', ' couper le micro',
    ' reactiver le', ' silenciar', ' activar el mic', ' desactivar el mic', ' activar mic', ' desactivar mic', ' reactivar',
    ' ativar mic', ' ativar o mic', ' desativar mic', ' desativar o mic', ' ativar som', ' attiva mic', ' attiva il mic',
    ' disattiva', ' riattiva', ' slå på mikrofon', ' slå av mikrofon', ' stäng av', ' slå fra', ' slå til', ' mykistä',
    ' wycisz', ' wyłącz mikrofon', ' włącz mikrofon', ' ztlumit', ' stlmiť', ' némít', ' σίγαση', ' включить микрофон',
    ' выключить микрофон', ' включить звук', ' выключить звук', ' увімкнути мікрофон', ' вимкнути мікрофон', ' mikrofonu aç',
    ' mikrofonu kapat', ' sesi kapat', ' sesi aç', 'كتم', 'השתק', 'म्यूट', ' bisukan', ' tắt tiếng', ' bật tiếng', ' tắt mic', ' bật mic',
    'ปิดเสียง', 'เปิดไมโครโฟน', 'ปิดไมโครโฟน', 'ミュート', 'マイクをオン', 'マイクをオフ', '静音', '靜音', '开启麦克风', '关闭麦克风', '打开麦克风',
    '開啟麥克風', '關閉麥克風', '음소거', '마이크 켜기', '마이크 끄기',
    // Voice messages and recordings
    ' voice message', ' voice note', ' voice memo', ' voice clip', ' audio message', ' audio note', ' audio clip', ' record',
    ' sprachnachricht', ' aufnehmen', ' aufnahme', ' aufzeichn', ' spraakbericht', ' opnemen', ' opname', ' message vocal', ' note vocale',
    ' message audio', ' enregistrer', ' mensaje de voz', ' nota de voz', ' mensaje de audio', ' grabar', ' mensagem de voz',
    ' mensagem de áudio', ' gravar', ' messaggio vocale', ' nota vocale', ' registra', ' röstmeddelande', ' spela in',
    ' talebesked', ' stemmebesked', ' talemelding', ' ääniviesti', ' wiadomość głosowa', ' nagraj', ' hlasová zpráva',
    ' hlasová správa', ' nahrát', ' nahrať', ' hangüzenet', ' φωνητικό μήνυμα', ' голосовое сообщение', ' голосового сообщения',
    ' записать', ' запись', ' голосове повідомлення', ' записати', ' sesli mesaj', ' ses kaydı', 'رسالة صوتية', 'تسجيل', 'הודעה קולית',
    'הקלט', 'वॉइस मैसेज', ' pesan suara', ' rekam', ' tin nhắn thoại', ' ghi âm', 'ข้อความเสียง', 'บันทึกเสียง', '録音',
    '音声メッセージ', 'ボイスメッセージ', '语音消息', '語音訊息', '录音', '錄音', '음성 메시지', '녹음',
    // Live conversation and calls
    ' voice mode', ' voice chat', ' voice conversation', ' voice call', ' voice assistant', ' live ', ' talk to ', ' talk with ',
    ' conversation', ' call ', ' sprachmodus', ' sprachchat', ' anruf', ' spraakmodus', ' mode vocal', ' appel ', ' modo de voz',
    ' modo voz', ' llamada', ' chamada', ' modalità vocale', ' chiamata', ' röstläge', ' tryb głosowy', ' hlasový režim',
    ' голосовой режим', ' режим голоса', ' голосовой чат', ' голосовий режим', ' звонок', ' ses modu', ' sesli mod',
    ' sesli sohbet', 'الوضع الصوتي', 'מצב קולי', 'वॉइस मोड', ' mode suara', ' chế độ giọng nói', 'โหมดเสียง', '音声モード',
    'ボイスモード', '音声会話', '语音模式', '語音模式', '语音通话', '語音通話', '通話', '음성 모드', '음성 대화', '통화',
    // Recognizing music, and reading aloud
    ' identify', ' song', ' music', ' shazam', ' musik', ' musique', '识曲', '聽歌', '노래', ' read aloud', ' speak aloud', ' listen',
    ' text to speech', ' play ', ' vorlesen', ' écouter', ' escuchar', ' ouvir', ' ascolta', '朗读', '朗讀', '読み上げ',
    // The site is already dictating and this ends it
    ' stop', ' cancel', ' submit', ' finish', ' beenden', ' abbrechen', ' arrêter', ' annuler', ' terminer', ' detener',
    ' cancelar', ' parar', ' interrompi', ' annulla', ' avbryt', ' zatrzymaj', ' anuluj', ' zastavit', ' zrušit', ' останов',
    ' отмен', ' зупин', ' скасув', ' durdur', ' iptal', 'إيقاف', 'إلغاء', 'עצור', 'ביטול', ' hentikan', ' batal', ' dừng', ' hủy',
    'หยุด', 'ยกเลิก', '停止', '取消', 'キャンセル', '终止', '중지', '취소',
  ];

  // Labels that show the neighbours are call controls.
  const CALL_CONTROLS = [
    ' camera', ' kamera', ' cámara', ' câmera', ' caméra', ' telecamera', ' камер', ' leave ', ' hang up', ' end call',
    ' auflegen', ' raccrocher', ' colgar', ' share screen', ' present now', 'カメラ', '摄像头', '攝影機', '카메라', 'الكاميرا',
  ];

  const DICTATE_IDS = [
    ' dictat', ' speech to text', ' speechtotext', ' stt ', ' voice input', ' voiceinput', ' voice typing', ' voice to text',
    ' voice search', ' voicesearch', ' search by voice', ' speech input', ' speech recogni', ' voice recognition',
  ];
  const MIC_IDS = [' mic ', ' microphone', ' keyboard voice ', ' anticon audio ', ' mikrofon', ' voice '];
  const NEVER_IDS = [
    ' mute', ' unmute', ' muted', ' mic off', ' microphone off', ' mic slash', ' microphone slash', ' voice mode', ' voicemode',
    ' voice message', ' voice note', ' voice chat', ' voice call', ' video call', ' call controls', ' audio message', ' record',
    ' conversation', ' tts ', ' text to speech', ' stop', ' waveform', ' settings', ' speech bubble',
  ];

  // Text that icon fonts draw as a microphone.
  const ICON_TEXT = ['mic', 'mic_none', 'keyboard_voice', 'settings_voice', '🎤', '🎙', '🎙️'];

  // How the microphone drawings of common icon sets start.
  const ICON_PATHS = [
    'M12 14c1.66 0 3-1.34 3-3V5', 'M12 14c1.66 0 2.99-1.34 2.99', 'M12 15c1.66 0 2.99-1.34 2.99', // Material
    'M19 10v2a7 7 0 0 1-14 0v-2', 'M12 2a3 3 0 0 0-3 3v7a3 3 0', 'M12 1a3 3 0 0 0-3 3v8a3 3 0', // Lucide, Feather
    'M12 18.75a6 6 0 0 0 6-6v-1.5', 'M8.25 4.5a3.75 3.75 0 1 1 7.5', 'M7 4a3 3 0 0 1 6 0v6a3 3 0', 'M8 1a2 2 0 0 0-2 2v4a2 2 0', // Heroicons
    'M3.5 6.5A.5.5 0 0 1 4 7v1a4', 'M5 3a3 3 0 0 1 6 0v5a3 3 0', // Bootstrap
    'M192 0C139 0 96 43 96 96', 'M96 96c0-53 43-96 96-96', 'M320 64C267 64 224 107 224', 'M224 160C224 107 267 64', // Font Awesome
    'M128 176a48.05 48.05 0 0 0 48-48V64', 'M9 5a3 3 0 0 1 3 -3a3 3 0 0 1', 'M19 9a1 1 0 0 1 1 1a8 8 0', // Phosphor, Tabler
    'M12 2A3 3 0 0 1 15 5V11A3 3 0', 'M11.9998 3C10.3429 3 8.99976', 'M11.9998 1C14.7612 1 16.9998', // MDI, Remix
    'M192 448h128M384 208v32c0', 'M10 13a3 3 0 0 0 3-3V5a3 3 0', 'M18.25 11c.38 0 .7.28.74.65', // Ionicons, Fluent
    'M23 14v3A7 7 0 0 1 9 17V14H7', 'M842 454c0-4.4-3.6-8-8-8h-60', 'M512 624c93.9 0 170-75.2', // Carbon, Ant Design
  ];

  // Sites the rules above get wrong. Keys are host names and also cover their
  // subdomains. All values are CSS selectors:
  //   button: always a dictation button     ignore: never one     box: where its text goes
  /** @type {Record<string, {button?: string, ignore?: string, box?: string}>} */
  const SITES = {
    // "Start voice recording" is a voice message elsewhere; here it is transcribed into the draft.
    'huggingface.co': { button: 'button[aria-label="Start voice recording"]' },
    // A picture of a microphone in the instructions.
    'dictation.io': { ignore: 'img.bars' },
    // The picture is called micoff2.png.
    'speechnotes.co': { button: '#start_button', box: '#results_box' },
  };

  globalThis.verenu ??= /** @type {any} */ ({});
  globalThis.verenu.rules = {
    DICTATE, MICROPHONE, START, STATE, HOLD, NEVER, CALL_CONTROLS, DICTATE_IDS, MIC_IDS, NEVER_IDS, ICON_TEXT, ICON_PATHS, SITES,
  };
})();
