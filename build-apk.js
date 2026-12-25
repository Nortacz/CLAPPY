// node build-apk.js  ->  dist/CLAPPY-<version>.apk
// Builds the Android app straight with the Android SDK tools (aapt2, javac, d8, zipalign, apksigner): no Gradle, no internet.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawnSync } = require('child_process');
const D = __dirname, A = path.join(D, 'android'), B = path.join(A, 'build');
const pkg = require('./package.json');
const VERSION = pkg.version, CODE = VERSION.split('.').reduce((n, x) => n * 100 + +x, 0); // 1.0.1 -> 10001
const MIN_SDK = 29, TARGET_SDK = 35;

function fail(m) { console.error('\n[CHYBA] ' + m); process.exit(1); }
function first(list) { return list.find(p => p && fs.existsSync(p)); }
const LAD = process.env.LOCALAPPDATA || '';
const SDK = first([process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, path.join(LAD, 'Android', 'Sdk')]) || fail('Android SDK nenalezen (nainstaluj Android Studio).');
const ver = d => d.split(/[.-]/).map(Number);
const newest = (dir, re) => fs.existsSync(dir) ? fs.readdirSync(dir).filter(x => re.test(x)).sort((a, b) => { const x = ver(a.replace(/\D*/, '')), y = ver(b.replace(/\D*/, '')); for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; }).pop() : null;
const BT = path.join(SDK, 'build-tools', newest(path.join(SDK, 'build-tools'), /^\d+\.\d+\.\d+$/) || fail('Chybi Android build-tools.'));
const JAR = first([path.join(SDK, 'platforms', 'android-' + TARGET_SDK, 'android.jar')]) || fail('Chybi Android platforma ' + TARGET_SDK + ' (SDK Manager -> Android 15).');
const JDK = first([process.env.JAVA_HOME, 'C:/Program Files/Android/Android Studio/jbr', 'C:/Program Files/Android/Android Studio1/jbr']) || fail('Chybi Java JDK (je soucasti Android Studia).');
const env = Object.assign({}, process.env, { JAVA_HOME: JDK, PATH: path.join(JDK, 'bin') + path.delimiter + process.env.PATH });
const q = s => '"' + String(s).replace(/"/g, '\\"') + '"';
function run(exe, args, opt) {
  const r = spawnSync(q(exe) + ' ' + args.map(q).join(' '), Object.assign({ shell: true, env, encoding: 'utf8' }, opt));
  if (r.status !== 0) fail(path.basename(exe) + ' selhal:\n' + (r.stdout || '') + (r.stderr || ''));
  return r.stdout || '';
}
const walk = (d, ext) => fs.readdirSync(d, { recursive: true }).map(f => path.join(d, f)).filter(f => f.endsWith(ext));

console.log('1/6 Skladam app/clappy.html');
run(process.execPath, [path.join(D, 'build.js')]);

console.log('2/6 Zdroje (aapt2)');
fs.rmSync(B, { recursive: true, force: true });
fs.mkdirSync(path.join(B, 'assets'), { recursive: true });
fs.copyFileSync(path.join(D, 'app', 'clappy.html'), path.join(B, 'assets', 'clappy.html'));
run(path.join(BT, 'aapt2.exe'), ['compile', '--dir', path.join(A, 'res'), '-o', path.join(B, 'res.zip')]);
run(path.join(BT, 'aapt2.exe'), ['link', '-o', path.join(B, 'base.apk'), '-I', JAR, '--manifest', path.join(A, 'AndroidManifest.xml'),
  '-A', path.join(B, 'assets'), '--java', path.join(B, 'gen'), '--min-sdk-version', MIN_SDK, '--target-sdk-version', TARGET_SDK,
  '--version-code', CODE, '--version-name', VERSION, path.join(B, 'res.zip')]);

console.log('3/6 Java (javac + d8)');
const srcs = walk(path.join(A, 'src'), '.java').concat(walk(path.join(B, 'gen'), '.java'));
run(path.join(JDK, 'bin', 'javac.exe'), ['-encoding', 'UTF-8', '--release', '11', '-nowarn', '-classpath', JAR, '-d', path.join(B, 'classes')].concat(srcs));
fs.mkdirSync(path.join(B, 'dex'));
run(path.join(BT, 'd8.bat'), ['--release', '--min-api', MIN_SDK, '--lib', JAR, '--output', path.join(B, 'dex')].concat(walk(path.join(B, 'classes'), '.class')));

console.log('4/6 Balim APK');
run(path.join(BT, 'aapt.exe'), ['add', '-k', path.join(B, 'base.apk'), path.join(B, 'dex', 'classes.dex')]);
run(path.join(BT, 'zipalign.exe'), ['-p', '-f', '4', path.join(B, 'base.apk'), path.join(B, 'aligned.apk')]);

console.log('5/6 Podpis');
// The signing key: Android only installs an update signed with the SAME key. Keep android/keystore safe (backup!).
const KS = path.join(A, 'keystore'), KEY = path.join(KS, 'clapperboard-release.jks'), PW = path.join(KS, 'heslo.txt');
if (!fs.existsSync(KEY)) {
  fs.mkdirSync(KS, { recursive: true });
  fs.writeFileSync(PW, crypto.randomBytes(18).toString('base64url'));
  const pw = fs.readFileSync(PW, 'utf8');
  run(path.join(JDK, 'bin', 'keytool.exe'), ['-genkeypair', '-keystore', KEY, '-storetype', 'PKCS12', '-alias', 'clapperboard', '-keyalg', 'RSA', '-keysize', '4096',
    '-validity', '10000', '-dname', 'CN=CLAPPY, O=Jakub Linart, C=CZ', '-storepass', pw, '-keypass', pw]);
  console.log('   Novy podpisovy klic: android/keystore (ZALOHUJ – bez nej nepujde vydat aktualizaci)');
}
fs.mkdirSync(path.join(D, 'dist'), { recursive: true });
const OUT = path.join(D, 'dist', 'CLAPPY-' + VERSION + '.apk');
run(path.join(BT, 'apksigner.bat'), ['sign', '--ks', KEY, '--ks-key-alias', 'clapperboard', '--ks-pass', 'file:' + PW, '--out', OUT, path.join(B, 'aligned.apk')]);

console.log('6/6 Kontrola podpisu');
const v = run(path.join(BT, 'apksigner.bat'), ['verify', '--verbose', OUT]);
if (!/Verifies/.test(v)) fail('APK podpis neprosel:\n' + v);
fs.rmSync(path.join(D, 'dist', path.basename(OUT) + '.idsig'), { force: true });
console.log('\nHOTOVO: dist/' + path.basename(OUT) + '  (' + (fs.statSync(OUT).size / 1e6).toFixed(1) + ' MB, verze ' + VERSION + ' / ' + CODE + ')');
