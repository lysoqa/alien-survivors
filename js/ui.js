'use strict';
// Menüs (alles auf der Leinwand gezeichnet): Titel, Heldenwahl, Labor, Steuerung,
// Level-Up-Karten, Pause, Spielende.

let SCREEN = 'title';
let BUTTONS = [];
let menuT = 0;

function button(ctx, x, y, w, h, label, onClick, o = {}) {
  const hov = !o.disabled && INPUT.mx >= x && INPUT.mx < x + w && INPUT.my >= y && INPUT.my < y + h;
  drawPanel(ctx, x, y, w, h, { edge: o.disabled ? '#3a1a5a' : hov ? LIME : '#7b3fb8', bg: hov ? 'rgba(60,24,90,0.96)' : 'rgba(30,12,48,0.94)', corners: !o.disabled });
  drawText(ctx, label, x + w / 2, y + Math.floor(h / 2) - (o.s || 1) * 3, o.disabled ? '#6a5a7a' : hov ? LIME : (o.col || '#ffffff'), o.s || 1, 'c');
  if (!o.disabled) BUTTONS.push({ x, y, w, h, onClick });
  return hov;
}
function uiClick() {
  for (let i = BUTTONS.length - 1; i >= 0; i--) {
    const b = BUTTONS[i];
    if (INPUT.mx >= b.x && INPUT.mx < b.x + b.w && INPUT.my >= b.y && INPUT.my < b.y + b.h) { SND.play('click'); b.onClick(); return true; }
  }
  return false;
}

// Hintergrund für Menüs: Boden + herumlaufende Kapuzlinge
const menuImps = [];
function drawMenuBg(ctx, dt) {
  const cx = menuT * 14, cy = menuT * 6;
  drawGround(ctx, cx, cy);
  if (!menuImps.length) for (let i = 0; i < 9; i++) menuImps.push({ x: rnd(0, W), y: rnd(150, H - 10), s: rnd(10, 22), a: rnd(0, 9), f: Math.random() < 0.5 ? 1 : -1 });
  for (const m of menuImps) {
    m.x += m.f * m.s * dt; m.a += dt;
    if (m.x > W + 20) m.x = -20; if (m.x < -20) m.x = W + 20;
  }
  menuImps.sort((a, b) => a.y - b.y);
  for (const m of menuImps) { shadow(ctx, m.x, m.y, 9); drawSprite(ctx, SPR.imp, Math.floor(m.a * 6) % 2, m.x, m.y, m.f, 1); }
  ctx.drawImage(VIGNETTE, 0, 0);
  ctx.fillStyle = 'rgba(14,4,24,0.35)'; ctx.fillRect(0, 0, W, H);
}

function drawLogo(ctx, y) {
  const wob = Math.round(Math.sin(menuT * 2) * 1);
  drawText(ctx, 'ALIEN', W / 2, y + wob, LIME, 6, 'c', '#2a0a48');
  drawText(ctx, 'SURVIVORS', W / 2, y + 48, '#c08af0', 4, 'c', '#14081f');
  // Schleimtropfen unter "ALIEN"
  const tw = textWidth('ALIEN', 6);
  ctx.fillStyle = LIME2;
  for (let i = 0; i < 7; i++) {
    const dx = Math.round(W / 2 - tw / 2 + 6 + hash2(i, 3) * (tw - 12)), dh = 3 + Math.floor((Math.sin(menuT * 1.5 + i) + 1) * 4 * hash2(i, 9));
    ctx.fillRect(dx, y + 42 + wob, 3, dh); ctx.fillStyle = LIME; ctx.fillRect(dx, y + 42 + dh + wob, 3, 2); ctx.fillStyle = LIME2;
  }
}

function drawTitle(ctx, dt) {
  drawMenuBg(ctx, dt);
  drawLogo(ctx, 34);
  // Kynox groß links, Finalform rechts
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, SPR.glowG, 120, 260, 140); glow(ctx, SPR.glowP, 520, 250, 160); ctx.globalCompositeOperation = 'source-over';
  shadow(ctx, 120, 300, 50);
  drawSprite(ctx, SPR.kynox, 0, 120, 300 + Math.round(Math.sin(menuT * 3)), 1, 4);
  shadow(ctx, 525, 300, 70);
  drawSprite(ctx, SPR.final, 0, 525, 300 + Math.round(Math.sin(menuT * 2.4)), -1, 3);
  const bx = W / 2 - 70;
  button(ctx, bx, 150, 140, 26, 'SPIELEN', () => { SCREEN = 'hero'; }, { s: 2 });
  button(ctx, bx, 184, 140, 22, 'LABOR', () => { SCREEN = 'labor'; });
  button(ctx, bx, 212, 140, 22, 'STEUERUNG', () => { SCREEN = 'help'; });
  button(ctx, bx, 240, 68, 22, SND.muted ? 'TON AUS' : 'TON AN', () => { SND.toggle(); SAVE.muted = SND.muted; saveGame(); });
  button(ctx, bx + 72, 240, 68, 22, MUSIC.on ? 'MUSIK AN' : 'MUSIK AUS', () => { MUSIC.toggle(); SAVE.music = MUSIC.on; saveGame(); });
  button(ctx, bx, 268, 140, 22, SAVE.autofire ? 'AUTOSCHUSS: AN' : 'AUTOSCHUSS: AUS', toggleAutofire, { col: SAVE.autofire ? LIME : '#ffffff' });
  drawText(ctx, 'GOLD: ' + SAVE.gold, W / 2, 300, '#ffd84a', 1, 'c');
  if (SAVE.stats.runs) drawText(ctx, 'BESTZEIT ' + fmtTime(SAVE.stats.bestTime) + ' · SIEGE ' + SAVE.stats.wins, W / 2, 312, '#c0a8e0', 1, 'c');
  drawText(ctx, 'V' + GAME_VERSION, W - 6, H - 10, '#6a4a8a', 1, 'r');
}

function drawHeroSelect(ctx, dt) {
  drawMenuBg(ctx, dt);
  drawText(ctx, 'WÄHLE DEINEN HELDEN', W / 2, 14, LIME, 2, 'c');
  // Karte Kynox
  const x = 40, y = 40, w = 380, h = 270;
  drawPanel(ctx, x, y, w, h, { drips: true, edge: LIME2 });
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, SPR.glowG, x + 70, y + 150, 120); ctx.globalCompositeOperation = 'source-over';
  shadow(ctx, x + 70, y + 190, 40);
  drawSprite(ctx, SPR.kynox, Math.floor(menuT * 3) % 2, x + 70, y + 190, 1, 4);
  drawText(ctx, 'KYNOX', x + 70, y + 204, LIME, 2, 'c');
  drawText(ctx, 'DER SCHLEIMBRINGER', x + 70, y + 224, '#c08af0', 1, 'c');
  drawText(ctx, 'LEBEN ' + (HEROES.kynox.hp + (SAVE.meta.hp || 0) * 10), x + 70, y + 240, '#ff8a7a', 1, 'c');
  drawText(ctx, 'NEUE FÄHIGKEITEN BEI', x + 263, y + h - 30, '#ffd84a', 1, 'c');
  drawText(ctx, 'LEVEL 5, 10, 15, 20 UND 25', x + 263, y + h - 18, '#ffd84a', 1, 'c');
  const lines = [
    ['lmb', 'LINKSKLICK', 'Schleim, jeder 3. Blitzkette'],
    ['q', keyLabel('q') + ' · BLACK HOLE', 'Zieht an, Dauerschaden'],
    ['w', keyLabel('w') + ' · SCHLEIMSCHILD', 'Schild, Rest spritzt raus'],
    ['e', keyLabel('e') + ' · ALIEN-TENTAKEL', 'Spuckt Gift, steckt an'],
    ['r', keyLabel('r') + ' · FINALFORM', 'Jeder Schuss Blitzkette'],
    ['t', keyLabel('t') + ' · SCHLEIMSTRAHL', 'Großer Schaden, langsam'],
  ];
  lines.forEach(([ic, a, b], i) => {
    const ly = y + 10 + i * 36;
    ctx.fillStyle = DARK; ctx.fillRect(x + 147, ly - 1, 24, 24); ctx.drawImage(icon(ic), x + 148, ly);
    drawText(ctx, a, x + 178, ly + 2, LIME, 1);
    drawText(ctx, b, x + 178, ly + 13, '#e0d0f0', 1);
  });
  // weitere Helden gesperrt
  for (let i = 0; i < 2; i++) {
    const lx = 440, ly = 40 + i * 92;
    drawPanel(ctx, lx, ly, 160, 82, { edge: '#3a1a5a', corners: false });
    drawText(ctx, '?', lx + 80, ly + 22, '#4a2a68', 4, 'c');
    drawText(ctx, 'BALD', lx + 80, ly + 62, '#6a4a8a', 1, 'c');
  }
  button(ctx, 440, 236, 160, 34, 'LOS!', () => startGame('kynox'), { s: 3 });
  button(ctx, 440, 278, 160, 22, 'ZURÜCK', () => { SCREEN = 'title'; });
}

function drawLabor(ctx, dt) {
  drawMenuBg(ctx, dt);
  drawText(ctx, 'LABOR', W / 2, 12, LIME, 3, 'c');
  drawText(ctx, 'DAUERHAFTE VERBESSERUNGEN · GOLD: ' + SAVE.gold, W / 2, 40, '#ffd84a', 1, 'c');
  META.forEach((m, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 30 + col * 295, y = 56 + row * 64, w = 285, h = 56;
    drawPanel(ctx, x, y, w, h, { corners: false });
    const lv = SAVE.meta[m.id] || 0, maxed = lv >= m.max, cost = maxed ? 0 : m.cost[lv];
    drawText(ctx, m.name, x + 10, y + 9, LIME, 1);
    drawText(ctx, m.desc, x + 10, y + 21, '#e0d0f0', 1);
    for (let k = 0; k < m.max; k++) { ctx.fillStyle = k < lv ? LIME : '#3a1a5a'; ctx.fillRect(x + 10 + k * 9, y + 36, 7, 7); }
    button(ctx, x + w - 92, y + 28, 84, 20, maxed ? 'FERTIG' : cost + ' GOLD', () => {
      SAVE.gold -= cost; SAVE.meta[m.id] = lv + 1; saveGame(); SND.play('level');
    }, { disabled: maxed || SAVE.gold < cost, col: '#ffd84a' });
  });
  button(ctx, W / 2 - 70, H - 32, 140, 22, 'ZURÜCK', () => { SCREEN = 'title'; });
}

function toggleAutofire() { SAVE.autofire = !SAVE.autofire; saveGame(); }
function toggleControls() { SAVE.controls = SAVE.controls === 'wasd' ? 'mouse' : 'wasd'; saveGame(); }

function drawHelp(ctx, dt) {
  drawMenuBg(ctx, dt);
  drawPanel(ctx, 60, 20, W - 120, H - 66, { drips: true });
  drawText(ctx, 'STEUERUNG', W / 2, 34, LIME, 2, 'c');
  const wasd = SAVE.controls === 'wasd';
  const rows = [
    wasd ? ['WASD / PFEILTASTEN', 'Laufen'] : ['RECHTSKLICK (HALTEN)', 'Laufen (zum Mauszeiger)'],
    wasd ? ['RECHTSKLICK (HALTEN)', 'Laufen (zum Mauszeiger)'] : ['PFEILTASTEN', 'Laufen'],
    ['LINKSKLICK (HALTEN)', 'Schleimschuss (oder Autoschuss im Menü)'],
    ['LEERTASTE', 'Dash (' + DASH.cd + ' s Abklingzeit)'],
    wasd ? ['1 2 3 4 5', 'Fähigkeiten (zielen mit der Maus)'] : ['Q W E R T', 'Fähigkeiten (zielen mit der Maus)'],
    ['1 2 3', 'Karte beim Level-Up wählen'],
    ['ESC', 'Pause'],
    ['M / N', 'Ton an/aus / Musik an/aus'],
  ];
  rows.forEach(([a, b], i) => { drawText(ctx, a, 90, 58 + i * 18, LIME, 1); drawText(ctx, b, 270, 58 + i * 18, '#ffffff', 1); });
  button(ctx, W / 2 - 110, 204, 220, 20, wasd ? 'MODUS: WASD + 1-5' : 'MODUS: MAUS + QWERT', toggleControls);
  const tips = wrapText('Zu Beginn hast du nur den Linksklick. Bei Level 5, 10 und 15 wählst du nacheinander Black Hole, Schleimschild oder Tentakel, bei Level 20 kommt die Finalform, bei Level 25 der Schleimstrahl. Jede Minute kommt eine Welle, bei 5:00 und 10:00 ein Boss, bei 15:00 der Endboss. Gold kauft im Labor dauerhafte Verbesserungen.', W - 180, 1);
  tips.forEach((l, i) => drawText(ctx, l, W / 2, 232 + i * 11, '#c0a8e0', 1, 'c'));
  button(ctx, W / 2 - 70, H - 36, 140, 22, 'ZURÜCK', () => { SCREEN = 'title'; });
}

// ---------------------------------------------------------------------
//  Im Spiel
// ---------------------------------------------------------------------
function drawChoice(ctx) {
  ctx.fillStyle = 'rgba(14,4,24,0.7)'; ctx.fillRect(0, 0, W, H);
  drawText(ctx, G.choiceTitle, W / 2, 34, G.choiceTitle === 'LEVEL UP!' ? LIME : '#ffd84a', 4, 'c');
  const n = G.choices.length, cw = 160, chh = 190, gap = 18, x0 = W / 2 - (cw * n + gap * (n - 1)) / 2, y = 90;
  const locked = G.choiceT > 0;
  G.choices.forEach((u, i) => {
    const x = x0 + i * (cw + gap);
    const hov = !locked && INPUT.mx >= x && INPUT.mx < x + cw && INPUT.my >= y && INPUT.my < y + chh;
    drawPanel(ctx, x, y + (hov ? -3 : 0), cw, chh, { edge: hov ? LIME : '#7b3fb8', drips: hov });
    const yy = y + (hov ? -3 : 0);
    ctx.fillStyle = DARK; ctx.fillRect(x + cw / 2 - 24, yy + 16, 48, 48);
    ctx.drawImage(icon(u.icon), x + cw / 2 - 22, yy + 18, 44, 44);
    drawText(ctx, u.unlock ? u.name + ' (' + keyLabel(u.unlock) + ')' : u.name, x + cw / 2, yy + 76, LIME, 1, 'c');
    const lv = G.up[u.id] || 0;
    if (u.max < 99) {
      drawText(ctx, u.unlock ? 'NEUE FÄHIGKEIT!' : lv ? 'STUFE ' + (lv + 1) + '/' + u.max : 'NEU!', x + cw / 2, yy + 90, lv ? '#c08af0' : '#ffd84a', 1, 'c');
      for (let k = 0; k < u.max; k++) { ctx.fillStyle = k < lv ? LIME : k === lv ? '#ffd84a' : '#3a1a5a'; ctx.fillRect(x + cw / 2 - u.max * 4 + k * 8, yy + 102, 6, 4); }
    }
    wrapText(u.desc, cw - 20, 1).forEach((l, j) => drawText(ctx, l, x + cw / 2, yy + 118 + j * 11, '#ffffff', 1, 'c'));
    drawText(ctx, String(i + 1), x + cw / 2, yy + chh - 16, '#6a4a8a', 1, 'c');
    if (!locked) BUTTONS.push({ x, y, w: cw, h: chh, onClick: () => chooseUpgrade(i) });
  });
  if (locked) {
    ctx.fillStyle = 'rgba(14,4,24,0.55)'; ctx.fillRect(x0 - 4, y - 6, cw * n + gap * (n - 1) + 8, chh + 12);
    const bw = 200, f = G.choiceT / LEVELUP_LOCK;
    ctx.fillStyle = DARK; ctx.fillRect(W / 2 - bw / 2 - 1, 73, bw + 2, 6);
    ctx.fillStyle = LIME; ctx.fillRect(W / 2 - bw / 2, 74, Math.round(bw * f), 4);
  }
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(14,4,24,0.75)'; ctx.fillRect(0, 0, W, H);
  drawText(ctx, 'PAUSE', W / 2, 50, LIME, 4, 'c');
  const bx = W / 2 - 80;
  button(ctx, bx, 110, 160, 26, 'WEITER', () => { G.state = 'play'; }, { s: 2 });
  button(ctx, bx, 144, 160, 22, SND.muted ? 'TON: AUS' : 'TON: AN', () => { SND.toggle(); SAVE.muted = SND.muted; saveGame(); });
  button(ctx, bx, 172, 160, 22, MUSIC.on ? 'MUSIK: AN' : 'MUSIK: AUS', () => { MUSIC.toggle(); SAVE.music = MUSIC.on; saveGame(); });
  button(ctx, bx, 200, 160, 22, SAVE.controls === 'wasd' ? 'STEUERUNG: WASD' : 'STEUERUNG: MAUS', toggleControls);
  button(ctx, bx, 228, 160, 22, SAVE.autofire ? 'AUTOSCHUSS: AN' : 'AUTOSCHUSS: AUS', toggleAutofire);
  button(ctx, bx, 256, 160, 22, 'AUFGEBEN', () => { endRun(false); });
  // Übersicht der Verbesserungen
  const ups = Object.keys(G.up).map(id => [UPGRADES.find(u => u.id === id) || FALLBACK_UPGRADES.find(u => u.id === id), G.up[id]]).filter(a => a[0] && a[0].max < 99);
  ups.forEach(([u, lv], i) => {
    const x = 20 + (i % 8) * 76, y = 290 + Math.floor(i / 8) * 30;
    ctx.fillStyle = DARK; ctx.fillRect(x - 1, y - 1, 24, 24); ctx.drawImage(icon(u.icon), x, y);
    drawText(ctx, lv + '/' + u.max, x + 27, y + 8, LIME, 1);
  });
}

function drawOver(ctx) {
  ctx.fillStyle = 'rgba(14,4,24,0.8)'; ctx.fillRect(0, 0, W, H);
  drawText(ctx, G.won ? 'SIEG!' : 'BESIEGT', W / 2, 40, G.won ? LIME : '#ff5a4a', 5, 'c');
  drawPanel(ctx, W / 2 - 120, 100, 240, 120, { drips: G.won });
  const rows = [['ZEIT', fmtTime(G.t)], ['LEVEL', String(G.level)], ['BESIEGT', String(G.kills)], ['SCHADEN', String(Math.round(G.dmgDealt))], ['GOLD', '+' + G.goldTotal]];
  rows.forEach(([a, b], i) => { drawText(ctx, a, W / 2 - 100, 114 + i * 19, '#c0a8e0', 1); drawText(ctx, b, W / 2 + 100, 114 + i * 19, i === 4 ? '#ffd84a' : '#ffffff', 1, 'r'); });
  button(ctx, W / 2 - 150, 240, 140, 26, 'NOCHMAL', () => startGame(G.hero), { s: 2 });
  button(ctx, W / 2 + 10, 240, 140, 26, 'MENÜ', () => { G = null; SCREEN = 'title'; }, { s: 2 });
}
