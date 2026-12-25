// Scanner test: electron test/scan.test.js [folder for screenshots]
// A canvas plays the role of the camera: it shows a running 25 fps timecode with a known offset from real time.
const { app, BrowserWindow } = require('electron'); const fs = require('fs'), os = require('os'), path = require('path');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'clappy-scan-')));
app.disableHardwareAcceleration();
const APP = path.join(__dirname, '..', 'app', 'clappy.html'), OUT = process.argv.slice(2).find(a => fs.existsSync(a) && fs.statSync(a).isDirectory() && a !== '.');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
setTimeout(() => { console.log('FAIL timeout'); app.exit(1); }, 90000);
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 412, height: 892, useContentSize: true, webPreferences: { offscreen: true, backgroundThrottling: false } });
  win.webContents.setFrameRate(60);
  const js = s => win.webContents.executeJavaScript(s);
  const until = async (expr, ms) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(60)) if (await js(expr)) return true; return false; };
  const shot = async n => { if (OUT) fs.writeFileSync(path.join(OUT, n + '.png'), (await win.webContents.capturePage()).toPNG()); };
  await win.loadFile(APP); await sleep(1900); // after the splash
  await js(`document.head.insertAdjacentHTML('beforeend','<style>::-webkit-scrollbar{display:none}</style>')`);
  await js(`document.querySelector('#segTime [data-v=sync]').click();
    window.CAM = 25 * 3600 * 3 + 137; // the "camera" offset in frames
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d');
    setInterval(() => {
      g.fillStyle = '#1b1f24'; g.fillRect(0, 0, 1080, 1920); g.fillStyle = '#05070a'; g.fillRect(40, 640, 1000, 640);
      g.fillStyle = '#fff'; g.font = '700 128px Inter'; g.textAlign = 'center';
      if (!window.HIDE) g.fillText(__clTC.tc(__clTC.real(new Date(), 25, CAM), 25), 540, 1005);
      g.font = '500 34px Inter'; g.fillStyle = '#9aa3ad'; g.fillText('TC FREE RUN   25p', 540, 1230);
    }, 10);
    navigator.mediaDevices.getUserMedia = async () => c.captureStream(60); 0`);
  await js(`document.getElementById('bScan').click()`);
  const q = s => `document.querySelector('#clps ${s}')`;
  ok(await until(`${q('.msg')}.textContent.includes('Čtu timecode')`, 40000), 'reads the camera timecode');
  ok(await until(`/^\\d\\d:\\d\\d:\\d\\d:\\d\\d$/.test(${q('.run')}.textContent)`, 500), 'app timecode already shown while reading');
  await sleep(120);
  await shot('scan-1');
  ok(await until(`${q('.gd')}.classList.contains('hit')`, 30000), 'syncs by itself');
  ok(await js(`!!${q('video')}.srcObject.active`), 'camera stays on after the sync');
  const d = await js(`__clOff - CAM`);
  ok(Math.abs(d) <= 2, 'offset error ' + d + ' fr');
  const seen = new Set(); for (let i = 0; i < 12; i++) { seen.add(await js(`${q('.run')}.textContent`)); await sleep(80); }
  ok(seen.size >= 8, 'timecode keeps running in the scanner (' + seen.size + ' different values in 1 s)');
  ok(await js(`(()=>{const a=${q('.run')}.textContent,b=__cl.nowTc().timecode;return Math.abs(__clTC.parse(a,25)-__clTC.parse(b,25))<=2})()`), 'it is the same timecode as in the app');
  ok(await until(`${q('.chk')}.classList.contains('good')`, 25000), 'reports a match with the camera');
  await shot('scan-2');
  await js(`CAM += 10; 0`);
  ok(await until(`${q('.chk')}.classList.contains('bad')`, 25000), 'notices when the camera jumps by 10 fr: ' + await js(`${q('.chk')}.firstChild.textContent`));
  // manual way: photo, type, sync
  await js(`${q('.again')}.click(); HIDE = true; 0`); await sleep(700);
  await js(`${q('.shot')}.click()`); await sleep(500);
  await js(`var i = ${q('input.tc')}; i.value = '10203004'; i.dispatchEvent(new Event('input')); ${q('.ok')}.click()`); await sleep(500);
  ok(await js(`${q('.run')}.textContent.startsWith('10:20:3') && ${q('.gd')}.classList.contains('hit') && ${q('video')}.srcObject.active`), 'typed timecode syncs and runs too: ' + await js(`${q('.run')}.textContent`));
  await js(`${q('.x')}.click()`);
  ok(await js(`!document.getElementById('clps')`), 'Done closes the scanner');
  console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
  app.exit(fails ? 1 : 0);
});
