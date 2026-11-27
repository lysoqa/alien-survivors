'use strict';
// Töne werden im Code erzeugt (WebAudio), keine Dateien.
const SND = (() => {
  let ac = null, master = null, muted = false;
  const last = {};
  function init() {
    if (ac) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = muted ? 0 : 0.35; master.connect(ac.destination);
      MUSIC.init(ac, master);
    } catch (e) { ac = null; }
  }
  function tone(f, dur, type = 'square', vol = 0.2, slide = 0, delay = 0) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol = 0.2, freq = 1200, delay = 0) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay;
    const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  // gap: Mindestabstand, damit viele gleiche Töne nicht zu laut werden
  function play(name) {
    if (!ac || muted) return;
    const gaps = { hit: 0.05, shoot: 0.04, gem: 0.04, die: 0.05, spit: 0.08, hurt: 0.2 };
    const now = ac.currentTime;
    if (gaps[name] && last[name] && now - last[name] < gaps[name]) return;
    last[name] = now;
    switch (name) {
      case 'shoot': tone(520, 0.08, 'square', 0.06, -260); break;
      case 'chain': noise(0.18, 0.18, 3000); tone(1400, 0.12, 'sawtooth', 0.06, -900); break;
      case 'hit': noise(0.05, 0.08, 1800); break;
      case 'die': tone(220, 0.1, 'square', 0.05, -150); break;
      case 'gem': tone(1200 + Math.random() * 300, 0.06, 'sine', 0.06); break;
      case 'hole': tone(180, 0.6, 'sawtooth', 0.12, -140); noise(0.5, 0.08, 400); break;
      case 'shield': tone(300, 0.25, 'sine', 0.15, 300); tone(600, 0.2, 'sine', 0.08, 200, 0.05); break;
      case 'splash': noise(0.25, 0.15, 900); tone(400, 0.2, 'square', 0.06, -250); break;
      case 'tent': tone(110, 0.4, 'sawtooth', 0.12, 80); noise(0.3, 0.08, 600); break;
      case 'spit': tone(700, 0.07, 'triangle', 0.06, -400); break;
      case 'final': tone(80, 0.9, 'sawtooth', 0.2, 160); tone(160, 0.9, 'square', 0.08, 300); noise(0.8, 0.12, 500); break;
      case 'beam': tone(240, 0.5, 'sawtooth', 0.1, 120); break;
      case 'hurt': tone(160, 0.15, 'square', 0.12, -80); break;
      case 'level': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'square', 0.08, 0, i * 0.07)); break;
      case 'pick': tone(880, 0.08, 'square', 0.08); tone(1320, 0.1, 'square', 0.06, 0, 0.06); break;
      case 'boss': tone(70, 1.2, 'sawtooth', 0.2, -30); noise(1, 0.1, 200); break;
      case 'wave': tone(300, 0.3, 'square', 0.08, 200); tone(450, 0.3, 'square', 0.06, 200, 0.12); break;
      case 'dash': noise(0.15, 0.12, 2500); tone(300, 0.12, 'sine', 0.08, 500); break;
      case 'click': tone(660, 0.05, 'square', 0.06); break;
      case 'win': [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'square', 0.08, 0, i * 0.12)); break;
      case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, 0, i * 0.18)); break;
    }
  }
  return {
    init, play,
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.35; return muted; },
    get muted() { return muted; },
    set muted(v) { muted = !!v; if (master) master.gain.value = muted ? 0 : 0.35; },
  };
})();
