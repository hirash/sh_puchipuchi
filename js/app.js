// ぷちぷちゲーム 本体
(function () {
  'use strict';

  // ---------- 設定 ----------
  // ド レ ミ ファ ソ ラ シ ド（色・ラベル）
  const NOTES = [
    { label: 'ド', c: '#ff5b6e', d: '#d93a52', pale: '#ffd3da' },
    { label: 'レ', c: '#ff9f43', d: '#e07b1c', pale: '#ffe4c9' },
    { label: 'ミ', c: '#ffd23b', d: '#e0aa10', pale: '#fff2bf' },
    { label: 'ファ', c: '#a6d93b', d: '#7fb51a', pale: '#ecf7cf' },
    { label: 'ソ', c: '#5cd0ff', d: '#25a6e0', pale: '#d4f2ff' },
    { label: 'ラ', c: '#3a6dff', d: '#2147c9', pale: '#d2ddff' },
    { label: 'シ', c: '#a66bff', d: '#7f43e0', pale: '#e8dcff' },
    { label: 'ド', c: '#ff7ac0', d: '#e04d9b', pale: '#ffd9ee' },
  ];
  // ぷちぷちの大きさ（数の少なさ）: すこし / ふつう / いっぱい
  const LEVEL_SCALE = [1.45, 1.0, 0.74];
  // はじけた時に写真の一部がうごく確率
  const MOVE_CHANCE = 0.3;
  const MOVES = ['spin', 'boing', 'wiggle', 'jump'];
  const SPARKS = ['✨', '⭐', '💖', '🌟', '💫'];
  const RAIN_EMOJI = ['⭐', '🌟', '💖', '💕', '🌸', '🎀', '✨', '🦄', '🍓', '🌈', '🍭', '🎵', '🧁', '💎', '🫧'];
  const REF_W = 1000; // ぷちぷちの配置を計算する基準の幅

  // ---------- 要素 ----------
  const $ = (id) => document.getElementById(id);
  const screenSelect = $('screen-select');
  const screenGame = $('screen-game');
  const gallery = $('gallery');
  const fileInput = $('file-input');
  const stageWrap = $('stage-wrap');
  const stage = $('stage');
  const photoEl = $('photo');
  const cover = $('cover');
  const bubblesEl = $('bubbles');
  const fxEl = $('fx');
  const countEl = $('count');
  const celebrate = $('celebrate');
  const rain = $('rain');
  const celebrateButtons = $('celebrate-buttons');
  const bigPhotoImg = $('big-photo-img');

  $('version').textContent = 'ver ' + self.APP_VERSION + ' (' + self.APP_BUILD_DATE + ')';

  // ---------- 状態 ----------
  let level = 1;
  let current = null;        // { url, img }
  let bubbles = [];          // { x, y, r, note, popped, el }
  let remaining = 0;
  let refH = 0;              // 基準空間の高さ
  let grid = null;           // { cs, gw, gh, owner: Int16Array, byBubble: Array<number[]> }
  let scale = 1;             // 基準空間 → 画面px
  let stageW = 0, stageH = 0;
  let dpr = 1;
  let finished = false;
  let rainTimer = null;
  let finalTimer = null;
  let minR = 0, maxR = 1;  // その回のぷちぷちの大きさの範囲
  const objectUrls = [];

  // ---------- 画面切り替え ----------
  const screenSettings = $('screen-settings');
  function show(screen) {
    for (const s of [screenSelect, screenGame, screenSettings]) s.classList.toggle('active', s === screen);
  }

  // ---------- 写真えらび ----------
  document.querySelectorAll('.level').forEach((btn) => {
    btn.addEventListener('click', () => {
      Sound.playNote(Number(btn.dataset.level) * 2, 0.5);
      level = Number(btn.dataset.level);
      document.querySelectorAll('.level').forEach((b) => b.classList.toggle('selected', b === btn));
    });
  });

  function makeThumb(url, name) {
    const el = document.createElement('button');
    el.className = 'thumb';
    const img = document.createElement('img');
    img.src = url;
    img.alt = name || '';
    el.appendChild(img);
    if (name) {
      const n = document.createElement('span');
      n.className = 'thumb-name';
      n.textContent = name;
      el.appendChild(n);
    }
    el.addEventListener('click', () => {
      Sound.unlock();
      startGame(url);
    });
    return el;
  }

  async function renderGallery() {
    // 「しゃしんをえらぶ」以外を消して作りなおす
    gallery.querySelectorAll('.thumb:not(.add-photo)').forEach((el) => el.remove());
    while (objectUrls.length) URL.revokeObjectURL(objectUrls.pop());

    const saved = await PhotoStore.list();
    for (const p of saved) {
      const url = URL.createObjectURL(p.blob);
      objectUrls.push(url);
      gallery.appendChild(makeThumb(url, ''));
    }
    for (const s of SAMPLE_IMAGES) gallery.appendChild(makeThumb(s.url, s.name));
  }

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    Sound.unlock();
    try {
      const blob = await shrinkImage(file, 2048);
      await PhotoStore.add(blob);
      await renderGallery();
      const url = URL.createObjectURL(blob);
      objectUrls.push(url);
      startGame(url);
    } catch (e) {
      alert('しゃしんを ひらけませんでした');
    }
  });

  // ---------- せってい（写真の追加・まとめて削除） ----------
  const manageGrid = $('manage-grid');
  const settingsFile = $('settings-file');
  const btnSelectAll = $('btn-select-all');
  const btnDelete = $('btn-delete-selected');
  const photoNote = $('photo-note');
  const selected = new Set();
  const manageUrls = [];
  let managed = [];

  $('settings-version').textContent = 'ver ' + self.APP_VERSION + '（' + self.APP_BUILD_DATE + '）';

  function updateSelectionUi() {
    btnDelete.disabled = selected.size === 0;
    btnDelete.textContent = selected.size ? `えらんだ ${selected.size}まいを けす` : 'えらんだ しゃしんを けす';
    const all = managed.length > 0 && selected.size === managed.length;
    btnSelectAll.textContent = all ? 'えらぶのを やめる' : 'ぜんぶ えらぶ';
    btnSelectAll.disabled = managed.length === 0;
    photoNote.textContent = managed.length
      ? `ほぞんした しゃしん: ${managed.length}まい（さいだい ${PhotoStore.MAX_PHOTOS}まい）。しゃしんを タッチして えらび、「けす」を おしてね。`
      : 'ほぞんした しゃしんは ありません。「＋ しゃしんを ついか」から いれてね。';
  }

  async function renderManage() {
    manageGrid.textContent = '';
    while (manageUrls.length) URL.revokeObjectURL(manageUrls.pop());
    managed = await PhotoStore.list();
    for (const id of [...selected]) if (!managed.some((p) => p.id === id)) selected.delete(id);
    for (const p of managed) {
      const url = URL.createObjectURL(p.blob);
      manageUrls.push(url);
      const el = document.createElement('button');
      el.className = 'manage-item' + (selected.has(p.id) ? ' selected' : '');
      const img = document.createElement('img');
      img.src = url;
      img.alt = '';
      const check = document.createElement('span');
      check.className = 'check';
      el.append(img, check);
      el.addEventListener('click', () => {
        if (selected.has(p.id)) selected.delete(p.id); else selected.add(p.id);
        el.classList.toggle('selected', selected.has(p.id));
        updateSelectionUi();
      });
      manageGrid.appendChild(el);
    }
    updateSelectionUi();
  }

  function openSettings() {
    selected.clear();
    show(screenSettings);
    renderManage();
  }

  btnSelectAll.addEventListener('click', () => {
    if (selected.size === managed.length) selected.clear();
    else managed.forEach((p) => selected.add(p.id));
    manageGrid.querySelectorAll('.manage-item').forEach((el, i) => {
      el.classList.toggle('selected', selected.has(managed[i].id));
    });
    updateSelectionUi();
  });

  btnDelete.addEventListener('click', async () => {
    if (!selected.size) return;
    if (!confirm(`えらんだ ${selected.size}まいの しゃしんを けしますか？`)) return;
    for (const id of selected) await PhotoStore.remove(id);
    selected.clear();
    await renderManage();
    renderGallery();
  });

  settingsFile.addEventListener('change', async () => {
    const files = [...(settingsFile.files || [])];
    settingsFile.value = '';
    if (!files.length) return;
    let failed = 0;
    for (const f of files) {
      try { await PhotoStore.add(await shrinkImage(f, 2048)); } catch (e) { failed++; }
    }
    if (failed) alert(`${failed}まいの しゃしんを ひらけませんでした`);
    await renderManage();
    renderGallery();
  });

  // 音のテスト（ドレミファソ を順番に鳴らし、音の状態を表示）
  const soundStatusEl = $('sound-status');
  function showSoundStatus() {
    const st = Sound.status();
    soundStatusEl.textContent =
      `状態: ${st.state} / ${st.sampleRate}Hz / audioSession: ${st.audioSession} / 無音audio: ${st.silentAudio}` +
      (st.error ? ` / エラー: ${st.error}` : '');
  }
  $('btn-sound-test').addEventListener('click', () => {
    Sound.unlock();
    [0, 1, 2, 3, 4].forEach((n, i) => setTimeout(() => Sound.playNote(n, 0.8), i * 250));
    setTimeout(showSoundStatus, 400);
  });

  $('btn-settings').addEventListener('click', () => { openSettings(); showSoundStatus(); });
  $('btn-settings-back').addEventListener('click', () => show(screenSelect));

  // 大きすぎる写真は縮めて保存する
  function shrinkImage(file, maxSide) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/jpeg', 0.88);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('load')); };
      img.src = url;
    });
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  }

  // ---------- ゲーム開始 ----------
  async function startGame(url) {
    let img;
    try { img = await loadImage(url); } catch (e) { alert('しゃしんを ひらけませんでした'); return; }
    current = { url, img };
    photoEl.src = url;
    show(screenGame);
    newRound();
  }

  function newRound() {
    stopCelebrate();
    finished = false;
    const aspect = current.img.naturalWidth / current.img.naturalHeight;
    refH = REF_W / aspect;
    bubbles = generateBubbles(REF_W, refH, LEVEL_SCALE[level]);
    grid = buildGrid(REF_W, refH, bubbles);
    remaining = bubbles.length;
    minR = Math.min(...bubbles.map((b) => b.r));
    maxR = Math.max(...bubbles.map((b) => b.r));
    countEl.textContent = remaining;

    bubblesEl.textContent = '';
    fxEl.textContent = '';
    for (const b of bubbles) {
      const el = document.createElement('div');
      el.className = 'bubble';
      const n = NOTES[b.note];
      el.style.setProperty('--c', n.c);
      el.style.setProperty('--d', n.d);
      el.style.setProperty('--delay', (-Math.random() * 2.6).toFixed(2) + 's');
      el.textContent = n.label;
      b.el = el;
      bubblesEl.appendChild(el);
    }
    layout();
  }

  // ぷちぷちを重ならないように並べる（大きい順）
  function generateBubbles(W, H, k) {
    const m = Math.min(W, H);
    const gap = m * 0.012;
    const list = [];
    const phases = [
      { min: 0.10, max: 0.14, tries: 250 },
      { min: 0.07, max: 0.10, tries: 600 },
      { min: 0.045, max: 0.07, tries: 2500 },
    ];
    for (const ph of phases) {
      for (let i = 0; i < ph.tries && list.length < 150; i++) {
        const r = m * k * (ph.min + Math.random() * (ph.max - ph.min));
        if (W < 2 * (r + gap) || H < 2 * (r + gap)) continue;
        const x = r + gap + Math.random() * (W - 2 * (r + gap));
        const y = r + gap + Math.random() * (H - 2 * (r + gap));
        let ok = true;
        for (const o of list) {
          const dx = o.x - x, dy = o.y - y, rr = o.r + r + gap;
          if (dx * dx + dy * dy < rr * rr) { ok = false; break; }
        }
        if (ok) list.push({ x, y, r, popped: false });
      }
    }
    // 音（色）を割りあてる。となり同士がなるべく同じ色にならないように
    for (const b of list) {
      const near = new Set();
      for (const o of list) {
        if (o === b || o.note === undefined) continue;
        const d = Math.hypot(o.x - b.x, o.y - b.y);
        if (d < (o.r + b.r) * 1.6) near.add(o.note);
      }
      const choices = [0, 1, 2, 3, 4, 5, 6, 7].filter((n) => !near.has(n));
      const pool = choices.length ? choices : [0, 1, 2, 3, 4, 5, 6, 7];
      b.note = pool[Math.floor(Math.random() * pool.length)];
    }
    return list;
  }

  // 写真を小さなマスに分けて、どのマスをどのぷちぷちが隠すか決める
  // （全部はじけると写真が全部見えるようにするため）
  function buildGrid(W, H, list) {
    const m = Math.min(W, H);
    const cs = m / 170;
    const gw = Math.ceil(W / cs), gh = Math.ceil(H / cs);
    const owner = new Int16Array(gw * gh);
    const byBubble = list.map(() => []);
    for (let gy = 0; gy < gh; gy++) {
      const cy = (gy + 0.5) * cs;
      for (let gx = 0; gx < gw; gx++) {
        const cx = (gx + 0.5) * cs;
        let best = 0, bestV = Infinity;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          const v = Math.hypot(b.x - cx, b.y - cy) / b.r;
          if (v < bestV) { bestV = v; best = i; }
        }
        const idx = gy * gw + gx;
        owner[idx] = best;
        byBubble[best].push(idx);
      }
    }
    return { cs, gw, gh, owner, byBubble };
  }

  // ---------- 配置（画面サイズに合わせる） ----------
  function layout() {
    if (!current) return;
    const cs = getComputedStyle(stageWrap);
    const availW = stageWrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 16;
    const availH = stageWrap.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 16;
    const aspect = REF_W / refH;
    let w = availW, h = w / aspect;
    if (h > availH) { h = availH; w = h * aspect; }
    stageW = Math.max(1, Math.floor(w));
    stageH = Math.max(1, Math.floor(h));
    stage.style.width = stageW + 'px';
    stage.style.height = stageH + 'px';
    scale = stageW / REF_W;

    for (const b of bubbles) {
      const s = b.el.style;
      const d = b.r * 2 * scale;
      s.left = (b.x - b.r) * scale + 'px';
      s.top = (b.y - b.r) * scale + 'px';
      s.width = s.height = d + 'px';
      s.fontSize = Math.max(12, d * (NOTES[b.note].label.length > 1 ? 0.3 : 0.4)) + 'px';
    }

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cover.width = Math.round(stageW * dpr);
    cover.height = Math.round(stageH * dpr);
    drawCover();
  }

  // マスの端をピクセル単位でそろえる（すき間ができないように）
  function cellRect(idx) {
    const gx = idx % grid.gw, gy = (idx / grid.gw) | 0;
    const k = grid.cs * scale * dpr;
    const x0 = Math.floor(gx * k), x1 = Math.floor((gx + 1) * k);
    const y0 = Math.floor(gy * k), y1 = Math.floor((gy + 1) * k);
    return [x0, y0, x1 - x0, y1 - y0];
  }

  function drawCover() {
    const ctx = cover.getContext('2d');
    ctx.clearRect(0, 0, cover.width, cover.height);
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      if (b.popped) continue;
      ctx.fillStyle = NOTES[b.note].pale;
      for (const idx of grid.byBubble[i]) {
        const [x, y, w, h] = cellRect(idx);
        ctx.fillRect(x, y, w, h);
      }
    }
  }

  function clearCover(i) {
    const ctx = cover.getContext('2d');
    for (const idx of grid.byBubble[i]) {
      const [x, y, w, h] = cellRect(idx);
      ctx.clearRect(x, y, w, h);
    }
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (screenGame.classList.contains('active')) layout(); }, 120);
  });

  // ---------- タッチ ----------
  const pointers = new Map(); // pointerId -> 最後の位置（基準空間）

  function toRef(e) {
    const rect = stage.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / scale, y: (e.clientY - rect.top) / scale };
  }

  function hitAt(p, slack) {
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      if (b.popped) continue;
      const dx = b.x - p.x, dy = b.y - p.y, rr = b.r * slack;
      if (dx * dx + dy * dy <= rr * rr) pop(i);
    }
  }

  stage.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    Sound.unlock();
    if (finished) return;
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    const p = toRef(e);
    pointers.set(e.pointerId, p);
    hitAt(p, 1.08);
  });

  stage.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || finished) return;
    const p = toRef(e);
    const last = pointers.get(e.pointerId);
    // 指をすばやく動かしても取りこぼさないように、間を細かくしらべる
    const dist = Math.hypot(p.x - last.x, p.y - last.y);
    const step = Math.min(REF_W, refH) * 0.02;
    const n = Math.max(1, Math.ceil(dist / step));
    for (let k = 1; k <= n; k++) {
      hitAt({ x: last.x + (p.x - last.x) * k / n, y: last.y + (p.y - last.y) * k / n }, 0.9);
    }
    pointers.set(e.pointerId, p);
  });

  const endPointer = (e) => pointers.delete(e.pointerId);
  stage.addEventListener('pointerup', endPointer);
  stage.addEventListener('pointercancel', endPointer);

  // ピンチで拡大・ダブルタップで拡大をふせぐ
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());

  // ---------- はじける ----------
  function pop(i) {
    const b = bubbles[i];
    if (b.popped) return;
    b.popped = true;
    remaining--;
    countEl.textContent = remaining;

    // その回のいちばん小さいぷちぷち=0、いちばん大きいぷちぷち=1 として音の大きさを決める
    Sound.playNote(b.note, (b.r - minR) / Math.max(1e-6, maxR - minR));

    b.el.classList.add('popping');
    setTimeout(() => b.el.remove(), 320);
    clearCover(i);
    sparks(b);
    if (Math.random() < MOVE_CHANCE) movePiece(b);

    if (remaining <= 0) {
      finished = true;
      pointers.clear();
      setTimeout(complete, 500);
    }
  }

  function sparks(b) {
    const cx = b.x * scale, cy = b.y * scale, R = b.r * scale;
    const count = 5;
    for (let k = 0; k < count; k++) {
      const s = document.createElement('div');
      s.className = 'spark';
      s.textContent = SPARKS[Math.floor(Math.random() * SPARKS.length)];
      const a = (Math.PI * 2 * k) / count + Math.random() * 0.6;
      const dist = R * (1.1 + Math.random() * 0.8);
      s.style.left = cx + 'px';
      s.style.top = cy + 'px';
      s.style.setProperty('--s', Math.max(14, R * 0.45) + 'px');
      s.style.setProperty('--dx', Math.cos(a) * dist + 'px');
      s.style.setProperty('--dy', Math.sin(a) * dist + 'px');
      s.style.setProperty('--rot', (Math.random() * 360 - 180) + 'deg');
      s.addEventListener('animationend', () => s.remove());
      fxEl.appendChild(s);
    }
  }

  // 写真の一部を切りぬいて、くるっと回したり跳ねさせたりする
  function movePiece(b) {
    const img = current.img;
    const d = b.r * 2 * scale;
    const size = Math.max(2, Math.round(d * dpr));
    const c = document.createElement('canvas');
    c.width = c.height = size;
    c.className = 'piece ' + MOVES[Math.floor(Math.random() * MOVES.length)];
    c.style.left = (b.x - b.r) * scale + 'px';
    c.style.top = (b.y - b.r) * scale + 'px';
    c.style.width = c.style.height = d + 'px';
    const ctx = c.getContext('2d');
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
    const kx = img.naturalWidth / REF_W, ky = img.naturalHeight / refH;
    try {
      ctx.drawImage(img, (b.x - b.r) * kx, (b.y - b.r) * ky, b.r * 2 * kx, b.r * 2 * ky, 0, 0, size, size);
    } catch (e) { return; }
    c.addEventListener('animationend', () => c.remove());
    fxEl.appendChild(c);
  }

  // ---------- かんせい！ ----------
  // 写真がたくさん降ってくる → さいごに まんなかに大きな写真
  const RAIN_TIME = 4500;
  function complete() {
    celebrate.classList.remove('hidden', 'final');
    celebrateButtons.classList.remove('show');
    bigPhotoImg.src = current.url;
    Sound.fanfare();
    const start = performance.now();
    let last = 0;
    const tick = (t) => {
      const elapsed = t - start;
      const raining = elapsed < RAIN_TIME;
      // さいしょは写真と星をたくさん、大きな写真が出たら星だけゆっくり
      if (t - last > (raining ? 110 : 500)) {
        last = t;
        spawnDrop(raining ? 0.45 : 0);
      }
      rainTimer = requestAnimationFrame(tick);
    };
    rainTimer = requestAnimationFrame(tick);
    finalTimer = setTimeout(() => {
      celebrate.classList.add('final');
      Sound.reveal();
      finalTimer = setTimeout(() => celebrateButtons.classList.add('show'), 1300);
    }, RAIN_TIME);
  }

  function spawnDrop(photoChance) {
    const el = document.createElement('div');
    const inner = document.createElement('div');
    inner.className = 'inner';
    el.appendChild(inner);
    const vw = window.innerWidth;
    const isPhoto = Math.random() < photoChance;
    let size;
    if (isPhoto) {
      el.className = 'drop photo-drop';
      size = 90 + Math.random() * 90;
      const img = document.createElement('img');
      img.src = current.url;
      inner.appendChild(img);
    } else {
      el.className = 'drop emoji';
      size = 34 + Math.random() * 46;
      inner.textContent = RAIN_EMOJI[Math.floor(Math.random() * RAIN_EMOJI.length)];
    }
    el.style.setProperty('--size', size + 'px');
    el.style.left = (Math.random() * (vw + 40) - 60) + 'px';
    el.style.setProperty('--dur', (isPhoto ? 5 + Math.random() * 3 : 3.5 + Math.random() * 3.5) + 's');
    el.style.setProperty('--sway', (1 + Math.random() * 1.5) + 's');
    const r0 = Math.random() * 60 - 30;
    el.style.setProperty('--r0', r0 + 'deg');
    el.style.setProperty('--r1', (r0 + (Math.random() * 240 - 120)) + 'deg');
    el.addEventListener('animationend', (e) => { if (e.target === el) el.remove(); });
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (el.classList.contains('caught')) return;
      el.classList.add('caught');
      Sound.twinkle();
      setTimeout(() => el.remove(), 500);
    });
    rain.appendChild(el);
  }

  function stopCelebrate() {
    if (rainTimer) cancelAnimationFrame(rainTimer);
    rainTimer = null;
    clearTimeout(finalTimer);
    celebrate.classList.add('hidden');
    celebrate.classList.remove('final');
    celebrateButtons.classList.remove('show');
    rain.textContent = '';
  }

  $('btn-again').addEventListener('click', () => { Sound.playNote(0, 0.5); newRound(); });
  $('btn-other').addEventListener('click', () => { Sound.playNote(4, 0.5); goHome(); });
  $('btn-home').addEventListener('click', goHome);

  function goHome() {
    stopCelebrate();
    finished = true;
    show(screenSelect);
    applyUpdateIfIdle();
  }

  // ---------- 起動 ----------
  renderGallery();

  // ---------- 更新（ホーム画面から開いたアプリでも新しい版にする） ----------
  let swReg = null;
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then((r) => { swReg = r; })
      .catch(() => {});
  }

  let pendingVersion = null; // 新しい版が見つかったら入る

  async function fetchLatestVersion() {
    const res = await fetch('js/version.js?t=' + Date.now(), { cache: 'no-store' });
    const text = await res.text();
    const m = text.match(/APP_VERSION\s*=\s*'([^']+)'/);
    return m ? m[1] : null;
  }

  // キャッシュを全部消して読みなおす
  async function hardReload() {
    try {
      if (self.caches) for (const k of await caches.keys()) await caches.delete(k);
      if (swReg) await swReg.update();
    } catch (e) { /* noop */ }
    location.reload();
  }

  // ゲーム中でなければ、新しい版に自動で切り替える（同じ版への自動切り替えは1回だけ）
  function applyUpdateIfIdle() {
    if (!pendingVersion || screenGame.classList.contains('active')) return;
    const key = 'puchi-reloaded-for';
    try {
      if (sessionStorage.getItem(key) === pendingVersion) return;
      sessionStorage.setItem(key, pendingVersion);
    } catch (e) { /* noop */ }
    hardReload();
  }

  async function checkForUpdate() {
    try {
      if (swReg) swReg.update().catch(() => {});
      const latest = await fetchLatestVersion();
      if (latest && latest !== self.APP_VERSION) {
        pendingVersion = latest;
        applyUpdateIfIdle();
      }
      return latest;
    } catch (e) {
      return null; // オフラインなど
    }
  }

  const updateStatus = $('update-status');
  $('btn-update').addEventListener('click', async () => {
    updateStatus.textContent = 'しらべています…';
    const latest = await checkForUpdate();
    if (!latest) {
      updateStatus.textContent = 'しらべられませんでした（インターネットに つながっているか かくにんしてね）';
    } else if (latest === self.APP_VERSION) {
      updateStatus.textContent = `さいしんです（ver ${latest}）。もういちど よみこみます…`;
      setTimeout(hardReload, 800);
    } else {
      updateStatus.textContent = `ver ${latest} に こうしんします…`;
      setTimeout(hardReload, 800);
    }
  });

  // アプリを開いたとき・ほかのアプリから戻ってきたときに、新しい版がないかしらべる
  checkForUpdate();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdate();
  });

  // テスト用
  self.__puchi = { pop: (i) => pop(i), get bubbles() { return bubbles; } };
})();
