// App test: electron test/app.test.js  (uses a throw-away profile, never the real data)
const { app, BrowserWindow } = require('electron'); const fs = require('fs'), os = require('os'), path = require('path');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'clappy-test-')));
app.disableHardwareAcceleration();
const APP = path.join(__dirname, '..', 'app', 'clappy.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1440, height: 900, useContentSize: true });
  const errs = [];
  win.webContents.on('console-message', (e) => { if ((e.level === 'error' || e.level === 'warning') && !e.message.includes('Electron Security Warning')) errs.push(e.message); });
  const js = (s) => win.webContents.executeJavaScript(s);

  // 1) v1 data compatibility: seed old-format data, then load the app
  await win.loadFile(APP);
  await js(`localStorage.clear();localStorage.setItem('clapperboard_logger_pc_v1', JSON.stringify({records:[
    {id:1700000000000,type:'klapka',timeMode:'real',timecode:'09:00:00:00',frames:810000,timestamp:1700000000000,obraz:1,postaveni:1,jeti:1,kamera:'a',label:'x',poznamka:'old; "quoted"',realDateISO:'2026-12-07T08:00:00.000Z'},
    {id:'p1',type:'point',timeMode:'real',timecode:'09:01:00:00',frames:811500,timestamp:1700000060000,poznamka:'START',realDateISO:'2026-12-07T08:01:00.000Z'}],
    obraz:4,postaveni:2,jeti:5,fps:25,timeMode:'real',logMode:'klapka',soundEnabled:false,exportIncludeReal:true,customTags:['Drone'],offset:0,pj:{name:'Test film',day:'3',dir:'Novák',dop:'Svoboda',date:''}}))`);
  await win.loadFile(APP); await sleep(800);
  let S = await js('__cl.S()');
  ok(S.records.length === 2 && S.records[0].kamery.join() === 'A' && S.records[0].label === '1/1/1', 'v1 records load + normalise (camera a -> A, label rebuilt)');
  ok(S.obraz === 4 && S.postaveni === 2 && S.jeti === 5 && S.pj.name === 'Test film' && S.customTags[0] === 'Drone', 'v1 counters/project/tags load');
  ok(await js(`document.querySelectorAll('#tbl .r').length`) === 2, 'log shows 2 rows');
  ok(await js(`document.getElementById('proj').textContent.includes('Test film')`), 'project in top bar');

  // 2) logging via keyboard + buttons
  await js(`document.activeElement&&document.activeElement.blur()`);
  win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Space' }); win.webContents.sendInputEvent({ type: 'char', keyCode: ' ' }); win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Space' });
  await sleep(200);
  S = await js('__cl.S()');
  ok(S.records.length === 3 && S.records[2].label === '4/2/5' && S.jeti === 6, 'SPACE logs slate 4/2/5 and take -> 6');
  await js(`document.getElementById('bSlate').click()`);
  await js(`document.getElementById('bNewScene').click();document.getElementById('bSlate').click()`);
  S = await js('__cl.S()');
  ok(S.records[S.records.length - 1].label === '5/1/1' && S.jeti === 2, 'New scene -> 5/1/1');
  await js(`document.querySelector('.m-pt').click()`);
  ok(await js(`document.body.classList.contains('point')`), 'point mode on');
  await js(`document.getElementById('pNote').value='Letadlo';document.getElementById('bPoint').click();document.querySelector('#qPoints .qp').click()`);
  S = await js('__cl.S()');
  const pts = S.records.filter(r => r.type === 'point');
  ok(pts.length === 3 && pts[1].poznamka === 'Letadlo' && pts[2].poznamka === 'Začátek', 'points: typed note + quick tag');
  await js(`document.getElementById('bPoint').click()`);
  S = await js('__cl.S()');
  ok(/^\d\d:\d\d:\d\d$/.test(S.records[S.records.length - 1].poznamka), 'empty point note -> HH:MM:SS');

  await js(`document.querySelector('.m-sl').click()`);
  await js(`document.querySelector('#qNotes .tag').click()`);
  S = await js('__cl.S()');
  ok(S.records.filter(r => r.type === 'klapka').pop().poznamka === 'Hluk', 'quick note goes to last slate');
  // rating inline
  await js(`document.querySelector('#tbl .r.sl [data-rate=ok]').click()`);
  S = await js('__cl.S()');
  ok(S.records.filter(r => r.type === 'klapka').pop().rating === 'ok', 'inline OK rating');

  // 3) record detail sheet: cameras + note + delete + undo
  await js(`document.querySelector('#tbl .r.sl .tcx').click()`);
  await sleep(200);

  await js(`document.querySelector('.sheet [data-c=C]').click();var n=document.querySelector('#rdN');n.value='Detail; "test"';n.dispatchEvent(new Event('input'));document.querySelector('.sheet [data-r=dnu]').click()`);
  S = await js('__cl.S()');
  let last = S.records.filter(r => r.type === 'klapka').pop();
  ok(last.kamery.join() === 'A,B,C' && last.poznamka === 'Detail; "test"' && last.rating === 'dnu', 'detail edits cameras/note/rating');
  const n0 = S.records.length;
  await js(`document.getElementById('rdDel').click()`);
  ok((await js('__cl.S()')).records.length === n0 - 1, 'delete record');
  await js(`document.querySelector('.toast .btn').click()`);
  ok((await js('__cl.S()')).records.length === n0, 'undo delete');

  // 4) timecode math
  const tm = await js(`(()=>{const t=__cl.tc,p=__cl.parse,o={};
    o.wrap25=t(25*86400,25)+'|'+t(-1,25); o.df=t(1800,30)+'|'+t(17982,30); o.wrap30=t(17982*144,30)+'|'+t(17982*144-1,30);
    let bad=0;for(const f of [24,25,30,50,60])for(let i=0;i<20000;i++){const n=Math.floor(Math.random()*(f===30?17982*144:f===60?35964*144:f*86400));if(p(t(n,f),f)!==n)bad++}o.bad=bad;return o})()`);
  ok(tm.wrap25 === '00:00:00:00|23:59:59:24', 'midnight wrap 25 fps: ' + tm.wrap25);
  ok(tm.df === '00:01:00;02|00:10:00;00', 'drop-frame minute skip: ' + tm.df);
  ok(tm.wrap30 === '00:00:00;00|23:59:59;29', 'midnight wrap 29.97 DF: ' + tm.wrap30);
  ok(tm.bad === 0, 'tc/parse round trip 100k values, errors: ' + tm.bad);

  // 5) sync + fps switch keeps the time
  await js(`__cl.applyOffset(__cl.offsetFor('10:00:00:00', new Date(), 25), true)`);
  const secs = (s) => { const q = s.replace(/[;]/g, ':').split(':').map(Number); return q[0] * 3600 + q[1] * 60 + q[2]; };
  let prev = await js(`__cl.nowTc().timecode`);
  ok(Math.abs(secs(prev) - 36000) <= 1, 'sync to 10:00:00:00 -> ' + prev);
  for (const f of ['24', '30', '60', '50i', '50', '25']) {
    await js(`document.querySelector('#segFps [data-v="${f}"]').click()`);
    const now = await js(`__cl.nowTc().timecode`);
    ok(Math.abs(secs(now) - secs(prev)) <= 1, 'fps ' + f + ' keeps time: ' + prev + ' -> ' + now);
    prev = now;
  }
  S = await js('__cl.S()');
  ok(S.fps === 25 && !S.interlaced50i, 'back at 25p');
  await js(`document.querySelector('#segFps [data-v="50i"]').click()`);
  S = await js('__cl.S()');
  ok(S.fps === 25 && S.interlaced50i === true, '50i = 25 fps TC + interlaced flag');
  await js(`document.querySelector('#segFps [data-v="25"]').click()`);
  ok((await js(`document.getElementById('syncChip').className`)).includes('ok'), 'sync chip green after sync');
  ok(await js(`(()=>{const v=m=>{document.querySelector('#segTime [data-v='+m+']').click();return [document.getElementById('tcfSync').hidden,document.getElementById('tcfZero').hidden].join()};return [v('real'),v('zero'),v('sync')].join('|')})()`) === 'true,true|true,false|false,true', 'Enter TC + Scan only in Sync, stopwatch only in Zero');
  ok(await js(`!document.getElementById('splash')`), 'splash is gone');
  ok(await js(`document.title`) === 'CLAPPY | Jakub Linart', 'app name');

  // manual sync dialog
  await js(`document.getElementById('bEnter').click()`); await sleep(150);
  await js(`var i=document.getElementById('syIn');i.value='235959';i.dispatchEvent(new Event('input'))`);
  ok(await js(`document.getElementById('syIn').value`) === '23:59:59', 'TC input auto-formats');
  await js(`var i=document.getElementById('syIn');i.value='23595900';i.dispatchEvent(new Event('input'))`);

  await js(`document.getElementById('syGo').click()`); await sleep(1200);
  const mid = await js(`__cl.nowTc().timecode`);
  ok(mid.startsWith('00:00:00') || mid.startsWith('23:59:59'), 'manual sync 23:59:59:00, after ~1 s: ' + mid + ' (wraps over midnight)');
  S = await js('__cl.S()');
  ok(Math.abs(S.offset) < 25 * 43200, 'offset takes shortest path round midnight: ' + S.offset);

  // zero mode
  await js(`document.querySelector('#segTime [data-v=zero]').click();document.getElementById('bZeroReset').click();document.getElementById('bZeroRun').click()`);
  await sleep(1100);
  await js(`document.getElementById('bZeroRun').click()`);
  const z = await js(`__cl.nowTc().timecode`);
  ok(/^00:00:0[01]:/.test(z) && z !== '00:00:00:00', 'stopwatch runs ~1 s: ' + z);
  await js(`document.querySelector('#segTime [data-v=sync]').click()`);

  // 6) exports
  await js(`window.__dl={};window.__clTestDl=(n,c,m)=>{window.__dl[n.replace(/_\\d{4}-.*\\./,'.')]={n,c,m}};0`);
  for (const x of ['csv', 'edl', 'dvt', 'txt', 'json']) await js(`document.getElementById('bExport').click();document.querySelector('.sheet [data-x=${x}]').click()`);
  const dl = await js('window.__dl');
  const keys = Object.keys(dl).sort().join();
  ok(keys === 'clappy.csv,clappy_davinci_markers.edl,clappy_davinci_markers.txt,clappy_report.txt,clappy_zaloha.json', 'all 5 exports produced: ' + keys);
  S = await js('__cl.S()');
  const csv = dl['clappy.csv'].c, lines = csv.replace(/^\uFEFF/, '').split('\n');
  ok(csv.charCodeAt(0) === 0xFEFF && lines[0].startsWith('timecode;type;scene;setup;take;cameras'), 'CSV BOM + v1 header');
  ok(lines.length === S.records.length + 1, 'CSV rows = records (' + (lines.length - 1) + ')');
  ok(csv.includes('"old; ""quoted"""') && lines.every(l => l.split(';').length >= 17), 'CSV quotes ; and " in notes, 17 columns everywhere');
  const edl = dl['clappy_davinci_markers.edl'].c;
  ok(edl.startsWith('TITLE: CLAPPY\r\nFCM: NON-DROP FRAME') && (edl.match(/\|C:ResolveColor/g) || []).length === S.records.length, 'EDL header + one marker per record');
  ok(edl.includes('ResolveColorYellow') && edl.includes('ResolveColorBlue') && edl.includes('ResolveColorPurple') && !/[^\x00-\x7E]/.test(edl), 'EDL colours + pure ASCII');
  const txt = dl['clappy_report.txt'].c;
  ok(txt.includes('=== SLATES BY SCENE ===') && txt.includes('SCENE 4') && txt.includes('=== POINTS (4) ==='), 'TXT report sections');
  ok(!/[\u{1F300}-\u{1FAFF}]/u.test(dl['clappy_davinci_markers.txt'].c) && dl['clappy_davinci_markers.txt'].c.includes('SCENE 5 | 5/1/1'), 'DaVinci text list, no emoji');
  const bak = JSON.parse(dl['clappy_zaloha.json'].c);
  ok(bak.app === 'clapperboard_logger' && bak.v === 1 && bak.records.length === S.records.length && bak.pj.name === 'Test film', 'JSON backup format v1');

  // 7) import round trip (+ wipe first)
  await js(`window.__bak=${JSON.stringify(dl['clappy_zaloha.json'].c)}`);
  await js(`document.getElementById('bSettings').click()`); await sleep(150);

  await js(`document.getElementById('seDelP').click()`); await sleep(100);
  await js(`document.querySelector('[data-yes]').click()`);
  S = await js('__cl.S()');
  ok(S.records.every(r => r.type === 'klapka'), 'delete points');
  await js(`__cl.importFile(new File([window.__bak],'b.json'))`); await sleep(300);
  await js(`document.querySelector('[data-yes]').click()`);
  S = await js('__cl.S()');
  ok(S.records.length === bak.records.length, 'import backup restores ' + S.records.length + ' records');
  await js(`__cl.importFile(new File(['{"nope":1}'],'b.json'))`); await sleep(300);
  ok((await js(`document.querySelector('.toast').textContent`)).includes('Neplatn'), 'invalid backup rejected');

  // persistence across reload
  await sleep(400);
  await win.loadFile(APP); await sleep(600);
  ok((await js('__cl.S()')).records.length === bak.records.length, 'data survives reload');

  // 8) OCR works from the embedded payload
  const ocr = await js(`(async()=>{const c=document.createElement('canvas');c.width=640;c.height=120;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,640,120);g.fillStyle='#fff';g.font='bold 72px monospace';g.fillText('12:34:56:07',40,90);const r=await window.__clOcrRead(c);return r.tc})()`);
  ok(ocr === '12345607', 'offline OCR reads 12:34:56:07 -> ' + ocr);

  // 9) English
  await js(`__cl.setLang('en')`);
  ok(await js(`document.querySelector('#bSlate .t').textContent`) === 'Slate', 'English UI');

  await js(`__cl.setLang('cs')`);
  await js(`document.getElementById('bFull').click()`); await js(`document.querySelector('.slate').click()`);
  win.setContentSize(390, 844); await sleep(500); 
  await js(`document.querySelector('.mob-modes .m-pt').click()`); 
  await js(`window.scrollTo(0,99999)`); 
  await js(`window.scrollTo(0,0);document.getElementById('bExport').click()`); 
  await js(`document.querySelector('.sheet [data-close]').click()`);
  win.setContentSize(900, 650); await sleep(400); 

  ok(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  process.stdout.write('', () => app.exit(fails ? 1 : 0));
});
