/* CLAPPY – Jakub Linart. Plain JS, no framework. Backups from the older CLAPPY can be loaded. */
(function () {
'use strict';
var VERSION = '__VERSION__'; // filled in by build.js from package.json
var KEY = 'clapperboard_logger_pc_v1';          // same storage key as v1/v2, so existing data loads
var SYNC_AT = 'cl_sync_at', LANG_KEY = 'cl_lang';
var CAMS = ['A', 'B', 'C', 'D', 'E', 'F'];

/* ---------------- timecode math (from v1, with the v2 midnight wrap) ---------------- */
function rate(f) { return f === 30 || f === 60 ? f * 1000 / 1001 : f; }
function df(f) { return f === 30 || f === 60; }
function dayFrames(f) { return df(f) ? (f === 30 ? 17982 : 35964) * 144 : f * 86400; }
function tc(n, f) {
  var D = dayFrames(f); n = ((Math.floor(n) % D) + D) % D;   // 23:59:59:FF -> 00:00:00:00
  var d = df(f);
  if (d) { var dr = f === 30 ? 2 : 4, fm = f * 60 - dr, f10 = f * 600 - dr * 9, T = Math.floor(n / f10), M = n % f10; n += dr * 9 * T + (M > dr ? dr * Math.floor((M - dr) / fm) : 0); }
  var z = function (x) { return String(x).padStart(2, '0'); };
  return z(Math.floor(n / (f * 3600))) + ':' + z(Math.floor(n / (f * 60)) % 60) + ':' + z(Math.floor(n / f) % 60) + (d ? ';' : ':') + z(n % f);
}
function parse(s, f) {
  var q = String(s).replace(/\D/g, ''); if (!q || q.length > 8) return null;
  q = q.padStart(8, '0');
  var h = +q.slice(0, 2), m = +q.slice(2, 4), c = +q.slice(4, 6), r = +q.slice(6, 8);
  if (h > 23 || m > 59 || c > 59 || r >= f) return null;
  var n = ((h * 60 + m) * 60 + c) * f + r;
  if (df(f)) { var dr = f === 30 ? 2 : 4, tm = h * 60 + m; n -= dr * (tm - Math.floor(tm / 10)); }
  return n;
}
function real(d, f, o) { var ms = ((d.getHours() * 60 + d.getMinutes()) * 60 + d.getSeconds()) * 1000 + d.getMilliseconds(); return Math.floor(ms / 1000 * rate(f)) + (o || 0); }
function wrapDiff(o, f) { var D = dayFrames(f); o %= D; if (o > D / 2) o -= D; if (o < -D / 2) o += D; return o; } // shortest way round midnight
function offsetFor(q, at, f) { var n = parse(q, f); return n == null ? null : wrapDiff(n - real(at, f, 0), f); }
function fmtTcInput(v) { return String(v).replace(/\D/g, '').slice(0, 8).replace(/(\d\d)(?=\d)/g, '$1:'); }

/* ---------------- texts ---------------- */
var L = {
  cs: {
    slate: 'Klapka', time: 'Čas', enterTc: 'Zadat TC', scan: 'Skenovat', reset: 'Vynulovat', scene: 'Obraz', setup: 'Postavení', take: 'Jetí',
    kSpace: 'MEZERNÍK', slateSub: 'zapsat čas a jetí', nextSetup: 'Další postavení', newScene: 'Nový obraz', quickNotes: 'Rychlé poznámky k poslední klapce',
    pointNote: 'Poznámka k pointu… (nepovinné)', pointSub: 'zapsat aktuální čas', log: 'Záznam dne', fAll: 'Vše', fSlates: 'Klapky', fPoints: 'Pointy', fGood: 'Dobré',
    search: 'Hledat…', goodTakes: 'Dobrá jetí', shooting: 'Doba natáčení', settings: 'Nastavení', bigSlate: 'Velká klapka přes celou obrazovku', minus: 'Ubrat', plus: 'Přidat',
    lblReal: 'Reálný čas', lblSync: 'Timecode kamery', lblZero: 'Stopky od nuly', notSynced: 'Nesynchronizováno', syncAgo: 'Sync před ', resync: ' – synchronizuj znovu',
    realChip: 'Bez synchronizace', zeroRun: 'Stopky běží', zeroStop: 'Stopky stojí', start: 'Spustit', pause: 'Pozastavit', shift: 'Posun ',
    emptyT: 'Zatím žádné záznamy', emptyS: 'Klapku zapíšeš mezerníkem nebo velkým tlačítkem.', emptyF: 'Nic neodpovídá filtru.',
    noScene: 'Zadej číslo obrazu', added: 'Poznámka přidána ke klapce ', noSlate: 'Zatím není žádná klapka', custom: '+ Vlastní', newTag: 'Nová vlastní poznámka', add: 'Přidat',
    note: 'Poznámka', cameras: 'Kamery', rating: 'Hodnocení', rNone: 'Bez', del: 'Smazat záznam', deleted: 'Smazáno', undo: 'Vrátit', done: 'Hotovo', more: 'Zobrazeno posledních ',
    syncTitle: 'Synchronizace s kamerou', syncHelp: 'Napiš čas, který kamera za chvíli ukáže. Ve chvíli, kdy ho ukáže, klepni na Synchronizovat teď.',
    syncNow: 'Synchronizovat teď', fine: 'Doladění o snímky', toReal: 'Zrušit synchronizaci', scanCam: 'Skenovat displej kamery', badTc: 'Zadej timecode jako HH:MM:SS:FF',
    synced: 'Synchronizováno', offsetNow: 'Posun proti reálnému času: ',
    exTitle: 'Export', exSub: 'Všechny záznamy dne', csv: ['CSV tabulka', 'Excel, Google Sheets, Numbers'], edl: ['DaVinci Resolve markery (EDL)', 'Timeline › Import › Timeline Markers from EDL'],
    dvt: ['DaVinci markery jako text', 'Seznam pro ruční přepis'], txt: ['TXT report', 'Přehled klapek podle obrazů a pointů'], json: ['Záloha JSON', 'Načteš zpět v Nastavení'],
    exported: 'Uloženo: ', nothing: 'Není co exportovat', copyT: 'Stažení je zablokované', copyS: 'Zkopíruj text a ulož ho ručně.',
    setTitle: 'Nastavení', project: 'Projekt', pName: 'Název projektu', pDay: 'Natáčecí den', pDir: 'Režie', pDop: 'Kamera (DoP)', pDate: 'Datum',
    lang: 'Jazyk', sound: 'Zvuk při zápisu', inclReal: 'Reálný čas v exportech', tags: 'Vlastní poznámky', tagsHelp: 'Zobrazí se u klapky i u pointů.',
    data: 'Data', load: 'Načíst zálohu', delPts: 'Smazat pointy', delSl: 'Smazat klapky', resetAll: 'Smazat vše',
    confirmDel: 'Opravdu smazat záznamy: ', resetText: 'Smaže všechny záznamy, projekt, synchronizaci i nastavení. Nevratné.', yesDel: 'Ano, smazat', cancel: 'Zrušit',
    loadTitle: 'Načíst zálohu', loadText: 'Nahradí současná data. Záznamů v záloze: ', loadYes: 'Načíst', loaded: 'Záloha načtena', badFile: 'Neplatný soubor zálohy', about: 'Verze ',
    noProj: 'Bez projektu – klikni a vyplň', dayShort: 'Den ', dirShort: 'Režie ', tapClose: 'Klepni kamkoli pro zavření',
    qPoints: ['Začátek', 'Konec show', 'Potlesk', 'Chyba', 'Střih', 'Dobrý take', 'Přestávka', 'Tma', 'Opona'],
    qNotes: ['Hluk', 'Focus', 'Chyba herce', 'Chyba kamery', 'Dobré']
  },
  en: {
    slate: 'Slate', time: 'Time', enterTc: 'Enter TC', scan: 'Scan', reset: 'Reset', scene: 'Scene', setup: 'Setup', take: 'Take',
    kSpace: 'SPACE', slateSub: 'log time and take', nextSetup: 'Next setup', newScene: 'New scene', quickNotes: 'Quick notes for the last slate',
    pointNote: 'Point note… (optional)', pointSub: 'log current time', log: 'Today’s log', fAll: 'All', fSlates: 'Slates', fPoints: 'Points', fGood: 'Good',
    search: 'Search…', goodTakes: 'Good takes', shooting: 'Shooting time', settings: 'Settings', bigSlate: 'Full-screen slate', minus: 'Decrease', plus: 'Increase',
    lblReal: 'Real time', lblSync: 'Camera timecode', lblZero: 'Stopwatch from zero', notSynced: 'Not synced', syncAgo: 'Synced ', resync: ' – re-sync now',
    realChip: 'Not synced to a camera', zeroRun: 'Stopwatch running', zeroStop: 'Stopwatch stopped', start: 'Start', pause: 'Pause', shift: 'Offset ',
    emptyT: 'No records yet', emptyS: 'Log a slate with the space bar or the big button.', emptyF: 'Nothing matches the filter.',
    noScene: 'Enter a scene number', added: 'Note added to slate ', noSlate: 'No slate yet', custom: '+ Custom', newTag: 'New custom note', add: 'Add',
    note: 'Note', cameras: 'Cameras', rating: 'Rating', rNone: 'None', del: 'Delete record', deleted: 'Deleted', undo: 'Undo', done: 'Done', more: 'Showing the latest ',
    syncTitle: 'Sync with camera', syncHelp: 'Type a time the camera is about to show. Tap Sync now at the moment it shows it.',
    syncNow: 'Sync now', fine: 'Fine-tune by frames', toReal: 'Remove sync', scanCam: 'Scan the camera display', badTc: 'Enter timecode as HH:MM:SS:FF',
    synced: 'Synced', offsetNow: 'Offset from real time: ',
    exTitle: 'Export', exSub: 'All records of the day', csv: ['CSV spreadsheet', 'Excel, Google Sheets, Numbers'], edl: ['DaVinci Resolve markers (EDL)', 'Timeline › Import › Timeline Markers from EDL'],
    dvt: ['DaVinci markers as text', 'List for manual entry'], txt: ['TXT report', 'Slates by scene and points'], json: ['JSON backup', 'Load it back in Settings'],
    exported: 'Saved: ', nothing: 'Nothing to export', copyT: 'Download is blocked', copyS: 'Copy the text and save it manually.',
    setTitle: 'Settings', project: 'Project', pName: 'Project name', pDay: 'Shooting day', pDir: 'Director', pDop: 'Camera (DoP)', pDate: 'Date',
    lang: 'Language', sound: 'Sound on log', inclReal: 'Real time in exports', tags: 'Custom notes', tagsHelp: 'Shown for slates and points.',
    data: 'Data', load: 'Load backup', delPts: 'Delete points', delSl: 'Delete slates', resetAll: 'Delete everything',
    confirmDel: 'Really delete records: ', resetText: 'Deletes all records, the project, sync and settings. Cannot be undone.', yesDel: 'Yes, delete', cancel: 'Cancel',
    loadTitle: 'Load backup', loadText: 'Replaces the current data. Records in the backup: ', loadYes: 'Load', loaded: 'Backup loaded', badFile: 'Invalid backup file', about: 'Version ',
    noProj: 'No project – click to fill in', dayShort: 'Day ', dirShort: 'Dir. ', tapClose: 'Tap anywhere to close',
    qPoints: ['Start', 'End of show', 'Applause', 'Error', 'Cut', 'Good take', 'Intermezzo', 'Blackout', 'Curtain'],
    qNotes: ['Sound', 'Focus', 'Actor error', 'Camera error', 'Good']
  }
};
var lang = (function () { try { var v = localStorage.getItem(LANG_KEY); if (v === 'cs' || v === 'en') return v; } catch (e) {} return /^(cs|sk)/i.test(navigator.language || '') ? 'cs' : 'en'; })();
function t(k) { return L[lang][k]; }

/* ---------------- state + storage ---------------- */
var S = { records: [], obraz: 1, postaveni: 1, jeti: 1, fps: 25, interlaced50i: false, totalFrames: 0, timeMode: 'real', logMode: 'klapka',
  soundEnabled: true, exportIncludeReal: true, customTags: [], offset: 0, pj: { name: '', day: '', dop: '', dir: '', date: '' } };
var UI = { filter: 'all', q: '', zeroRun: false, zeroStart: 0, zeroBase: 0, newId: null };

function normRecord(k) {
  var g = Object.assign({ rating: null, type: 'klapka' }, k, { id: String(k.id) });
  if (!Array.isArray(g.kamery)) g.kamery = g.kamera ? [String(g.kamera).toUpperCase()] : g.type === 'klapka' ? ['A', 'B'] : [];
  g.kamery = g.kamery.map(function (c) { return String(c).toUpperCase(); }).filter(function (c) { return CAMS.indexOf(c) >= 0; });
  if (!g.kamery.length && g.type === 'klapka') g.kamery = ['A', 'B'];
  if (g.type === 'klapka' && typeof g.obraz === 'number') g.label = g.obraz + '/' + (g.postaveni || 1) + '/' + (g.jeti || 1);
  return g;
}
function setPj(p) { p = p || {}; S.pj = { name: String(p.name || ''), day: String(p.day || ''), dop: String(p.dop || ''), dir: String(p.dir || ''), date: String(p.date || '') }; }
function load() {
  try {
    var raw = localStorage.getItem(KEY); if (!raw) return;
    var y = JSON.parse(raw);
    if (Array.isArray(y.records)) S.records = y.records.map(normRecord).sort(byTime);
    ['obraz', 'postaveni', 'jeti', 'totalFrames', 'offset'].forEach(function (k) { if (typeof y[k] === 'number' && isFinite(y[k])) S[k] = y[k]; });
    if ([24, 25, 30, 50, 60].indexOf(y.fps) >= 0) S.fps = y.fps;
    ['interlaced50i', 'soundEnabled', 'exportIncludeReal'].forEach(function (k) { if (typeof y[k] === 'boolean') S[k] = y[k]; });
    if (['real', 'sync', 'zero'].indexOf(y.timeMode) >= 0) S.timeMode = y.timeMode;
    if (y.logMode === 'klapka' || y.logMode === 'point') S.logMode = y.logMode;
    if (Array.isArray(y.customTags)) S.customTags = y.customTags.map(String);
    if (y.pj && typeof y.pj === 'object') setPj(y.pj);
  } catch (e) { console.warn('load failed', e); }
}
var saveT = 0, dirty = false;
function saveNow() {
  clearTimeout(saveT);
  if (!dirty) return;           // never overwrite stored data with an unchanged in-memory copy
  dirty = false;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Storage full / blocked'); }
}
function save() { dirty = true; clearTimeout(saveT); saveT = setTimeout(saveNow, 250); }
function byTime(a, b) { return a.timestamp - b.timestamp; }
function backupJson() { return JSON.stringify({ app: 'clapperboard_logger', v: 1, records: S.records, fps: S.fps, interlaced50i: S.interlaced50i, offset: S.offset, pj: S.pj, customTags: S.customTags }, null, 1); }

/* ---------------- clock ---------------- */
function nowFrames() {
  if (S.timeMode === 'zero') return UI.zeroRun ? UI.zeroBase + Math.floor((performance.now() - UI.zeroStart) / 1000 * rate(S.fps)) : S.totalFrames;
  return real(new Date(), S.fps, S.timeMode === 'sync' ? S.offset : 0);
}
function nowTc() { var n = nowFrames(); return { timecode: tc(n, S.fps), frames: n }; }
function syncAt() { try { return +localStorage.getItem(SYNC_AT) || 0; } catch (e) { return 0; } }

/* ---------------- dom helpers ---------------- */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ico(id) { return '<svg class="i"><use href="#' + id + '"/></svg>'; }
function uid() { return String(Date.now()) + '_' + Math.random().toString(36).slice(2, 9); }
function pad2(n) { return String(n).padStart(2, '0'); }
function dur(ms) { var m = Math.max(0, Math.floor(ms / 60000)); return Math.floor(m / 60) + ':' + pad2(m % 60) + ' h'; }
function ago(ms) { var m = Math.floor(ms / 60000); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + pad2(m % 60) + ' min'; }
function stamp() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + '_' + pad2(d.getHours()) + '-' + pad2(d.getMinutes()); }

/* ---------------- feedback ---------------- */
var actx = null;
function beep(point) {
  if (!S.soundEnabled) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    var o = actx.createOscillator(), g = actx.createGain(), n = actx.currentTime;
    o.type = point ? 'sine' : 'square'; o.frequency.value = point ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(point ? 0.25 : 0.12, n + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, n + (point ? 0.18 : 0.09));
    o.connect(g); g.connect(actx.destination); o.start(n); o.stop(n + 0.2);
  } catch (e) {}
}
function flash(el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); if (navigator.vibrate) navigator.vibrate(18); }
var toastEl = null, toastT = 0;
function toast(msg, act, fn) {
  if (toastEl) toastEl.remove();
  clearTimeout(toastT);
  toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status');
  toastEl.innerHTML = '<span>' + esc(msg) + '</span>' + (act ? '<button class="btn" type="button">' + esc(act) + '</button>' : '');
  if (act) toastEl.querySelector('button').onclick = function () { fn(); toastEl.remove(); toastEl = null; };
  document.body.appendChild(toastEl);
  var el = toastEl; toastT = setTimeout(function () { el.remove(); if (toastEl === el) toastEl = null; }, act ? 6000 : 2400);
}

/* ---------------- sheets (dialogs) ---------------- */
var sheets = [];
function sheet(html) {
  var scrim = document.createElement('div'); scrim.className = 'scrim';
  scrim.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + '</div>';
  var api = { el: scrim.firstChild, close: function () { scrim.remove(); sheets = sheets.filter(function (s) { return s !== api; }); if (api.onClose) api.onClose(); } };
  scrim.addEventListener('mousedown', function (e) { if (e.target === scrim) api.close(); });
  $$('[data-close]', scrim).forEach(function (b) { b.onclick = api.close; });
  document.body.appendChild(scrim); sheets.push(api);
  var f = $('[autofocus]', scrim); if (f) setTimeout(function () { f.focus(); }, 30);
  return api;
}
function head(title, sub) { return '<h3>' + esc(title) + '<button class="btn ic x" type="button" data-close aria-label="close">' + ico('x') + '</button></h3>' + (sub ? '<div class="sub">' + esc(sub) + '</div>' : ''); }
function confirmBox(title, text, yes, onYes) {
  var s = sheet(head(title) + '<div class="sub" style="margin-top:10px;font-size:14px">' + esc(text) + '</div><div class="acts"><button class="btn" type="button" data-close>' + esc(t('cancel')) + '</button><button class="btn pri" type="button" data-yes>' + esc(yes) + '</button></div>');
  $('[data-yes]', s.el).onclick = function () { s.close(); onYes(); };
}

/* ---------------- logging ---------------- */
function addRecord(r) {
  S.records.push(r); S.records.sort(byTime);
  UI.newId = r.id; save(); renderLog(); renderStats();
  setTimeout(function () { if (UI.newId === r.id) { UI.newId = null; var el = $('.r.new'); if (el) el.classList.remove('new'); } }, 2500);
}
function logSlate() {
  if (!S.obraz) { toast(t('noScene')); $('#nScene').focus(); return; }
  var n = nowTc(), label = S.obraz + '/' + (S.postaveni || 1) + '/' + (S.jeti || 1);
  addRecord({ id: uid(), type: 'klapka', timeMode: S.timeMode, timecode: n.timecode, frames: n.frames, timestamp: Date.now(), obraz: Number(S.obraz),
    postaveni: Number(S.postaveni) || 1, jeti: Number(S.jeti) || 1, kamery: ['A', 'B'], label: label, den: S.pj.day, poznamka: '', realDateISO: new Date().toISOString(), rating: null });
  S.jeti = (S.jeti || 1) + 1; renderCounters(); save();
  beep(false); flash($('#bSlate'));
}
function logPoint(note) {
  var inp = $('#pNote'), typed = note == null;
  var n = nowTc(), txt = String(typed ? inp.value : note).trim();
  addRecord({ id: uid(), type: 'point', timeMode: S.timeMode, timecode: n.timecode, frames: n.frames, timestamp: Date.now(),
    poznamka: txt || (S.timeMode !== 'zero' ? n.timecode.slice(0, 8) : n.timecode), den: S.pj.day, realDateISO: new Date().toISOString(), rating: null, kamery: [] });
  if (typed) inp.value = '';
  renderPointLbl(); beep(true); flash($('#bPoint'));
}
function lastSlate() { for (var i = S.records.length - 1; i >= 0; i--) if (S.records[i].type === 'klapka') return S.records[i]; return null; }
function addNoteToLast(txt) {
  var r = lastSlate(); if (!r) { toast(t('noSlate')); return; }
  r.poznamka = r.poznamka ? r.poznamka + ', ' + txt : txt;
  save(); renderLog(); toast(t('added') + r.label + ': ' + txt);
}
function removeRecords(pred, msg) {
  var before = S.records.slice(), n = 0;
  S.records = S.records.filter(function (r) { if (pred(r)) { n++; return false; } return true; });
  if (!n) return 0;
  save(); renderAll();
  toast((msg || t('deleted')) + (n > 1 ? ' (' + n + ')' : ''), t('undo'), function () { S.records = before; save(); renderAll(); });
  return n;
}

/* ---------------- counters ---------------- */
var CK = { scene: 'obraz', setup: 'postaveni', take: 'jeti' };
function bump(k, d) {
  if (k === 'scene') { S.obraz = Math.max(0, (S.obraz || 0) + d); S.postaveni = 1; S.jeti = 1; }
  else if (k === 'setup') { S.postaveni = Math.max(1, (S.postaveni || 1) + d); S.jeti = 1; }
  else S.jeti = Math.max(1, (S.jeti || 1) + d);
  renderCounters(); save();
}

/* ---------------- time mode / fps / sync ---------------- */
function setFps(v) {
  var nf = v === '50i' ? 25 : Number(v), old = S.fps;
  if (nf !== old) {
    var k = rate(nf) / rate(old);
    S.offset = Math.round(S.offset * k);                    // keep the synced time when switching fps
    if (UI.zeroRun) { UI.zeroBase = Math.round(nowFrames() * k); UI.zeroStart = performance.now(); }
    S.totalFrames = Math.round(S.totalFrames * k);
  }
  S.fps = nf; S.interlaced50i = v === '50i';
  save(); renderTop();
}
function setTimeMode(m) {
  if (S.timeMode === 'zero' && UI.zeroRun) zeroToggle();
  S.timeMode = m; save(); renderTop();
}
function applyOffset(o, quiet) {
  S.offset = o; S.timeMode = 'sync';
  try { localStorage.setItem(SYNC_AT, String(Date.now())); } catch (e) {}
  save(); renderTop(); if (!quiet) toast(t('synced'));
}
function zeroToggle() {
  if (UI.zeroRun) { S.totalFrames = nowFrames(); UI.zeroRun = false; save(); }
  else { UI.zeroBase = S.totalFrames; UI.zeroStart = performance.now(); UI.zeroRun = true; }
  renderTop();
}
function zeroReset() { UI.zeroRun = false; S.totalFrames = 0; save(); renderTop(); }

function openSync() {
  var s = sheet(head(t('syncTitle'), t('syncHelp')) +
    '<section><input class="fld big-tc" id="syIn" inputmode="numeric" autocomplete="off" placeholder="HH:MM:SS:FF" autofocus></section>' +
    '<div class="acts" style="margin-top:12px"><button class="btn pri" type="button" id="syGo">' + ico('link') + esc(t('syncNow')) + '</button></div>' +
    '<section><span class="lbl">' + esc(t('fine')) + '</span><div class="nudge"><button class="btn" type="button" data-n="-10">−10</button><button class="btn" type="button" data-n="-1">−1</button><button class="btn" type="button" data-n="1">+1</button><button class="btn" type="button" data-n="10">+10</button></div>' +
    '<div class="sub" id="syOff" style="margin-top:10px"></div></section>' +
    '<div class="acts"><button class="btn" type="button" id="syScan">' + ico('scan') + esc(t('scanCam')) + '</button><button class="btn" type="button" id="syReal">' + esc(t('toReal')) + '</button></div>');
  var inp = $('#syIn', s.el);
  function showOff() { $('#syOff', s.el).textContent = t('offsetNow') + (S.offset >= 0 ? '+' : '−') + tc(Math.abs(S.offset), S.fps) + '  (' + S.offset + ' fr)'; }
  showOff();
  inp.oninput = function () { inp.value = fmtTcInput(inp.value); };
  function go() {
    var o = offsetFor(inp.value, new Date(), S.fps);
    if (o == null) { toast(t('badTc')); inp.focus(); return; }
    applyOffset(o); s.close();
  }
  $('#syGo', s.el).onclick = go;
  inp.onkeydown = function (e) { if (e.key === 'Enter') go(); };
  $$('[data-n]', s.el).forEach(function (b) { b.onclick = function () { S.offset += +b.dataset.n; if (S.timeMode !== 'sync') S.timeMode = 'sync'; save(); renderTop(); showOff(); }; });
  $('#syScan', s.el).onclick = function () { s.close(); openScan(); };
  $('#syReal', s.el).onclick = function () { S.offset = 0; S.timeMode = 'real'; try { localStorage.removeItem(SYNC_AT); } catch (e) {} save(); renderTop(); s.close(); };
}
function openScan() { if (window.__clPhotoSync) window.__clPhotoSync(); }

/* ---------------- record detail ---------------- */
function openRecord(id) {
  var r = S.records.find(function (x) { return x.id === id; }); if (!r) return;
  var isSl = r.type === 'klapka';
  var title = isSl ? t('slate') + ' ' + r.label : 'Point';
  var rt = [['none', t('rNone')], ['ok', 'OK'], ['ng', 'NG'], ['dnu', 'DNU']];
  var s = sheet(head(title, r.timecode + (r.realDateISO ? '  ·  ' + new Date(r.realDateISO).toLocaleTimeString(lang === 'cs' ? 'cs-CZ' : 'en-GB') : '')) +
    '<section><span class="lbl">' + esc(t('note')) + '</span><textarea class="fld" id="rdN">' + esc(r.poznamka || '') + '</textarea></section>' +
    (isSl ? '<section><span class="lbl">' + esc(t('cameras')) + '</span><div class="camsel">' + CAMS.map(function (c) { return '<button type="button" data-c="' + c + '"' + (r.kamery.indexOf(c) >= 0 ? ' class="on"' : '') + '>' + c + '</button>'; }).join('') + '</div></section>' : '') +
    '<section><span class="lbl">' + esc(t('rating')) + '</span><div class="ratesel">' + rt.map(function (x) { return '<button type="button" class="' + x[0] + ((r.rating || 'none') === x[0] ? ' on' : '') + '" data-r="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></section>' +
    '<div class="acts"><button class="btn danger" type="button" id="rdDel">' + esc(t('del')) + '</button><button class="btn pri" type="button" data-close>' + esc(t('done')) + '</button></div>');
  $('#rdN', s.el).oninput = function () { r.poznamka = this.value; save(); };
  $$('[data-c]', s.el).forEach(function (b) { b.onclick = function () {
    var c = b.dataset.c, i = r.kamery.indexOf(c);
    if (i >= 0) { if (r.kamery.length > 1) r.kamery.splice(i, 1); } else { r.kamery.push(c); r.kamery.sort(); }
    $$('[data-c]', s.el).forEach(function (x) { x.classList.toggle('on', r.kamery.indexOf(x.dataset.c) >= 0); }); save();
  }; });
  $$('[data-r]', s.el).forEach(function (b) { b.onclick = function () {
    r.rating = b.dataset.r === 'none' ? null : b.dataset.r;
    $$('[data-r]', s.el).forEach(function (x) { x.classList.toggle('on', x === b); }); save(); renderStats();
  }; });
  $('#rdDel', s.el).onclick = function () { s.close(); removeRecords(function (x) { return x.id === id; }); };
  s.onClose = function () { renderLog(); };
}

/* ---------------- exports ---------------- */
function videoMode(long) { return S.interlaced50i ? (long ? '50i (25 fps timecode)' : '50i (25fps)') : S.fps === 50 ? '50p' : S.fps === 25 ? '25p' : S.fps + ' fps'; }
function sorted() { return S.records.slice().sort(byTime); }
function csvQ(x) { x = String(x == null ? '' : x).replace(/\r?\n/g, ' '); return /[;"]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }
function enGB(iso, timeOnly) { var d = new Date(iso); return timeOnly ? d.toLocaleTimeString('en-GB') : d.toLocaleString('en-GB'); }
function counts() { var o = {}; S.records.forEach(function (r) { if (r.type === 'klapka') o[r.obraz] = 1; }); return { k: S.records.filter(function (r) { return r.type === 'klapka'; }).length, p: S.records.filter(function (r) { return r.type === 'point'; }).length, o: Object.keys(o).length }; }
var EX = {
  csv: function () {
    var rows = ['timecode;type;scene;setup;take;cameras;camera;notes;real_time;rating;timeMode;frames;real_iso;label;project;day;video_mode'].concat(sorted().map(function (g) {
      var cams = (g.kamery && g.kamery.length ? g.kamery.join(',') : g.kamera || '');
      return [g.timecode, g.type, g.obraz == null ? '' : g.obraz, g.postaveni == null ? '' : g.postaveni, g.jeti == null ? '' : g.jeti, cams, g.kamera == null ? '' : g.kamera,
        csvQ(g.poznamka), g.realDateISO ? enGB(g.realDateISO) : '', g.rating || '', g.timeMode, g.frames, g.realDateISO || '', g.label || '', csvQ(S.pj.name), csvQ(g.den), videoMode()].join(';');
    }));
    return ['clappy_' + stamp() + '.csv', '﻿' + rows.join('\n'), 'text/csv;charset=utf-8'];
  },
  edl: function () {
    var fold = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7E]/g, ' ').replace(/\|/g, '/').replace(/\s+/g, ' ').trim(); };
    var used = {}, cnt = 0, o = ['TITLE: CLAPPY', 'FCM: ' + (df(S.fps) ? 'DROP FRAME' : 'NON-DROP FRAME'),
      S.interlaced50i ? '* VIDEO STANDARD: 50i (25 fps timecode / 50 fields per second)' : '* VIDEO STANDARD: ' + videoMode(), ''];
    sorted().forEach(function (g) {
      var f = parse(g.timecode, S.fps); if (f == null) return;
      while (used[f]) f++; used[f] = 1; cnt++;
      var a = tc(f, S.fps), b = tc(f + 1, S.fps);
      var nm = fold(g.type === 'point' ? 'POINT: ' + (g.nazev || g.label || g.poznamka || 'POINT') : 'SCENE ' + g.obraz + ' ' + g.label + (g.kamery && g.kamery.length ? ' KAM ' + g.kamery.join('') : '') + (g.poznamka ? ' ' + g.poznamka : ''));
      var col = g.rating === 'ok' ? 'Green' : g.rating === 'ng' ? 'Red' : g.rating === 'dnu' ? 'Yellow' : g.type === 'point' ? 'Purple' : 'Blue';
      o.push(String(cnt).padStart(3, '0') + '  001      V     C        ' + a + ' ' + b + ' ' + a + ' ' + b, ' |C:ResolveColor' + col + ' |M:' + nm + ' |D:1', '');
    });
    return ['clappy_davinci_markers_' + stamp() + '.edl', o.join('\r\n'), 'text/plain;charset=utf-8'];
  },
  dvt: function () {
    var y = ['# DaVinci Resolve Markers - CLAPPY | Jakub Linart', '# Date: ' + new Date().toLocaleString('en-GB') + ' | FPS: ' + S.fps + ' | Video: ' + videoMode(true) + ' | Mode: ' + S.timeMode, '# Format: HH:MM:SS:FF - NOTE - SLATE [real_time]', ''];
    var E = sorted();
    E.forEach(function (g) {
      var D = S.exportIncludeReal && g.realDateISO ? ' @ REAL ' + enGB(g.realDateISO, 1) : '', P = g.kamery && g.kamery.length ? ' CAM: ' + g.kamery.join(',') : '', W = g.rating ? ' [' + g.rating.toUpperCase() + ']' : '';
      y.push(g.type === 'point' ? g.timecode + ' - POINT ' + (g.poznamka || 'POINT') + W + D : g.timecode + ' - SCENE ' + g.obraz + ' | ' + g.label + P + (g.poznamka ? ' | ' + g.poznamka : '') + W + D);
    });
    y.push('', '# --- EDL-like listing (for manual import) ---', '# #  Name                      Start     End       Reel');
    E.forEach(function (g, i) {
      var P = (g.type === 'point' ? (g.poznamka || 'POINT') : (g.label || 'SCENE' + g.obraz)).slice(0, 24);
      y.push(String(i + 1).padStart(3, '0') + '  ' + P.padEnd(24) + ' ' + g.timecode + ' ' + g.timecode + '  ' + (g.type === 'klapka' ? 'SC' + g.obraz + ' ' + (g.kamery || []).join(',') : 'POINT'));
    });
    y.push('', '# DaVinci Resolve -> Timeline -> Import Markers from EDL or copy-paste above');
    return ['clappy_davinci_markers_' + stamp() + '.txt', y.join('\n'), 'text/plain;charset=utf-8'];
  },
  txt: function () {
    var c = counts(), pj = S.pj, y = [];
    y.push('CLAPPY | Jakub Linart - REPORT' + (pj.name ? ' • ' + pj.name : '') + (pj.dir ? ' • DIR ' + pj.dir : '') + (pj.dop ? ' • CAM ' + pj.dop : ''));
    y.push('Export date: ' + new Date().toLocaleString('en-GB'));
    y.push('FPS: ' + S.fps + ' | Video: ' + videoMode(true) + ' | Time mode: ' + S.timeMode + ' | Records: ' + S.records.length + ' (' + c.k + ' slates, ' + c.p + ' points, ' + c.o + ' scenes)');
    y.push('------------------------------------------------------------', '');
    var by = {};
    sorted().filter(function (r) { return r.type === 'klapka'; }).forEach(function (r) { var k = r.obraz == null ? 0 : r.obraz; (by[k] = by[k] || []).push(r); });
    var keys = Object.keys(by).map(Number).sort(function (a, b) { return a - b; });
    if (keys.length) {
      y.push('=== SLATES BY SCENE ===', '');
      keys.forEach(function (k) {
        var W = by[k], ms = W[W.length - 1].timestamp - W[0].timestamp, s = Math.round(ms / 1000), m = Math.floor(s / 60);
        var d = m >= 60 ? Math.floor(m / 60) + 'h ' + pad2(m % 60) + 'm' : m + ':' + pad2(s % 60);
        y.push('SCENE ' + k + (W[0].den ? ' • DAY ' + W[0].den : '') + ': ' + W.length + ' takes • OK ' + W.filter(function (z) { return z.rating === 'ok'; }).length + ' • ' + d);
        W.forEach(function (Y) {
          y.push('  ' + Y.label + (Y.kamery && Y.kamery.length ? ' • CAM: ' + Y.kamery.join(',') : '') + ' @ ' + Y.timecode + (Y.rating ? ' [' + Y.rating.toUpperCase() + ']' : '') + (Y.poznamka ? ' | ' + Y.poznamka : '') + (S.exportIncludeReal && Y.realDateISO ? ' | REAL ' + enGB(Y.realDateISO, 1) : ''));
        });
        y.push('');
      });
    } else y.push('(no slates)', '');
    var pts = sorted().filter(function (r) { return r.type === 'point'; });
    y.push('=== POINTS (' + pts.length + ') ===', '');
    pts.forEach(function (D) { y.push(D.timecode + ' - ' + (D.poznamka || 'POINT') + (D.rating ? ' [' + D.rating.toUpperCase() + ']' : '') + (S.exportIncludeReal && D.realDateISO ? ' | REAL ' + enGB(D.realDateISO) : '')); });
    y.push('', '--- konec reportu ---', '© 2026 Jakub Linart');
    return ['clappy_report_' + stamp() + '.txt', y.join('\n'), 'text/plain;charset=utf-8'];
  },
  json: function () { return ['clappy_zaloha_' + stamp() + '.json', backupJson(), 'application/json;charset=utf-8']; }
};
function download(name, content, mime) {
  if (window.__clTestDl) return window.__clTestDl(name, content, mime);
  if (window.AndroidBridge) {     // Android app: saved natively to Downloads/CLAPPY
    var p = ''; try { p = window.AndroidBridge.saveFile(name, mime, content); } catch (e) {}
    if (p) { toast(t('exported') + p); return; }
    var s2 = sheet(head(t('copyT'), t('copyS')) + '<section><textarea class="fld" style="height:260px;font:12px JBM,monospace" readonly>' + esc(content) + '</textarea></section>');
    $('textarea', s2.el).select(); return;
  }
  try {
    var url = URL.createObjectURL(new Blob([content], { type: mime })), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
    toast(t('exported') + name);
  } catch (e) {
    var s = sheet(head(t('copyT'), t('copyS')) + '<section><textarea class="fld" style="height:260px;font:12px JBM,monospace" readonly>' + esc(content) + '</textarea></section>');
    $('textarea', s.el).select();
  }
}
function openExport() {
  var s = sheet(head(t('exTitle'), t('exSub') + ' · ' + S.records.length) + '<section class="list">' +
    [['csv', '.csv'], ['edl', '.edl'], ['dvt', '.txt'], ['txt', '.txt'], ['json', '.json']].map(function (x) {
      return '<button class="opt" type="button" data-x="' + x[0] + '"><div><b>' + esc(t(x[0])[0]) + '</b><span>' + esc(t(x[0])[1]) + '</span></div><span class="ext">' + x[1] + '</span></button>';
    }).join('') + '</section>');
  $$('[data-x]', s.el).forEach(function (b) { b.onclick = function () {
    if (!S.records.length && b.dataset.x !== 'json') { toast(t('nothing')); return; }
    var r = EX[b.dataset.x](); download(r[0], r[1], r[2]); s.close();
  }; });
}
function importFile(file) {
  var rd = new FileReader();
  rd.onload = function () {
    try {
      var d = JSON.parse(String(rd.result));
      if (!d || !Array.isArray(d.records)) throw 0;
      confirmBox(t('loadTitle'), t('loadText') + d.records.length, t('loadYes'), function () {
        var before = S.records.slice();
        S.records = d.records.map(normRecord).sort(byTime);
        if ([24, 25, 30, 50, 60].indexOf(d.fps) >= 0) S.fps = d.fps;
        if (typeof d.interlaced50i === 'boolean') S.interlaced50i = d.interlaced50i;
        if (typeof d.offset === 'number') S.offset = d.offset;
        if (d.pj && typeof d.pj === 'object') setPj(d.pj);
        if (Array.isArray(d.customTags)) S.customTags = d.customTags.map(String);
        save(); saveNow(); renderAll();
        toast(t('loaded'), t('undo'), function () { S.records = before; save(); renderAll(); });
      });
    } catch (e) { toast(t('badFile')); }
  };
  rd.readAsText(file);
}

/* ---------------- settings ---------------- */
function openSettings(focusProject) {
  var pj = S.pj, f = function (k, lbl) { return '<label><span class="lbl">' + esc(t(lbl)) + '</span><input class="fld" data-p="' + k + '" value="' + esc(pj[k]) + '"' + (focusProject && k === 'name' ? ' autofocus' : '') + '></label>'; };
  var sw = function (k, lbl) { return '<div class="sw"><span>' + esc(t(lbl)) + '</span><button type="button" class="tg' + (S[k] ? ' on' : '') + '" data-s="' + k + '" role="switch" aria-checked="' + S[k] + '"></button></div>'; };
  var s = sheet(head(t('setTitle')) +
    '<section><span class="lbl">' + esc(t('project')) + '</span><div class="grid2">' + f('name', 'pName') + f('day', 'pDay') + f('dir', 'pDir') + f('dop', 'pDop') + f('date', 'pDate') + '</div></section>' +
    '<section><span class="lbl">' + esc(t('lang')) + '</span><div class="seg" id="seLang" style="width:max-content"><button type="button" data-l="cs">Čeština</button><button type="button" data-l="en">English</button></div></section>' +
    '<section>' + sw('soundEnabled', 'sound') + sw('exportIncludeReal', 'inclReal') + '</section>' +
    '<section><span class="lbl">' + esc(t('tags')) + '</span><div class="sub" style="margin:0 0 8px">' + esc(t('tagsHelp')) + '</div><div class="row"><input class="fld" id="seTag" maxlength="40"><button class="btn" type="button" id="seTagAdd" style="height:46px;flex:none">' + esc(t('add')) + '</button></div><div class="ctags" id="seTags"></div></section>' +
    '<section><span class="lbl">' + esc(t('data')) + '</span><div class="list">' +
      '<button class="btn" type="button" id="seLoad">' + esc(t('load')) + '</button>' +
      '<div class="row"><button class="btn danger" type="button" id="seDelP">' + esc(t('delPts')) + '</button><button class="btn danger" type="button" id="seDelS">' + esc(t('delSl')) + '</button></div>' +
      '<button class="btn danger" type="button" id="seReset">' + esc(t('resetAll')) + '</button></div></section>' +
    '<div class="sub" style="margin-top:22px;text-align:center">CLAPPY · ' + esc(t('about')) + VERSION + ' · © 2026 Jakub Linart</div>');
  $$('[data-p]', s.el).forEach(function (i) { i.oninput = function () { S.pj[i.dataset.p] = i.value; save(); renderProj(); }; });
  $$('[data-l]', s.el).forEach(function (b) { b.classList.toggle('on', b.dataset.l === lang); b.onclick = function () { setLang(b.dataset.l); s.close(); openSettings(); }; });
  $$('[data-s]', s.el).forEach(function (b) { b.onclick = function () { S[b.dataset.s] = !S[b.dataset.s]; b.classList.toggle('on', S[b.dataset.s]); b.setAttribute('aria-checked', S[b.dataset.s]); save(); }; });
  function tags() {
    $('#seTags', s.el).innerHTML = S.customTags.map(function (x, i) { return '<span class="tag">' + esc(x) + '<button type="button" data-ti="' + i + '" aria-label="remove">' + ico('x') + '</button></span>'; }).join('');
    $$('[data-ti]', s.el).forEach(function (b) { b.onclick = function () { S.customTags.splice(+b.dataset.ti, 1); save(); tags(); renderTags(); }; });
  }
  tags();
  function addTag() { var v = $('#seTag', s.el).value.trim(); if (!v) return; if (S.customTags.indexOf(v) < 0) S.customTags.push(v); $('#seTag', s.el).value = ''; save(); tags(); renderTags(); }
  $('#seTagAdd', s.el).onclick = addTag; $('#seTag', s.el).onkeydown = function (e) { if (e.key === 'Enter') addTag(); };
  $('#seLoad', s.el).onclick = function () { s.close(); $('#fImport').click(); };
  var delType = function (type) { var n = S.records.filter(function (r) { return r.type === type; }).length; if (!n) { toast(t('nothing')); return; }
    confirmBox(t(type === 'point' ? 'delPts' : 'delSl'), t('confirmDel') + n, t('yesDel'), function () { removeRecords(function (r) { return r.type === type; }); }); };
  $('#seDelP', s.el).onclick = function () { delType('point'); };
  $('#seDelS', s.el).onclick = function () { delType('klapka'); };
  $('#seReset', s.el).onclick = function () {
    confirmBox(t('resetAll'), t('resetText'), t('yesDel'), function () {
      confirmBox(t('resetAll'), t('confirmDel') + S.records.length, t('yesDel'), function () {
        var keepLang = lang;
        S = { records: [], obraz: 1, postaveni: 1, jeti: 1, fps: 25, interlaced50i: false, totalFrames: 0, timeMode: 'real', logMode: 'klapka', soundEnabled: true, exportIncludeReal: true, customTags: [], offset: 0, pj: { name: '', day: '', dop: '', dir: '', date: '' } };
        UI.zeroRun = false; try { localStorage.removeItem(SYNC_AT); } catch (e) {}
        lang = keepLang; save(); saveNow(); s.close(); renderAll();
      });
    });
  };
}
function setLang(l) { lang = l; try { localStorage.setItem(LANG_KEY, l); } catch (e) {} document.documentElement.lang = l; window.__clLoggerLanguage = l; renderAll(); }

/* ---------------- fullscreen slate ---------------- */
var slateEl = null;
function openBigSlate() {
  slateEl = document.createElement('div'); slateEl.className = 'slate'; slateEl.title = t('tapClose');
  slateEl.innerHTML = '<div class="stc" data-tcf></div><div class="sg"><div class="sc"><span>' + esc(t('scene').toUpperCase()) + '</span><b data-k="obraz"></b></div><div class="sc"><span>' + esc(t('setup').toUpperCase()) + '</span><b data-k="postaveni"></b></div><div class="sc ac"><span>' + esc(t('take').toUpperCase()) + '</span><b data-k="jeti"></b></div></div>' +
    '<div class="sf"><span><b>' + esc(S.pj.name || 'CLAPPY') + '</b>' + (S.pj.dir ? ' · ' + esc(t('dirShort') + S.pj.dir) : '') + (S.pj.dop ? ' · DoP ' + esc(S.pj.dop) : '') + '</span><span>' + (S.pj.day ? esc(t('dayShort') + S.pj.day) + ' · ' : '') + esc(new Date().toLocaleDateString(lang === 'cs' ? 'cs-CZ' : 'en-GB')) + ' · ' + esc(videoMode()) + '</span></div>';
  slateEl.onclick = closeBigSlate;
  document.body.appendChild(slateEl); renderCounters();
  if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {});
}
function closeBigSlate() { if (!slateEl) return; slateEl.remove(); slateEl = null; if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {}); }

/* ---------------- rendering ---------------- */
function applyTexts() {
  $$('[data-t]').forEach(function (e) { e.textContent = t(e.dataset.t); });
  $$('[data-tp]').forEach(function (e) { e.placeholder = t(e.dataset.tp); });
  $$('[data-ta]').forEach(function (e) { e.title = t(e.dataset.ta); e.setAttribute('aria-label', t(e.dataset.ta)); });
  $('#today').textContent = new Date().toLocaleDateString(lang === 'cs' ? 'cs-CZ' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric' });
}
function renderProj() {
  var p = S.pj, parts = [];
  if (p.day) parts.push(esc(t('dayShort') + p.day)); if (p.dir) parts.push(esc(t('dirShort') + p.dir));
  $('#proj').innerHTML = p.name || parts.length ? '<b>' + esc(p.name || '—') + '</b>' + parts.map(function (x) { return '<i></i>' + x; }).join('') : esc(t('noProj'));
}
function renderMode() {
  var pt = S.logMode === 'point';
  document.body.classList.toggle('point', pt);
  $$('.m-sl').forEach(function (b) { b.classList.toggle('on', !pt); });
  $$('.m-pt').forEach(function (b) { b.classList.toggle('on', pt); });
}
function renderTop() {
  $$('#segTime button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === S.timeMode); });
  var fv = S.interlaced50i ? '50i' : String(S.fps);
  $$('#segFps button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === fv); });
  var z = S.timeMode === 'zero';
  $('#tcfSync').hidden = S.timeMode !== 'sync'; $('#tcfZero').hidden = !z; // Enter TC / Scan only make sense in Sync
  $('#tcLbl').textContent = t(z ? 'lblZero' : S.timeMode === 'sync' ? 'lblSync' : 'lblReal');
  var live = $('#live'); live.classList.toggle('off', z && !UI.zeroRun); live.textContent = z && !UI.zeroRun ? 'STOP' : 'LIVE';
  if (z) {
    $('#zeroChip').textContent = t(UI.zeroRun ? 'zeroRun' : 'zeroStop');
    $('#bZeroRun').innerHTML = ico(UI.zeroRun ? 'pause' : 'play') + esc(t(UI.zeroRun ? 'pause' : 'start'));
  }
  renderSyncChip();
}
function renderSyncChip() {
  var c = $('#syncChip');
  if (S.timeMode !== 'sync') { c.className = 'chip'; c.textContent = t('realChip'); return; }
  var a = syncAt(), ms = Date.now() - a;
  c.className = 'chip ' + (!a || ms > 4 * 3600e3 ? 'bad' : ms > 2 * 3600e3 ? 'warn' : 'ok');
  c.innerHTML = '<span class="dot"></span>' + esc(!a ? t('notSynced') : (lang === 'cs' ? t('syncAgo') + ago(ms) : t('syncAgo') + ago(ms) + ' ago') + (ms > 4 * 3600e3 ? t('resync') : ''));
  c.title = t('offsetNow') + S.offset + ' fr';
}
function renderCounters() {
  var map = { nScene: 'obraz', nSetup: 'postaveni', nTake: 'jeti' };
  Object.keys(map).forEach(function (id) { var el = $('#' + id); if (document.activeElement !== el) el.value = S[map[id]]; });
  $('#slateLbl').textContent = S.obraz + '/' + S.postaveni + '/' + S.jeti;
  if (slateEl) $$('[data-k]', slateEl).forEach(function (b) { b.textContent = S[b.dataset.k]; });
}
function renderPointLbl() { $('#pointLbl').textContent = '#' + (S.records.filter(function (r) { return r.type === 'point'; }).length + 1); }
function renderTags() {
  var qn = t('qNotes').concat(S.customTags);
  $('#qNotes').innerHTML = qn.map(function (x) { return '<button class="tag" type="button">' + esc(x) + '</button>'; }).join('') + '<button class="tag" type="button" data-new>' + esc(t('custom')) + '</button>';
  $('#qPoints').innerHTML = t('qPoints').concat(S.customTags).map(function (x) { return '<button class="qp" type="button" title="' + esc(x) + '">' + esc(x) + '</button>'; }).join('');
}
function renderStats() {
  var k = 0, p = 0, g = 0, a = Infinity, b = 0, lastDay = S.records.length ? new Date(S.records[S.records.length - 1].timestamp).toDateString() : '';
  S.records.forEach(function (r) {
    if (r.type === 'klapka') { k++; if (r.rating === 'ok') g++; } else p++;
    if (new Date(r.timestamp).toDateString() === lastDay) { a = Math.min(a, r.timestamp); b = Math.max(b, r.timestamp); }
  });
  $('#stS').textContent = k; $('#stP').textContent = p; $('#stG').textContent = g; $('#stT').textContent = S.records.length ? dur(b - a) : '0:00 h';
  renderPointLbl();
}
var MAXROWS = 400;
function rowHtml(r) {
  var sl = r.type === 'klapka', note = r.poznamka || '';
  var rate = '<span class="rate"><button type="button" data-rate="ok" class="' + (r.rating === 'ok' ? 'ok' : '') + '" aria-label="OK">' + ico('check') + '</button><button type="button" data-rate="ng" class="' + (r.rating === 'ng' ? 'ng' : '') + '" aria-label="NG">' + ico('x') + '</button></span>';
  return '<div class="r ' + (sl ? 'sl' : 'pt') + (r.id === UI.newId ? ' new' : '') + '" data-id="' + esc(r.id) + '"><span class="st"></span><span class="tcx mono">' + esc(r.timecode) + '</span>' +
    (sl ? '<span class="nm">' + esc(r.label) + (note ? '<span class="pn">' + esc(note) + '</span>' : '') + '</span><span class="mid"><span class="cams">' + (r.kamery || []).map(function (c) { return '<span class="cam">' + esc(c) + '</span>'; }).join('') + '</span>'
        : '<span class="nm">' + ico('pin') + '<span class="pl">Point</span><span class="pn">' + esc(note || 'Point') + '</span></span><span class="mid">') +
    (r.rating === 'dnu' ? '<span class="dnu">DNU</span>' : '') +
    '<span class="note' + (note ? '' : ' e') + '">' + esc(note || '—') + '</span></span>' + rate + '</div>';
}
function renderLog() {
  var q = UI.q.toLowerCase(), f = UI.filter;
  var list = S.records.filter(function (r) {
    if (f === 'klapka' || f === 'point') { if (r.type !== f) return false; }
    else if (f === 'ok' && r.rating !== 'ok') return false;
    return !q || [r.label, r.poznamka, r.timecode].join(' ').toLowerCase().indexOf(q) >= 0;
  }).reverse();
  var tbl = $('#tbl');
  if (!list.length) { tbl.innerHTML = '<div class="empty"><b>' + esc(t(S.records.length ? 'emptyF' : 'emptyT')) + '</b>' + (S.records.length ? '' : esc(t('emptyS'))) + '</div>'; return; }
  var stats = {};
  S.records.forEach(function (r) { if (r.type !== 'klapka') return; var s = stats[r.obraz] = stats[r.obraz] || { n: 0, ok: 0, a: r.timestamp, b: r.timestamp }; s.n++; if (r.rating === 'ok') s.ok++; s.a = Math.min(s.a, r.timestamp); s.b = Math.max(s.b, r.timestamp); });
  var html = [], cur;
  list.slice(0, MAXROWS).forEach(function (r) {
    if (r.type === 'klapka' && r.obraz !== cur) {
      cur = r.obraz; var s = stats[cur];
      html.push('<div class="grp"><b>' + esc(t('scene') + ' ' + cur) + '</b><span class="m">' + s.n + ' ' + esc(t('take').toLowerCase()) + ' · ' + s.ok + ' OK · ' + dur(s.b - s.a) + '</span><span class="ln"></span></div>');
    }
    html.push(rowHtml(r));
  });
  if (list.length > MAXROWS) html.push('<div class="empty">' + esc(t('more')) + MAXROWS + ' / ' + list.length + '</div>');
  tbl.innerHTML = html.join('');
}
function renderAll() { applyTexts(); renderMode(); renderTop(); renderCounters(); renderTags(); renderProj(); renderStats(); renderLog(); }

/* display loop: timecode on screen */
var lastTc = '';
function tick() {
  var s = tc(nowFrames(), S.fps);
  if (s !== lastTc) {
    lastTc = s;
    $('#tH').textContent = s.slice(0, 2); $('#tM').textContent = s.slice(3, 5); $('#tS').textContent = s.slice(6, 8); $('#tSep').textContent = s[8]; $('#tF').textContent = s.slice(9, 11);
    if (slateEl) { var e = $('[data-tcf]', slateEl); e.innerHTML = esc(s.slice(0, 9)) + '<span class="f">' + s.slice(9, 11) + '</span>'; }
  }
  requestAnimationFrame(tick);
}

/* ---------------- events ---------------- */
function bind() {
  $$('.m-sl').forEach(function (b) { b.onclick = function () { S.logMode = 'klapka'; save(); renderMode(); }; });
  $$('.m-pt').forEach(function (b) { b.onclick = function () { S.logMode = 'point'; save(); renderMode(); }; });
  $('#segTime').onclick = function (e) { var b = e.target.closest('button'); if (b) setTimeMode(b.dataset.v); };
  $('#segFps').onclick = function (e) { var b = e.target.closest('button'); if (b) setFps(b.dataset.v); };
  $('#segFilter').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; UI.filter = b.dataset.v; $$('#segFilter button').forEach(function (x) { x.classList.toggle('on', x === b); }); renderLog(); };
  $('#q').oninput = function () { UI.q = this.value; renderLog(); };
  $('#bEnter').onclick = openSync;
  $('#bScan').onclick = openScan;
  $('#bZeroRun').onclick = zeroToggle;
  $('#bZeroReset').onclick = zeroReset;
  $('#bExport').onclick = openExport;
  $('#bSettings').onclick = function () { openSettings(); };
  $('#proj').onclick = function () { openSettings(true); };
  $('#bSlate').onclick = logSlate;
  $('#bPoint').onclick = function () { logPoint(); };
  $('#bNextSetup').onclick = function () { S.postaveni = (S.postaveni || 1) + 1; S.jeti = 1; renderCounters(); save(); };
  $('#bNewScene').onclick = function () { S.obraz = (S.obraz || 0) + 1; S.postaveni = 1; S.jeti = 1; renderCounters(); save(); };
  $('#bFull').onclick = openBigSlate; $('#tcv').onclick = openBigSlate;
  $$('.key').forEach(function (b) { b.onclick = function () { bump(b.dataset.k, +b.dataset.d); }; });
  [['nScene', 'obraz', 0], ['nSetup', 'postaveni', 1], ['nTake', 'jeti', 1]].forEach(function (x) {
    var el = $('#' + x[0]);
    el.oninput = function () { var v = parseInt(el.value.replace(/\D/g, ''), 10); if (!isNaN(v)) { S[x[1]] = Math.max(x[2], Math.min(9999, v)); $('#slateLbl').textContent = S.obraz + '/' + S.postaveni + '/' + S.jeti; save(); } };
    el.onblur = renderCounters;
    el.onkeydown = function (e) { if (e.key === 'Enter') el.blur(); };
  });
  $('#qNotes').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-new')) { openSettings(); setTimeout(function () { var i = $('#seTag'); if (i) i.focus(); }, 60); return; }
    addNoteToLast(b.textContent);
  };
  $('#qPoints').onclick = function (e) { var b = e.target.closest('button'); if (b) logPoint(b.textContent); };
  $('#pNote').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); logPoint(); } };
  $('#tbl').onclick = function (e) {
    var row = e.target.closest('.r'); if (!row) return;
    var rb = e.target.closest('[data-rate]'), r = S.records.find(function (x) { return x.id === row.dataset.id; });
    if (!r) return;
    if (rb) { r.rating = r.rating === rb.dataset.rate ? null : rb.dataset.rate; save(); renderLog(); renderStats(); return; }
    openRecord(r.id);
  };
  $('#fImport').onchange = function () { var f = this.files && this.files[0]; if (f) importFile(f); this.value = ''; };

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (sheets.length) { sheets[sheets.length - 1].close(); return; } if (slateEl) { closeBigSlate(); return; } }
    if (sheets.length) return;
    if (e.key === 'F1') { e.preventDefault(); S.logMode = 'klapka'; save(); renderMode(); return; }
    if (e.key === 'F2') { e.preventDefault(); S.logMode = 'point'; save(); renderMode(); return; }
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key === ' ' && S.logMode === 'klapka') { e.preventDefault(); logSlate(); }
    else if (e.key === 'Enter' && S.logMode === 'point' && (tag !== 'button' || slateEl)) { e.preventDefault(); logPoint(); }
  });
  setInterval(function () { if (!document.hidden) renderSyncChip(); }, 30000);
  window.addEventListener('beforeunload', saveNow);
  document.addEventListener('visibilitychange', function () { if (document.hidden) saveNow(); });

  // PC: autosave backup to Documents (Electron preload provides clNative)
  if (window.clNative && window.clNative.autosave) {
    var last = '';
    var as = function () { var j = backupJson(); if (j !== last) { last = j; window.clNative.autosave(j); } };
    setInterval(as, 15000); window.addEventListener('beforeunload', as);
    document.addEventListener('visibilitychange', function () { if (document.hidden) as(); });
  }
}

/* ---------------- hooks for the SCAN overlay ---------------- */
window.__clTC = { tc: tc, parse: parse, real: real, rate: rate, df: df };
Object.defineProperty(window, '__clFps', { get: function () { return S.fps; } });
Object.defineProperty(window, '__clOff', { get: function () { return S.offset; } });
window.__clSyncAtOk = function () { return !!syncAt() && S.timeMode === 'sync'; };
window.__clApplyOff = function (o) { applyOffset(o); };
window.__clSaveNow = saveNow;
// Android back button: close the top layer; false = nothing open, leave the app
window.__clBack = function () {
  var scan = document.getElementById('clps');
  if (scan) { var x = scan.querySelector('.x'); if (x) x.click(); else scan.remove(); return true; }
  if (sheets.length) { sheets[sheets.length - 1].close(); return true; }
  if (slateEl) { closeBigSlate(); return true; }
  return false;
};
// test hook (used by the automated tests only)
window.__cl = { S: function () { return S; }, EX: EX, logSlate: logSlate, logPoint: logPoint, setFps: setFps, setTimeMode: setTimeMode, applyOffset: applyOffset, offsetFor: offsetFor, nowTc: nowTc, tc: tc, parse: parse, importFile: importFile, setLang: setLang, zeroToggle: zeroToggle };

load();
document.documentElement.lang = lang; window.__clLoggerLanguage = lang;
bind(); renderAll();
$$('#segFilter button')[0].classList.add('on');
requestAnimationFrame(tick);

/* splash: goes away by itself, any tap or key skips it */
(function () {
  var el = $('#splash');
  function out() { el.classList.add('out'); setTimeout(function () { el.remove(); }, 350); }
  setTimeout(out, 1300); el.onpointerdown = out; document.addEventListener('keydown', out, { once: true });
})();
})();
