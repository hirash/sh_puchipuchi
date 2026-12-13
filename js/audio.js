// 音（Web Audio API で合成。音声ファイルは使わない）
(function () {
  let ctx = null;
  let master = null;

  // ド レ ミ ファ ソ ラ シ ド
  const NOTE_FREQ = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      // iPad のマナースイッチがONでも鳴るようにする（iOS 17以降）
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* noop */ }
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.7;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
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
  function popNoise(when) {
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
    g.gain.value = 0.5;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  function playNote(index, size) {
    unlock();
    if (!ctx) return;
    popNoise(0);
    // 大きいボタンは少し大きな音
    const vol = 0.25 + 0.2 * (size || 0.5);
    tone(NOTE_FREQ[index % 8], 0.005, 0.9, vol, 'triangle');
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

  self.Sound = { unlock, playNote, fanfare, reveal, twinkle };
})();
