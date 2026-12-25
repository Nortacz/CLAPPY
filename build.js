// node build.js  ->  app/clappy.html (one self-contained file used by both the PC and the Android app)
const fs = require('fs'), path = require('path');
const D = __dirname, rd = (p, e) => fs.readFileSync(path.join(D, p), e);
const font = (fam, file, w, range) => `@font-face{font-family:${fam};src:url(data:font/woff2;base64,${rd('vendor/' + file).toString('base64')}) format('woff2');font-weight:${w};font-display:block${range ? ';unicode-range:' + range : ''}}`;
const fonts = [
  font('Inter', 'inter-latin-wght-normal.woff2', '100 900', 'U+0000-00FF,U+2000-206F,U+2212'),
  font('Inter', 'inter-latin-ext-wght-normal.woff2', '100 900', 'U+0100-02AF,U+1E00-1EFF'),
  font('JBM', 'jetbrains-mono-latin-wght-normal.woff2', '100 800')
].join('\n');
const appJs = rd('src/app.js', 'utf8').replace('__VERSION__', require('./package.json').version), scanJs = rd('src/scan.js', 'utf8');
new Function(appJs); new Function(scanJs); // syntax check
const lib = rd('vendor/tesseract.min.js', 'utf8'), worker = rd('vendor/tesseract-worker.min.js', 'utf8'), core = rd('vendor/tesseract-core-lstm.wasm.js', 'utf8');
const eng = rd('vendor/eng.traineddata.gz').toString('base64');
for (const s of [appJs, scanJs, lib, worker, core]) if (/<\/script/i.test(s)) throw Error('</script inside a payload');
const payload = // inert text, parsed only when SCAN is used
  `<script type="text/plain" id="cl-ocr-lib">${lib}</script>\n<script type="text/plain" id="cl-ocr-worker">${worker}</script>\n` +
  `<script type="text/plain" id="cl-ocr-core">${core}</script>\n<script type="text/plain" id="cl-ocr-eng">${eng}</script>`;
let html = rd('src/index.html', 'utf8');
for (const [m, v] of [['/*FONTS*/', fonts], ['/*CSS*/', rd('src/style.css', 'utf8')], ['<!--LOGO-->', rd('docs/logo.svg', 'utf8')], ['<!--PAYLOAD-->', payload], ['/*JS*/', appJs + '\n' + scanJs]]) {
  const i = html.indexOf(m); if (i < 0 || html.indexOf(m, i + 1) >= 0) throw Error('marker ' + m);
  html = html.slice(0, i) + v + html.slice(i + m.length);
}
fs.mkdirSync(path.join(D, 'app'), { recursive: true });
fs.writeFileSync(path.join(D, 'app', 'clappy.html'), html);
console.log('app/clappy.html', (html.length / 1e6).toFixed(1) + ' MB');
