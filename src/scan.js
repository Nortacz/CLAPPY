/* CLAPPY: SCAN sync – reads the camera timecode display with the phone camera (offline OCR) */
(function () {
  var CS = function () { return (window.__clLoggerLanguage || document.documentElement.lang) === 'cs'; };
  var T = function (en, cs) { return CS() ? cs : en; };
  var workerReady = null;

  /* ---------- OCR (Tesseract.js, fully offline, payload embedded below) ---------- */
  function b64ToBytes(b64) {
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function blobUrl(id) {
    return URL.createObjectURL(new Blob([document.getElementById(id).textContent], { type: 'text/javascript' }));
  }
  function getWorker() {
    if (workerReady) return workerReady;
    workerReady = (async function () {
      if (!window.Tesseract) (0, eval)(document.getElementById('cl-ocr-lib').textContent);
      var lang = b64ToBytes(document.getElementById('cl-ocr-eng').textContent.trim());
      var w = await window.Tesseract.createWorker([{ code: 'eng', data: lang }], 1, {
        workerPath: blobUrl('cl-ocr-worker'),
        workerBlobURL: false,
        corePath: blobUrl('cl-ocr-core') + '#core.js', // '#…js' tells tesseract it is a file, not a folder
        cacheMethod: 'none'
      });
      await w.setParameters({ tessedit_char_whitelist: '0123456789:;.', tessedit_pageseg_mode: '7' });
      return w;
    })();
    workerReady.catch(function () { workerReady = null; });
    return workerReady;
  }

  // Grayscale, dark text on light background, contrast stretch, upscale – what Tesseract reads best.
  function prepare(src) {
    var scale = Math.max(1, 120 / src.height);
    var c = document.createElement('canvas');
    c.width = Math.round(src.width * scale); c.height = Math.round(src.height * scale);
    var g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, c.width, c.height);
    var img = g.getImageData(0, 0, c.width, c.height), d = img.data, n = d.length / 4;
    var gray = new Float32Array(n), sum = 0, lo = 255, hi = 0, i;
    for (i = 0; i < n; i++) { var v = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; gray[i] = v; sum += v; if (v < lo) lo = v; if (v > hi) hi = v; }
    var invert = sum / n < 128, range = Math.max(1, hi - lo);
    for (i = 0; i < n; i++) { var s = (gray[i] - lo) / range * 255; if (invert) s = 255 - s; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = s; d[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    var p = document.createElement('canvas'), pad = 20;
    p.width = c.width + pad * 2; p.height = c.height + pad * 2;
    var pg = p.getContext('2d'); pg.fillStyle = '#fff'; pg.fillRect(0, 0, p.width, p.height); pg.drawImage(c, pad, pad);
    return p;
  }

  // Prefer HH:MM:SS:FF with separators; else a lone 8-digit run. Unsure → null (user types it, better than a wrong prefill).
  function ok8(q) { return +q.slice(0, 2) < 24 && +q.slice(2, 4) < 60 && +q.slice(4, 6) < 60 && +q.slice(6, 8) < 60; }
  function pickTimecode(text) {
    var re = /(\d\d)[:;.,](\d\d)[:;.,](\d\d)[:;.,](\d\d)/g, m;
    while ((m = re.exec(String(text)))) { var q = m[1] + m[2] + m[3] + m[4]; if (ok8(q)) return q; }
    var runs = String(text).match(/\d+/g) || [];
    for (var i = 0; i < runs.length; i++) if (runs[i].length === 8 && ok8(runs[i])) return runs[i];
    return null;
  }
  async function ocr(canvas) {
    var w = await getWorker();
    var r = await w.recognize(prepare(canvas));
    return { text: r.data.text, tc: pickTimecode(r.data.text) };
  }
  window.__clOcrRead = ocr;
  window.__clPickTimecode = pickTimecode;

  /* ---------- timecode helpers (the app exposes its own functions as window.__clTC) ---------- */
  function __df(f) { return window.__clTC.df(f); }
  function __parse(s, f) { return window.__clTC.parse(s, f); }
  function __real(d, f, o) { return window.__clTC.real(d, f, o); }
  function dayFrames(f) { return __df(f) ? (f === 30 ? 17982 : 35964) * 144 : f * 86400; }
  function offsetFor(q, at, f) { // offset (frames) that makes the app show timecode q at moment `at`
    var n = __parse(q, f);
    if (n == null) return null;
    var D = dayFrames(f), o = (n - __real(at, f, 0)) % D;
    if (o > D / 2) o -= D; if (o < -D / 2) o += D; // shortest way round midnight
    return o;
  }
  function offDiff(a, b, f) { var D = dayFrames(f), d = (a - b) % D; if (d > D / 2) d -= D; if (d < -D / 2) d += D; return d; }
  window.__clOffsetFor = offsetFor;
  function fmt(q) { return q.replace(/(\d\d)(?=\d)/g, '$1:'); }
  function fr(n) { return (n > 0 ? '+' : '') + n + ' fr'; }

  function syncAt() { try { return +localStorage.getItem("cl_sync_at") || 0; } catch (e) { return 0; } }
  function dur(ms) { var m = Math.floor(ms / 60000); return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min"; }

  /* ---------- SCAN overlay ---------- */
  var css = "#clps{position:fixed;inset:0;z-index:80;background:#07080a;color:#f1f3f5;display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif;animation:fade .15s ease-out}" +
    "#clps .st{position:relative;flex:1;min-height:0;overflow:hidden;background:#000}" +
    "#clps video,#clps .st canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}" +
    "#clps .gd{position:absolute;left:8%;right:8%;top:39%;height:22%;border:2px solid var(--ac,#1fe08a);border-radius:16px;box-shadow:0 0 0 9999px rgba(0,0,0,.55);pointer-events:none;transition:border-color .2s}" +
    "#clps .gd.scan{animation:clPulse 1.2s ease-in-out infinite}#clps .gd.hit{border-color:#1fe08a;border-width:3px;animation:none}" +
    "@keyframes clPulse{50%{border-color:rgba(255,255,255,.25)}}" +
    "#clps .gd.scan::after{content:'';position:absolute;left:12px;right:12px;top:12%;height:2px;border-radius:2px;background:var(--ac,#1fe08a);opacity:.75;box-shadow:0 0 10px var(--ac,#1fe08a);animation:clLine 1.4s ease-in-out infinite alternate}" +
    "@keyframes clLine{to{top:86%}}" +
    "#clps .msg.busy::before{content:'';display:inline-block;width:12px;height:12px;margin-right:8px;vertical-align:-1px;border:2px solid rgba(255,255,255,.2);border-top-color:#1fe08a;border-radius:50%;animation:clSpin .8s linear infinite}" +
    "@keyframes clSpin{to{transform:rotate(360deg)}}#clps button.shot{height:44px;font-size:13.5px;color:#929aa4;background:transparent}" +
    "#clps .hint{position:absolute;left:0;right:0;top:calc(39% - 32px);text-align:center;font-size:11.5px;font-weight:700;letter-spacing:.12em;color:#fff}" +
    "#clps .run{position:absolute;left:0;right:0;top:calc(61% + 16px);text-align:center;font:800 34px JBM,ui-monospace,monospace;color:#fff;font-variant-numeric:tabular-nums}#clps .run.on{color:#1fe08a}" +
    "#clps .chk{position:absolute;left:16px;right:16px;top:calc(61% + 66px);text-align:center;font-size:14px;font-weight:700;color:#c9ced4;line-height:1.45}#clps .chk.good{color:#1fe08a}#clps .chk.bad{color:#ffa53d}#clps .chk small{display:block;margin-top:4px;font-size:12px;font-weight:500;color:#929aa4}" +
    "#clps .tools{position:absolute;right:14px;top:14px;display:flex;gap:10px;align-items:center}" +
    "#clps .tools button{height:44px;width:44px;flex:none;display:grid;place-items:center}#clps .tools button.on{color:#1c1100;background:#ffa53d}#clps .tools input{width:120px;accent-color:#1fe08a}" +
    "#clps .bar{padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px;background:#0f1215;border-top:1px solid rgba(255,255,255,.1)}" +
    "#clps .row{display:flex;gap:10px}" +
    "#clps button{height:52px;border-radius:14px;border:1px solid rgba(255,255,255,.13);font:700 15px Inter,system-ui,sans-serif;flex:1;cursor:pointer;color:#f1f3f5;background:linear-gradient(180deg,#1b2026,#12161a)}" +
    "#clps .pri{background:#1fe08a;color:#02150b;border-color:transparent}#clps .shot{height:58px}" +
    "#clps input.tc{height:64px;border-radius:14px;border:1px solid rgba(255,255,255,.15);background:#000;color:#1fe08a;text-align:center;font:800 30px JBM,ui-monospace,monospace;width:100%;outline:0}" +
    "#clps .msg{font-size:14px;color:#929aa4;text-align:center;min-height:20px;font-weight:600}#clps .msg.good{color:#1fe08a;font-size:15px}";

  window.__clPhotoSync = function () {
    if (document.getElementById('clps')) return;
    if (!document.getElementById('clps-css')) { var st = document.createElement('style'); st.id = 'clps-css'; st.textContent = css; document.head.appendChild(st); }
    var root = document.createElement('div'); root.id = 'clps';
    root.innerHTML = '<div class="st"><video playsinline muted autoplay></video><div class="hint"></div><div class="gd"></div><div class="run"></div><div class="chk"></div>' +
      '<div class="tools"><input type="range" class="zoom" style="display:none"><button class="sec torch" style="display:none" aria-label="torch"><svg class="i"><path d="M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z"/><line x1="6" x2="18" y1="6" y2="6"/><line x1="12" x2="12" y1="12" y2="12"/></svg></button></div></div>' +
      '<div class="bar"><div class="msg"></div><input class="tc" inputmode="numeric" maxlength="11" style="display:none">' +
      '<div class="row r1"><button class="shot"></button></div>' +
      '<div class="row"><button class="sec x"></button><button class="sec again" style="display:none"></button><button class="sec undo" style="display:none"></button><button class="pri ok" style="display:none"></button></div></div>';
    document.body.appendChild(root);
    var $ = function (s) { return root.querySelector(s); };
    var stage = $('.st'), video = $('video'), guide = $('.gd'), msg = $('.msg'), input = $('input.tc'), hint = $('.hint'), live = $('.run'), chk = $('.chk');
    var shot = $('.shot'), ok = $('.ok'), again = $('.again'), close = $('.x'), undo = $('.undo'), torch = $('.torch'), zoom = $('.zoom');
    var stream = null, takenAt = null, frozen = null, scanning = false, reads = [], torchOn = false, prevOff = null, gen = 0, liveOff = null, synced = false;
    shot.textContent = T('Not reading? Take a photo and type it', 'Nečte to? Vyfotit a opsat ručně');
    ok.textContent = T('Sync', 'Synchronizovat');
    again.textContent = T('Scan again', 'Znovu');
    undo.textContent = T('Undo', 'Vrátit');
    close.textContent = T('Close', 'Zavřít');
    var setMsg = function (t, good, busy) { msg.textContent = t; msg.className = 'msg' + (good ? ' good' : '') + (busy ? ' busy' : ''); };

    // The app timecode running under the frame: from the first read on, then (green) exactly what the app shows after sync.
    (function run() {
      if (!root.isConnected) return;
      var o = synced ? window.__clOff : liveOff, f = window.__clFps || 25;
      var s = o == null ? '' : window.__clTC.tc(__real(new Date(), f, o), f);
      if (live.textContent !== s) live.textContent = s;
      requestAnimationFrame(run);
    })();
    function setChk(d) { // d = camera minus app in frames, null = not measured yet
      chk.className = 'chk' + (d == null ? '' : Math.abs(d) <= 1 ? ' good' : ' bad');
      chk.textContent = d == null ? T('Keep aiming to check the match', 'Miř dál na kameru, zkontroluju shodu')
        : Math.abs(d) <= 1 ? T('Matches the camera', 'Sedí s kamerou') + ' (' + fr(d) + ')'
        : T('Difference from the camera: ', 'Rozdíl proti kameře: ') + fr(d) + T(' – tap Scan again', ' – dej Znovu');
      var n = document.createElement('small');
      n.textContent = T('The picture in the frame is slightly delayed. Compare with the camera display itself.', 'Obraz v rámečku je o zlomek sekundy pozadu. Porovnávej přímo s displejem kamery.');
      chk.appendChild(n);
    }

    function stop() { scanning = false; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    function end() { gen++; stop(); root.remove(); }
    function show(el, on) { el.style.display = on ? '' : 'none'; }

    // Grab the guide-box region of the current video frame (+ full frame for freezing).
    function grab() {
      var vw = video.videoWidth, vh = video.videoHeight;
      var full = document.createElement('canvas'); full.width = vw; full.height = vh;
      full.getContext('2d').drawImage(video, 0, 0);
      var sr = stage.getBoundingClientRect(), gr = guide.getBoundingClientRect();
      var k = Math.min(sr.width / vw, sr.height / vh), ox = (sr.width - vw * k) / 2, oy = (sr.height - vh * k) / 2;
      var cx = Math.max(0, (gr.left - sr.left - ox) / k), cy = Math.max(0, (gr.top - sr.top - oy) / k);
      var cw = Math.min(vw - cx, gr.width / k), ch = Math.min(vh - cy, gr.height / k);
      var crop = document.createElement('canvas'); crop.width = Math.max(1, Math.round(cw)); crop.height = Math.max(1, Math.round(ch));
      crop.getContext('2d').drawImage(full, cx, cy, cw, ch, 0, 0, crop.width, crop.height);
      return { full: full, crop: crop };
    }

    // When the camera really captured the frame now in <video>: phone camera pipelines lag ~100-250 ms,
    // and stamping a frame with "now" made the synced TC run that much late.
    function frameTime() {
      return new Promise(function (res) {
        if (!video.requestVideoFrameCallback) return res(new Date());
        video.requestVideoFrameCallback(function (now, m) {
          var p = performance.now(), t = [m.captureTime, m.presentationTime, now].find(function (x) { return x > 0 && p - x >= 0 && p - x < 1000; });
          res(new Date(Date.now() - (p - (t || p))));
        });
      });
    }

    function applied(newOff, f) {
      var d = prevOff == null ? null : offDiff(newOff, prevOff, f);
      var age = syncAt() ? Date.now() - syncAt() : 0;
      // >10 s apart = new camera/TC, not drift
      return d == null || Math.abs(d) > f * 10 ? '' : T(' • drift vs last sync: ' + fr(d) + (age ? ' in ' + dur(age) : ''), ' • odchylka od minulé sync: ' + fr(d) + (age ? ' za ' + dur(age) : ''));
    }

    // Synced: the camera keeps running and the app TC runs under the frame until the user closes the scanner.
    function showSynced(tcText, extra) {
      synced = true; reads = []; guide.className = 'gd hit'; live.classList.add('on');
      hint.textContent = T('SYNCED – COMPARE WITH THE CAMERA', 'SYNCHRONIZOVÁNO – POROVNEJ S KAMEROU');
      setMsg(T('Synced ', 'Synchronizováno ') + tcText + extra, true); setChk(null);
      show($('.r1'), false); show(input, false); show(ok, false); show(again, true); show(undo, prevOff != null); close.textContent = T('Done', 'Hotovo');
    }
    function median(a, f) { return a.map(function (x) { return a[0] + offDiff(x, a[0], f); }).sort(function (x, y) { return x - y; })[a.length >> 1]; }

    // Live scan: OCR frames in a loop; NEED consecutive reads that agree on the offset (±2 fr) → sync automatically.
    // After the sync the same loop only measures the difference between the camera and the app.
    var NEED = 3;
    async function scanLoop(my) {
      while (scanning && my === gen) {
        if (!video.videoWidth) { await new Promise(function (r) { setTimeout(r, 150); }); continue; }
        var at = await frameTime(), g = grab(), f = window.__clFps || 25, r; // grab in the same task = the stamped frame
        try { r = await ocr(g.crop); } catch (e) { if (!synced) setMsg(T('Auto-read failed – take a photo and type it.', 'Automatické čtení selhalo – vyfoť a opiš ručně.')); return; }
        if (!scanning || my !== gen) return;
        var o = r.tc ? offsetFor(r.tc, at, f) : null;
        if (o == null) { reads = []; if (!synced) setMsg(T('Looking for the timecode in the frame…', 'Hledám timecode v rámečku…'), false, true); continue; }
        reads.push(o);
        if (reads.length > NEED) reads.shift();
        var agree = reads.length === NEED && reads.every(function (x) { return Math.abs(offDiff(x, reads[0], f)) <= 2; });
        if (synced) {
          if (agree) setChk(offDiff(median(reads, f), window.__clOff, f));
          await new Promise(function (r2) { setTimeout(r2, 300); }); // checking needs no hurry, spare the battery
          continue;
        }
        liveOff = o;
        if (!agree) { setMsg(T('Reading timecode… ', 'Čtu timecode… ') + reads.length + '/' + NEED + T(' – hold steady', ' – drž v klidu'), false, true); continue; }
        // each read is off by up to 1 frame (when within the frame it was captured); the median evens it out
        var finalOff = median(reads, f);
        prevOff = typeof window.__clOff === 'number' && syncAt() ? window.__clOff : null;
        var extra = applied(finalOff, f);
        window.__clApplyOff(finalOff);
        if (navigator.vibrate) navigator.vibrate([20, 40, 20]);
        showSynced(fmt(r.tc), extra);
      }
    }

    function startCamera() {
      gen++; var my = gen;
      stop(); synced = false; liveOff = null; live.classList.remove('on'); chk.textContent = '';
      hint.textContent = T('AIM THE TIMECODE INTO THE FRAME – IT READS BY ITSELF', 'NAMIŘ TIMECODE DO RÁMEČKU – ČTE SE SAMO');
      takenAt = null; reads = []; if (frozen) { frozen.remove(); frozen = null; }
      show(video, true); show(guide, true); show(hint, true); show($('.r1'), true); show(input, false); show(ok, false); show(again, false); show(undo, false);
      guide.className = 'gd scan'; close.textContent = T('Close', 'Zavřít');
      setMsg(T('Starting the reader…', 'Spouštím čtečku…'), false, true);
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
        .then(function (s) {
          if (my !== gen) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
          stream = s; video.srcObject = s;
          var tr = s.getVideoTracks()[0], cap = tr.getCapabilities ? tr.getCapabilities() : {};
          show(torch, !!cap.torch);
          if (cap.zoom) { zoom.min = cap.zoom.min; zoom.max = cap.zoom.max; zoom.step = cap.zoom.step || 0.1; zoom.value = cap.zoom.min; show(zoom, true); }
          scanning = true; scanLoop(my);
        })
        .catch(function (e) {
          if (synced) return; // typed sync is done, only the live check is missing
          setMsg(T('Camera not available (' + e.name + '). Allow camera access for the app.', 'Kamera není dostupná (' + e.name + '). Povol aplikaci přístup ke kameře.'));
          show($('.r1'), false);
        });
      getWorker().catch(function () {});
    }

    torch.onclick = function () { torchOn = !torchOn; torch.classList.toggle("on", torchOn); stream && stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: torchOn }] }).catch(function () {}); };
    zoom.oninput = function () { stream && stream.getVideoTracks()[0].applyConstraints({ advanced: [{ zoom: +zoom.value }] }).catch(function () {}); };
    close.onclick = end;
    again.onclick = function () { startCamera(); };
    undo.onclick = function () { if (prevOff != null) { window.__clApplyOff(prevOff); scanning = false; chk.textContent = ''; setMsg(T('Previous sync restored', 'Vrácena předchozí synchronizace')); show(undo, false); } };

    // Manual: freeze the frame, type (or fix) the timecode at leisure.
    shot.onclick = async function () {
      if (!video.videoWidth) return;
      var my = gen;
      takenAt = await frameTime(); // the moment the camera saw the timecode
      var g = grab();
      stop();
      frozen = g.full; stage.appendChild(g.full); show(video, false); show(hint, false); liveOff = null;
      show($('.r1'), false); show(input, true); input.value = ''; show(again, true); show(ok, true);
      setMsg(T('Reading digits…', 'Čtu čísla…'));
      try {
        var r = await ocr(g.crop);
        if (my !== gen) return;
        if (r.tc) { input.value = fmt(r.tc); setMsg(T('Check the digits against the photo, then SYNC.', 'Zkontroluj čísla podle fotky a dej SYNCHRONIZOVAT.')); }
        else { setMsg(T('Type the timecode from the photo.', 'Opiš timecode z fotky.')); input.focus(); }
      } catch (e) { setMsg(T('Type the timecode from the photo.', 'Opiš timecode z fotky.')); input.focus(); }
    };
    input.oninput = function () { input.value = fmt(input.value.replace(/\D/g, '').slice(0, 8)); };
    ok.onclick = function () {
      var f = window.__clFps || 25, o = takenAt ? offsetFor(input.value, takenAt, f) : null;
      if (o == null) { setMsg(T('Enter timecode as HH:MM:SS:FF', 'Zadej TC jako HH:MM:SS:FF')); return; }
      prevOff = typeof window.__clOff === 'number' && syncAt() ? window.__clOff : null;
      var extra = applied(o, f);
      window.__clApplyOff(o);
      startCamera(); showSynced(input.value, extra); // back to the live picture to check the match
    };
    startCamera();
  };

})();
