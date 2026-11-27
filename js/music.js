'use strict';
// Musik: abgespacte Alien-Synthwave, komplett im Code erzeugt (WebAudio).
// Drei Stücke: 'menu' (ruhig, schwebend), 'game' (treibend), 'boss' (schneller, härter).
// Lautstärke: MUSIC_VOLUME. Noten sind MIDI-Nummern (69 = A4 = 440 Hz).

const MUSIC_VOLUME = 0.55;

const MUSIC = (() => {
  let ac = null, out = null, bus = null, delayIn = null, noiseBuf = null;
  let track = null, trackName = null, step = 0, nextT = 0, timer = null, on = true, ducked = false;

  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const CH = { // Akkorde: Bass-Grundton + Dreiklang
    Am: [45, [57, 60, 64]], F: [41, [53, 57, 60]], G: [43, [55, 59, 62]],
    E: [40, [52, 56, 59]], Dm: [38, [50, 53, 57]], C: [36, [55, 60, 64]],
  };

  // ------------------------------------------------------------------
  //  Stücke
  // ------------------------------------------------------------------
  // Ohrwurm-Melodie (4 Takte à 16 Schritte): [Schritt, Note, Länge]
  const HOOK = [
    [0, 76, 2], [2, 81, 2], [4, 79, 1], [5, 76, 1], [6, 72, 2], [10, 74, 2], [12, 76, 4],
    [16, 72, 2], [18, 77, 2], [20, 76, 1], [21, 72, 1], [22, 69, 4], [28, 72, 2], [30, 74, 2],
    [32, 71, 2], [34, 74, 2], [36, 79, 2], [38, 76, 2], [40, 74, 2], [42, 71, 2], [44, 74, 4],
    [48, 80, 2], [50, 83, 2], [52, 81, 2], [54, 80, 2], [56, 76, 6],
  ];
  const MENU_MEL = [
    [0, 76, 6], [8, 72, 4], [12, 74, 4],
    [16, 77, 8], [24, 76, 4], [28, 72, 4],
    [32, 74, 6], [40, 77, 4], [44, 81, 4],
    [48, 80, 8], [56, 76, 8],
  ];
  const TRACKS = {
    menu: { bpm: 88, chords: ['Am', 'F', 'Dm', 'E'], mel: MENU_MEL, melBars: [0, 1, 2, 3], theremin: true,
            arp: 8, bass: 'long', drums: 'soft' },
    game: { bpm: 124, chords: ['Am', 'F', 'G', 'E', 'Am', 'F', 'G', 'E'], mel: HOOK, melBars: [4, 5, 6, 7],
            arp: 16, bass: 'drive', drums: 'groove' },
    boss: { bpm: 136, chords: ['Am', 'Am', 'F', 'E', 'Am', 'Am', 'F', 'E'], mel: HOOK, melBars: [4, 5, 6, 7],
            arp: 16, bass: 'drive', drums: 'hard', low: true },
  };

  // ------------------------------------------------------------------
  //  Klangerzeuger
  // ------------------------------------------------------------------
  function env(g, t, a, peak, dur, rel = 0.05) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + Math.max(a, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
  }
  function osc(type, f, t, dur, dest, detune = 0) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
    o.connect(dest); o.start(t); o.stop(t + dur + 0.3); return o;
  }
  function filt(type, f, q = 0.8) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  function voice(peak, t, a, dur, rel, send = 0) {
    const g = ac.createGain(); env(g, t, a, peak, dur, rel); g.connect(bus);
    if (send) { const s = ac.createGain(); s.gain.value = send; g.connect(s); s.connect(delayIn); }
    return g;
  }

  function bass(t, n, dur) {
    const g = voice(0.2, t, 0.005, dur, 0.06);
    const f = filt('lowpass', 900, 6); f.connect(g);
    f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(220, t + dur);
    osc('sawtooth', hz(n), t, dur, f); osc('square', hz(n - 12), t, dur, f, 5);
  }
  function arp(t, n, dur, vol = 0.045) {
    const g = voice(vol, t, 0.003, dur * 0.7, 0.04, 0.45);
    const f = filt('lowpass', 3200); f.connect(g);
    osc('square', hz(n), t, dur, f);
  }
  // schwebende Theremin/Alien-Leadstimme mit Vibrato und Gleiten
  function lead(t, n, dur, from, theremin) {
    const g = voice(theremin ? 0.075 : 0.07, t, theremin ? 0.08 : 0.015, dur, 0.12, 0.5);
    const f = filt('lowpass', theremin ? 2200 : 4200); f.connect(g);
    const o1 = osc(theremin ? 'sine' : 'triangle', hz(n), t, dur, f);
    const o2 = osc(theremin ? 'triangle' : 'sawtooth', hz(n), t, dur, f, 7);
    if (from) for (const o of [o1, o2]) { o.frequency.setValueAtTime(hz(from), t); o.frequency.exponentialRampToValueAtTime(hz(n), t + 0.06); }
    const lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = theremin ? 5 : 6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(hz(n) * (theremin ? 0.02 : 0.012), t + 0.25);
    lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency); lfo.start(t); lfo.stop(t + dur + 0.3);
  }
  function pad(t, notes, dur) {
    const g = voice(0.022, t, 0.6, dur, 0.8, 0.3);
    const f = filt('lowpass', 1100); f.connect(g);
    // langsam auf- und zugehender Filter = "atmender" Weltraumklang
    f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1600, t + dur * 0.5); f.frequency.linearRampToValueAtTime(600, t + dur);
    for (const n of notes) { osc('sawtooth', hz(n), t, dur, f, -9); osc('sawtooth', hz(n), t, dur, f, 9); }
  }
  function kick(t, vol = 0.5) {
    const g = ac.createGain(); g.connect(bus);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    const o = ac.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    o.connect(g); o.start(t); o.stop(t + 0.25);
  }
  function noiseHit(t, type, f, dur, vol, send = 0) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const b = filt(type, f, 1); const g = voice(vol, t, 0.001, dur, 0.02, send);
    s.connect(b); b.connect(g); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  const snare = t => { noiseHit(t, 'bandpass', 1900, 0.12, 0.14, 0.25); const g = voice(0.08, t, 0.001, 0.06, 0.03); osc('triangle', 190, t, 0.08, g); };
  const hat = (t, v = 0.04) => noiseHit(t, 'highpass', 7500, 0.03, v);
  // Alien-Zwitschern
  function chirp(t) {
    const g = voice(0.05, t, 0.02, 0.5, 0.2, 0.7);
    const o = osc('sine', 600, t, 0.7, g);
    const a = 500 + Math.random() * 600, b = 1400 + Math.random() * 1600;
    o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + 0.15);
    o.frequency.exponentialRampToValueAtTime(a * 0.8, t + 0.35); o.frequency.exponentialRampToValueAtTime(b * 1.2, t + 0.5);
  }

  // ------------------------------------------------------------------
  //  Ablauf
  // ------------------------------------------------------------------
  function playStep(tr, s, t, spb) {
    const bar = Math.floor(s / 16), st = s % 16, nb = tr.chords.length;
    const [root, tri] = CH[tr.chords[bar % nb]];
    const low = tr.low ? -12 : 0;
    // Fläche
    if (st === 0) pad(t, tri, spb * 16);
    // Bass
    if (tr.bass === 'long') { if (st === 0 || st === 10) bass(t, root + 12, spb * (st ? 5 : 9)); }
    else {
      const pat = { 0: 0, 3: 0, 6: 12, 8: 0, 11: 0, 14: 12 };
      if (pat[st] !== undefined) bass(t, root + 12 + pat[st] + low, spb * 1.6);
      if (tr.drums === 'hard' && (st === 1 || st === 9)) bass(t, root + 12 + low, spb * 0.8);
    }
    // Arpeggio
    const every = 16 / tr.arp;
    if (st % every === 0) {
      const seq = [0, 1, 2, 1, 3, 2, 1, 2];
      const i = seq[(st / every) % 8], n = i === 3 ? tri[0] + 24 : tri[i] + 12;
      arp(t, n, spb * every, tr.arp === 8 ? 0.035 : 0.04);
    }
    // Melodie
    if (tr.melBars.includes(bar)) {
      const k = (bar - tr.melBars[0]) * 16 + st;
      const idx = tr.mel.findIndex(m => m[0] === k);
      if (idx >= 0) {
        const [, n, len] = tr.mel[idx], prev = idx > 0 ? tr.mel[idx - 1][1] : 0;
        lead(t, n, spb * len, tr.theremin && prev ? prev : 0, tr.theremin);
      }
    }
    // Schlagzeug
    if (tr.drums === 'soft') { if (st === 0) kick(t, 0.28); if (st % 4 === 2) hat(t, 0.02); }
    else {
      if (st % 4 === 0) kick(t, tr.drums === 'hard' ? 0.55 : 0.45);
      if (tr.drums === 'hard' && st === 14) kick(t, 0.35);
      if (st === 4 || st === 12) snare(t);
      if (st % 2 === 1 || tr.drums === 'hard') hat(t, st % 4 === 2 ? 0.05 : 0.025);
    }
    // ab und zu ein Alien-Zwitschern
    if (st === 7 && bar % 2 === 1 && Math.random() < 0.6) chirp(t);
  }

  function tick() {
    if (!ac || !track) return;
    const spb = 60 / track.bpm / 4;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05; // nach Hänger nicht nachholen
    while (nextT < ac.currentTime + 0.2) {
      playStep(track, step, nextT, spb);
      nextT += spb;
      step = (step + 1) % (track.chords.length * 16);
    }
  }

  function init(context, master) {
    if (ac) return;
    ac = context;
    out = ac.createGain(); out.gain.value = on ? MUSIC_VOLUME : 0; out.connect(master);
    bus = ac.createGain(); bus.gain.value = 1;
    const tone = filt('lowpass', 9000); bus.connect(tone); tone.connect(out);
    // Echo für den Weltraum-Hall
    delayIn = ac.createGain(); delayIn.gain.value = 1;
    const d = ac.createDelay(1); d.delayTime.value = 0.36;
    const fb = ac.createGain(); fb.gain.value = 0.42;
    const df = filt('lowpass', 2400);
    delayIn.connect(d); d.connect(df); df.connect(fb); fb.connect(d); df.connect(out);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    timer = setInterval(tick, 25);
  }

  function setVol() { if (out) out.gain.setTargetAtTime(on ? MUSIC_VOLUME * (ducked ? 0.4 : 1) : 0, ac.currentTime, 0.15); }

  return {
    init,
    // name: 'menu' | 'game' | 'boss' | null
    play(name, duck = false) {
      if (duck !== ducked) { ducked = duck; setVol(); }
      if (name === trackName) return;
      trackName = name; track = name ? TRACKS[name] : null;
      step = 0; if (ac) nextT = ac.currentTime + 0.08;
    },
    toggle() { on = !on; setVol(); return on; },
    get on() { return on; },
    set on(v) { on = !!v; setVol(); },
  };
})();
