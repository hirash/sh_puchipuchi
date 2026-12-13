// 音（Web Audio API で合成。音声ファイルは使わない）
(function () {
  let ctx = null;
  let master = null;

  // 白鍵の番号（ド(C4)=0, レ=1 … ド(C5)=7, レ(D5)=8 …）→ 周波数
  const SEMI = [0, 2, 4, 5, 7, 9, 11];
  // シャープは x.5（F#4 = 3.5）
  function noteFreq(index) {
    const base = Math.floor(index);
    const oct = Math.floor(base / 7);
    const semi = SEMI[((base % 7) + 7) % 7] + oct * 12 + (index !== base ? 1 : 0);
    return 261.63 * Math.pow(2, semi / 12);
  }

  // 無音のWAV（iPadOS 16以前で、マナーモードでもWeb Audioを鳴らすための裏ワザ用）
  function silentWavUrl() {
    const rate = 8000, n = 800; // 0.1秒
    const buf = new Uint8Array(44 + n);
    const dv = new DataView(buf.buffer);
    const str = (o, t) => { for (let i = 0; i < t.length; i++) buf[o + i] = t.charCodeAt(i); };
    str(0, 'RIFF'); dv.setUint32(4, 36 + n, true); str(8, 'WAVE');
    str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, rate, true); dv.setUint32(28, rate, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
    str(36, 'data'); dv.setUint32(40, n, true);
    buf.fill(128, 44);
    let bin = '';
    for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
    return 'data:audio/wav;base64,' + btoa(bin);
  }

  let silentEl = null;
  let lastError = '';

  // 画面を触ったときに呼ぶ。音の準備と、止まってしまった音の再開をする
  function unlock() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { lastError = 'AudioContext なし'; return; }
        // iPadOS 17以降: マナーモードでも鳴るようにする
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* noop */ }
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.7;
        // 音割れ防止だけにする（強くかけると大小の音の差がなくなるため）
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -6;
        comp.knee.value = 6;
        comp.ratio.value = 4;
        master.connect(comp);
        comp.connect(ctx.destination);
      }
      // iPad では 'suspended' のほかに 'interrupted'（他のアプリ・画面ロックのあと）になることがある
      if (ctx.state !== 'running') {
        const r = ctx.resume();
        if (r && r.catch) r.catch((e) => { lastError = String(e && e.message || e); });
      }
      // 古いiOS向け: 触った瞬間に無音を1回鳴らすと音が出るようになる
      const b = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = b;
      src.connect(ctx.destination);
      src.start(0);
      // iPadOS 16以前: 無音の <audio> を流しておくと、マナーモードでも Web Audio が鳴る
      if (!navigator.audioSession && !silentEl) {
        silentEl = document.createElement('audio');
        silentEl.setAttribute('x-webkit-airplay', 'deny');
        silentEl.preload = 'auto';
        silentEl.loop = true;
        silentEl.src = silentWavUrl();
        const p = silentEl.play();
        if (p && p.catch) p.catch(() => { silentEl = null; });
      }
    } catch (e) {
      lastError = String(e && e.message || e);
    }
  }

  // 指をはなした瞬間（iPadが「ユーザー操作」とみなすタイミング）に毎回再開をこころみる
  ['touchend', 'pointerup', 'click', 'keydown'].forEach((ev) => {
    document.addEventListener(ev, () => { if (!ctx || ctx.state !== 'running') unlock(); }, { capture: true, passive: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running') {
      const r = ctx.resume();
      if (r && r.catch) r.catch(() => {});
    }
  });

  function status() {
    return {
      state: ctx ? ctx.state : 'まだ',
      sampleRate: ctx ? ctx.sampleRate : 0,
      audioSession: navigator.audioSession ? navigator.audioSession.type : '未対応',
      silentAudio: silentEl ? (silentEl.paused ? '停止' : '再生中') : 'なし',
      error: lastError,
    };
  }

  // ベル／オルゴールっぽい音
  function tone(freq, when, dur, vol, type) {
    if (!ctx) return;
    const t = ctx.currentTime + (when || 0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(master);

    const o1 = ctx.createOscillator();
    o1.type = type || 'triangle';
    o1.frequency.value = freq;
    o1.connect(g);

    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    g2.connect(g);
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = freq * 2;
    o2.connect(g2);

    o1.start(t); o2.start(t);
    o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  // 「ぷちっ」というはじける音
  function popNoise(when, vol) {
    if (!ctx) return;
    const t = ctx.currentTime + (when || 0);
    const len = Math.floor(ctx.sampleRate * 0.05);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1800;
    f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = vol === undefined ? 0.5 : vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  // durSec を指定すると、その長さでひびかせる（曲の自動演奏用。ぷちっという音なし）
  function playNote(index, size, durSec) {
    unlock();
    if (!ctx) return;
    if (durSec) {
      tone(noteFreq(index), 0.005, Math.max(0.3, durSec * 1.1), 0.35, 'triangle');
      return;
    }
    // size: 0（いちばん小さい）〜 1（いちばん大きい）
    // 大きいぷちぷちは大きな音で長くひびく、小さいぷちぷちは小さな音で短く
    const t = Math.max(0, Math.min(1, size === undefined ? 0.5 : size));
    const vol = 0.2 * Math.pow(0.6 / 0.2, t);   // 0.2 〜 0.6（耳で感じる大きさが均等に変わるように）
    popNoise(0, 0.25 + 0.45 * t);
    tone(noteFreq(index), 0.005, 0.6 + 0.8 * t, vol, 'triangle');
  }

  // ラッパっぽい音
  function brass(freq, when, dur, vol) {
    const t = ctx.currentTime + when;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.setValueAtTime(vol, t + Math.max(0.04, dur - 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(900, t);
    f.frequency.linearRampToValueAtTime(3200, t + 0.06);
    f.Q.value = 2;
    f.connect(g); g.connect(master);
    [0, 4, -4].forEach((det) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      o.detune.value = det;
      o.connect(f);
      o.start(t); o.stop(t + dur + 0.05);
    });
  }

  // パンパカパーン！
  function fanfare() {
    unlock();
    if (!ctx) return;
    const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, G4 = 392.0;
    const v = 0.12;
    brass(G4, 0.00, 0.16, v);   // パン
    brass(C5, 0.18, 0.12, v);   // パ
    brass(E5, 0.32, 0.12, v);   // カ
    brass(G5, 0.46, 0.16, v);   // パ
    brass(C6, 0.66, 1.3, v);    // ーン
    brass(G5, 0.66, 1.3, v * 0.7);
    brass(E5, 0.66, 1.3, v * 0.6);
    // キラキラ
    const sparkle = [C6, 1318.5, 1568, 2093];
    for (let i = 0; i < 10; i++) {
      tone(sparkle[i % 4], 0.8 + i * 0.09, 0.6, 0.08, 'sine');
    }
  }

  // 大きな写真が出るときの「キラリーン」
  function reveal() {
    unlock();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
      tone(f, i * 0.07, 0.9, 0.12, 'sine');
    });
  }

  function twinkle() {
    unlock();
    if (!ctx) return;
    const f = [1046.5, 1318.5, 1568, 2093][Math.floor(Math.random() * 4)];
    tone(f, 0, 0.5, 0.12, 'sine');
  }

  self.Sound = { unlock, playNote, fanfare, reveal, twinkle, status };
})();
