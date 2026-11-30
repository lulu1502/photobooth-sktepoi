(function () {
  'use strict';

  var CFG = window.PHOTOBOOTH_CONFIG || {};
  var $ = function (id) { return document.getElementById(id); };
  var COLOUR_NAME = { biru: 'Biru', emas: 'Emas' };

  var S = {
    colour: 'biru',      // Emas dihidupkan semula bila bingkai emas ditambah
    orient: null,        // 'potret' | 'landskap'
    frames: [],          // [{meta, img}]
    frame: null,         // chosen {meta, img}
    screen: 'home',
    facing: 'user',      // 'user' (depan) | 'environment' (belakang)
    stream: null,
    srcKind: null,       // 'cam' | 'gallery'
    src: null,           // <video> or <img>
    zoom: 1,
    busy: false,
    out: null,           // {blob, name}
    flushing: false,
    loopOn: false
  };

  var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
              (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  var cv = $('cv'), cvCtx = cv.getContext('2d');
  var vid = $('vid');

  // ---------- Screens ----------
  function setScreen(name) {
    S.screen = name;
    ['Home', 'Camera', 'Result'].forEach(function (n) {
      $('scr' + n).classList.toggle('active', n.toLowerCase() === name);
    });
    window.scrollTo(0, 0);
  }

  // ---------- Frames ----------
  function loadFrames() {
    return fetch('frames/frames.json').then(function (r) { return r.json(); }).then(function (list) {
      return Promise.all(list.map(function (meta) {
        return new Promise(function (res, rej) {
          var img = new Image();
          img.onload = function () { res({ meta: meta, img: img }); };
          img.onerror = function () { rej(new Error(meta.file)); };
          img.src = meta.file;
        });
      }));
    }).then(function (arr) { S.frames = arr; });
  }

  function renderHome() {
    document.body.dataset.theme = S.colour;
    document.querySelectorAll('[data-colour]').forEach(function (b) {
      b.classList.toggle('on', b.dataset.colour === S.colour);
    });
    document.querySelectorAll('[data-orient]').forEach(function (b) {
      b.classList.toggle('on', b.dataset.orient === S.orient);
    });
    var grid = $('frameGrid'), msg = $('frameMsg');
    grid.innerHTML = '';
    msg.textContent = '';
    if (!S.orient) { msg.textContent = 'Sila pilih Potret atau Landskap.'; return; }
    var list = S.frames.filter(function (f) {
      return f.meta.orientation === S.orient && (f.meta.colour || 'biru') === S.colour;
    });
    if (!list.length) {
      msg.textContent = 'Belum ada bingkai ' + COLOUR_NAME[S.colour] + ' ' +
        (S.orient === 'potret' ? 'Potret' : 'Landskap') + '.';
      return;
    }
    list.forEach(function (f) {
      var num = f.meta.id.split('_')[1];
      var b = document.createElement('button');
      b.className = 'thumb';
      b.innerHTML = '<img src="' + f.meta.file + '" alt="Bingkai ' + num + '"><span>Bingkai ' + num + '</span>';
      b.onclick = function () { chooseFrame(f); };
      grid.appendChild(b);
    });
  }

  function chooseFrame(f) {
    S.frame = f;
    S.zoom = 1;
    $('zoom').value = 1;
    $('camTitle').textContent = 'Bingkai ' + f.meta.id.split('_')[1] + ' · ' + (f.meta.orientation === 'potret' ? 'Potret' : 'Landskap');
    $('camMsg').textContent = '';
    setScreen('camera');
    startCamera();
  }

  // ---------- Drawing (the SAME function draws the preview and the saved photo) ----------
  function drawSrc(ctx, src, sw, sh, scale, cx, cy, mirror) {
    var dw = sw * scale, dh = sh * scale;
    ctx.save();
    ctx.translate(cx, cy);
    if (mirror) ctx.scale(-1, 1);
    ctx.drawImage(src, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  function renderTo(ctx, src, sw, sh, frame, zoom, mirror) {
    var W = frame.meta.width, H = frame.meta.height, win = frame.meta.window;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    var cx = win.x + win.w / 2, cy = win.y + win.h / 2;
    var cover = Math.max(win.w / sw, win.h / sh);     // fills the window
    var contain = Math.min(win.w / sw, win.h / sh);   // whole picture visible

    ctx.save();
    ctx.beginPath();
    ctx.rect(win.x, win.y, win.w, win.h);
    ctx.clip();
    if (zoom < 1) {
      // blurred copy fills the empty sides
      ctx.save();
      ctx.filter = 'blur(28px)';
      drawSrc(ctx, src, sw, sh, cover * 1.1, cx, cy, mirror);
      ctx.restore();
    }
    var scale = zoom <= 1 ? contain + (cover - contain) * zoom : cover * zoom;
    drawSrc(ctx, src, sw, sh, scale, cx, cy, mirror);
    ctx.restore();

    ctx.drawImage(frame.img, 0, 0, W, H);   // frame on top
  }

  function currentSource() {
    if (!S.src) return null;
    if (S.srcKind === 'cam') {
      if (!vid.videoWidth) return null;
      return { src: vid, sw: vid.videoWidth, sh: vid.videoHeight };
    }
    return { src: S.src, sw: S.src.naturalWidth, sh: S.src.naturalHeight };
  }

  function mirrorNow() { return S.srcKind === 'cam' && S.facing === 'user'; }

  function previewLoop() {
    if (S.screen !== 'camera') { S.loopOn = false; return; }
    var s = currentSource();
    if (s && S.frame) {
      cv.width = S.frame.meta.width;
      cv.height = S.frame.meta.height;
      renderTo(cvCtx, s.src, s.sw, s.sh, S.frame, S.zoom, mirrorNow());
    }
    requestAnimationFrame(previewLoop);
  }

  // ---------- Camera ----------
  function startCamera() {
    stopCamera();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $('camMsg').textContent = 'Kamera tidak disokong. Sila guna Galeri.';
      return;
    }
    $('camMsg').textContent = 'Membuka kamera…';
    navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: S.facing },
        aspectRatio: { ideal: 4 / 3 },   // natural 4:3, not forced tall
        width: { ideal: 1920 },
        height: { ideal: 1440 }
      },
      audio: false
    }).then(function (stream) {
      S.stream = stream;
      vid.srcObject = stream;
      return vid.play();
    }).then(function () {
      S.srcKind = 'cam';
      S.src = vid;
      $('camMsg').textContent = '';
      $('btnSwitch').hidden = false;
      $('btnUseCam').hidden = true;
      if (!S.loopOn) { S.loopOn = true; previewLoop(); }
    }).catch(function () {
      $('camMsg').textContent = 'Kamera tidak dapat dibuka. Sila benarkan akses kamera, atau guna Galeri.';
    });
  }

  function stopCamera() {
    if (S.stream) { S.stream.getTracks().forEach(function (t) { t.stop(); }); }
    S.stream = null;
    vid.srcObject = null;
  }

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function showCount(text) {
    var el = $('countdown');
    el.textContent = text;
    el.hidden = !text;
  }

  function flash() {
    var f = $('flash');
    f.classList.remove('go');
    void f.offsetWidth;
    f.classList.add('go');
  }

  async function snap() {
    if (S.busy || !S.frame) return;
    if (!currentSource()) { $('camMsg').textContent = 'Kamera belum sedia, sila tunggu sebentar.'; return; }
    S.busy = true;
    $('btnSnap').disabled = true;
    if (S.srcKind === 'cam') {
      for (var n = 3; n >= 1; n--) { showCount(String(n)); await wait(1000); }
      showCount('');
      flash();
    }
    var s = currentSource();
    renderTo(cvCtx, s.src, s.sw, s.sh, S.frame, S.zoom, mirrorNow());

    var rc = $('resCv');
    rc.width = cv.width; rc.height = cv.height;
    rc.getContext('2d').drawImage(cv, 0, 0);
    var blob = await new Promise(function (r) { rc.toBlob(r, 'image/jpeg', 0.92); });

    S.out = { blob: blob, name: fileName() };
    stopCamera();
    setScreen('result');
    showResult();
    S.busy = false;
    $('btnSnap').disabled = false;
    queueAndUpload(S.out);
  }

  // ---------- Gallery ----------
  function openGallery() { $('fileGallery').click(); }

  function onGalleryPick(e) {
    var file = e.target.files && e.target.files[0];
    if (!file || !S.frame) return;
    var img = new Image();
    img.src = URL.createObjectURL(file);
    img.decode().then(function () {
      stopCamera();
      S.srcKind = 'gallery';
      S.src = img;
      S.zoom = 1;
      $('zoom').value = 1;
      $('btnSwitch').hidden = true;
      $('btnUseCam').hidden = false;
      $('camMsg').textContent = 'Foto dari Galeri. Laras zum jika perlu, kemudian tekan Ambil Gambar.';
      if (!S.loopOn) { S.loopOn = true; previewLoop(); }
    }).catch(function () {
      $('camMsg').textContent = 'Fail gambar tidak dapat dibuka.';
    });
    e.target.value = '';
  }

  // ---------- Result ----------
  function showResult() {
    var isIOSMode = isIOS;
    $('btnIosSave').hidden = !isIOSMode;
    $('iosSaveTip').hidden = !isIOSMode;
    $('btnDownload').hidden = isIOSMode;
  }

  function downloadBlob() {
    var url = URL.createObjectURL(S.out.blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = S.out.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  async function iosSave() {
    var file = new File([S.out.blob], S.out.name, { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Foto SK Tepoi 2026' }); }
      catch (e) { /* guest cancelled the share sheet */ }
    } else {
      downloadBlob();
    }
  }

  function fileName() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    var date = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    var time = p(d.getHours()) + '-' + p(d.getMinutes()) + '-' + p(d.getSeconds());
    var orient = S.frame.meta.orientation;
    return 'SKTepoi2026_' + S.colour + '_' + orient + '_' + date + '_' + time + '.jpg';
  }

  // ---------- Status ----------
  function setStatus(kind, text) {
    var el = $('saveStatus');
    el.className = 'status ' + kind;
    el.textContent = text;
  }

  // ---------- Offline queue (IndexedDB) + upload ----------
  function openDb() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('sktepoi-pb', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('queue', { keyPath: 'name' }); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) {
    return openDb().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction('queue', mode);
        var req = fn(t.objectStore('queue'));
        t.oncomplete = function () { db.close(); res(req.result); };
        t.onerror = function () { db.close(); rej(t.error); };
      });
    });
  }
  function idbPut(item) { return tx('readwrite', function (st) { return st.put(item); }); }
  function idbDel(name) { return tx('readwrite', function (st) { return st.delete(name); }); }
  function idbAll() { return tx('readonly', function (st) { return st.getAll(); }); }

  function blobToBase64(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result).split(',')[1]); };
      fr.onerror = rej;
      fr.readAsDataURL(blob);
    });
  }

  function uploadOne(item) {
    return blobToBase64(item.blob).then(function (data) {
      return fetch(CFG.APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ name: item.name, data: data })
      });
    }).then(function (r) { return r.json(); })
      .then(function (j) { return !!j.ok; });
  }

  function isConfigured() {
    return !!CFG.APPS_SCRIPT_URL && CFG.APPS_SCRIPT_URL.indexOf('PASTE_') !== 0;
  }

  async function flushQueue() {
    if (S.flushing) return;
    S.flushing = true;
    try {
      var items = await idbAll();
      if (!items.length) return;
      if (!isConfigured() || !navigator.onLine) {
        if (S.out && S.screen === 'result') setStatus('waiting', 'Menunggu sambungan internet. Foto disimpan dalam peranti.');
        return;
      }
      for (var i = 0; i < items.length; i++) {
        try {
          if (await uploadOne(items[i])) await idbDel(items[i].name);
        } catch (e) { /* keep in queue, try again later */ }
      }
      var left = await idbAll();
      var stillHere = S.out && left.some(function (x) { return x.name === S.out.name; });
      if (S.out && S.screen === 'result') {
        if (stillHere) setStatus('waiting', 'Menunggu sambungan internet. Foto disimpan dalam peranti.');
        else setStatus('saved', 'Tersimpan ✔ dalam folder Google Drive');
      }
    } finally {
      S.flushing = false;
    }
  }

  async function queueAndUpload(out) {
    if (!out) return;
    setStatus('saving', 'Sedang menyimpan…');
    await idbPut(out);
    if (!isConfigured()) {
      setStatus('waiting', 'Foto disimpan dalam peranti. (Google Drive belum disambung.)');
      return;
    }
    await flushQueue();
  }

  // ---------- Install ----------
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (!isStandalone) $('btnInstall').hidden = false;
  });
  $('btnInstall').addEventListener('click', async function () {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    $('btnInstall').hidden = true;
  });
  if (isIOS && !isStandalone) $('iosTip').hidden = false;

  // ---------- Wire up ----------
  document.querySelectorAll('[data-colour]').forEach(function (b) {
    b.addEventListener('click', function () {
      S.colour = b.dataset.colour;
      localStorage.setItem('pb_colour', S.colour);
      renderHome();
    });
  });
  document.querySelectorAll('[data-orient]').forEach(function (b) {
    b.addEventListener('click', function () { S.orient = b.dataset.orient; renderHome(); });
  });

  $('btnBack').addEventListener('click', function () {
    stopCamera();
    setScreen('home');
    renderHome();
  });
  $('btnSnap').addEventListener('click', snap);
  $('btnSwitch').addEventListener('click', function () {
    S.facing = S.facing === 'user' ? 'environment' : 'user';
    startCamera();
  });
  $('btnGallery').addEventListener('click', openGallery);
  $('fileGallery').addEventListener('change', onGalleryPick);
  $('btnUseCam').addEventListener('click', function () { startCamera(); });
  $('zoom').addEventListener('input', function (e) { S.zoom = parseFloat(e.target.value); });

  $('btnDownload').addEventListener('click', downloadBlob);
  $('btnIosSave').addEventListener('click', iosSave);
  $('btnRetake').addEventListener('click', function () {
    S.out = null;
    setScreen('camera');
    startCamera();
  });

  window.addEventListener('online', flushQueue);
  setInterval(flushQueue, 30000);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js'); });
  }

  loadFrames().then(function () {
    renderHome();
    flushQueue();
  }).catch(function () {
    $('frameMsg').textContent = 'Bingkai gagal dimuat. Semak sambungan internet dan muat semula.';
  });

  // For testing only
  window.PB = { S: S, renderTo: renderTo, chooseFrame: chooseFrame, setScreen: setScreen };
})();
