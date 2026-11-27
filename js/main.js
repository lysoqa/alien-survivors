'use strict';
// Start, Eingabe, Spielstand, Spielschleife.

const INPUT = { mx: W / 2, my: H / 2, ldown: false, rdown: false, keys: new Set() };

// ---------------------------------------------------------------------
//  Spielstand
// ---------------------------------------------------------------------
let SAVE = null;
function defaultSave() { return { gold: 0, meta: {}, muted: false, controls: 'mouse', autofire: false, stats: { runs: 0, wins: 0, kills: 0, bestTime: 0, bestLevel: 0 } }; }
function loadGame() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); SAVE = Object.assign(defaultSave(), s || {}); SAVE.stats = Object.assign(defaultSave().stats, SAVE.stats); }
  catch (e) { SAVE = defaultSave(); }
  SND.muted = SAVE.muted;
  MUSIC.on = SAVE.music !== false;
}
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* egal */ } }

function startGame(hero) {
  newRun(hero);
  SCREEN = 'game';
  INPUT.ldown = false; INPUT.rdown = false;
}

// ---------------------------------------------------------------------
//  Bildschirm
// ---------------------------------------------------------------------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
ctx.imageSmoothingEnabled = false;
let VIEW = { x: 0, y: 0, s: 1 };
function resize() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  const cw = Math.floor(W * s), ch = Math.floor(H * s);
  canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
  canvas.style.left = Math.floor((window.innerWidth - cw) / 2) + 'px';
  canvas.style.top = Math.floor((window.innerHeight - ch) / 2) + 'px';
  VIEW = { x: (window.innerWidth - cw) / 2, y: (window.innerHeight - ch) / 2, s };
}
window.addEventListener('resize', resize);

// ---------------------------------------------------------------------
//  Eingabe
// ---------------------------------------------------------------------
function setMouse(e) { INPUT.mx = (e.clientX - VIEW.x) / VIEW.s; INPUT.my = (e.clientY - VIEW.y) / VIEW.s; }
window.addEventListener('mousemove', setMouse);
window.addEventListener('mousedown', e => {
  SND.init(); setMouse(e);
  if (e.button === 0) {
    if (SCREEN !== 'game' || G.state !== 'play') { uiClick(); return; }
    INPUT.ldown = true;
  } else if (e.button === 2) INPUT.rdown = true;
});
window.addEventListener('mouseup', e => { if (e.button === 0) INPUT.ldown = false; else if (e.button === 2) INPUT.rdown = false; });
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('blur', () => { INPUT.ldown = false; INPUT.rdown = false; INPUT.keys.clear(); if (G && G.state === 'play') G.state = 'pause'; });
window.addEventListener('keydown', e => {
  SND.init();
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  INPUT.keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'KeyM') { SND.toggle(); SAVE.muted = SND.muted; saveGame(); }
  if (e.code === 'KeyN') { MUSIC.toggle(); SAVE.music = MUSIC.on; saveGame(); }
  if (SCREEN !== 'game') { if (e.code === 'Escape' && SCREEN !== 'title') SCREEN = 'title'; return; }
  if (e.code === 'Escape') { if (G.state === 'play') G.state = 'pause'; else if (G.state === 'pause') G.state = 'play'; return; }
  if (G.state === 'choice') { const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code]; if (n !== undefined) chooseUpgrade(n); return; }
  if (G.state !== 'play') return;
  if (e.code === 'Space') { doDash(); return; }
  const map = SAVE.controls === 'wasd'
    ? { Digit1: 'q', Digit2: 'w', Digit3: 'e', Digit4: 'r', Digit5: 't', Numpad1: 'q', Numpad2: 'w', Numpad3: 'e', Numpad4: 'r', Numpad5: 't' }
    : { KeyQ: 'q', KeyW: 'w', KeyE: 'e', KeyR: 'r', KeyT: 't' };
  if (map[e.code]) castSkill(map[e.code]);
});
window.addEventListener('keyup', e => INPUT.keys.delete(e.code));

// ---------------------------------------------------------------------
//  Schleife
// ---------------------------------------------------------------------
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  menuT += dt;
  BUTTONS = [];
  ctx.imageSmoothingEnabled = false;
  if (SCREEN === 'game' && G) {
    update(dt);
    render(ctx);
    if (G.state === 'choice') { if (G.choiceT > 0) G.choiceT -= dt; drawChoice(ctx); }
    else if (G.state === 'pause') drawPause(ctx);
    else if (G.state === 'over') drawOver(ctx);
  } else if (SCREEN === 'hero') drawHeroSelect(ctx, dt);
  else if (SCREEN === 'labor') drawLabor(ctx, dt);
  else if (SCREEN === 'help') drawHelp(ctx, dt);
  else { SCREEN = 'title'; drawTitle(ctx, dt); }
  // passende Musik
  let song = 'menu';
  if (SCREEN === 'game' && G) song = G.state === 'over' ? null : (G.boss && !G.boss.dead) ? 'boss' : 'game';
  MUSIC.play(song, !!(G && SCREEN === 'game' && (G.state === 'pause' || G.state === 'choice')));
  // Mauszeiger in Menüs
  if (!(SCREEN === 'game' && G && G.state === 'play')) {
    const x = Math.round(INPUT.mx), y = Math.round(INPUT.my);
    ctx.fillStyle = DARK; ctx.fillRect(x - 1, y - 1, 3, 9); ctx.fillRect(x - 1, y - 1, 7, 3);
    ctx.fillStyle = LIME; ctx.fillRect(x, y, 1, 7); ctx.fillRect(x, y, 5, 1); ctx.fillRect(x + 1, y + 1, 2, 2);
  }
  requestAnimationFrame(frame);
}

initSprites();
loadGame();
resize();
document.title = 'Alien Survivors ' + GAME_VERSION;
// Testmodus: index.html#boss startet direkt kurz vor dem ersten Boss, unverwundbar
if (location.hash === '#boss') { startGame('kynox'); G.t = 297; G.nextWave = 360; damagePlayer = () => {}; }
requestAnimationFrame(frame);
