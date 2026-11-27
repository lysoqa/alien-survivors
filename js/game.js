'use strict';
// Spiel-Logik: Held, Fähigkeiten, Gegner, Geschosse, Beute, Wellen.

let G = null;      // aktueller Lauf
let P = null;      // Spielfigur
const cam = { x: 0, y: 0, shake: 0 };

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
function mouseWorld() { return { x: cam.x + INPUT.mx - W / 2, y: cam.y + INPUT.my - H / 2 }; }

// ---------------------------------------------------------------------
//  Lauf starten
// ---------------------------------------------------------------------
function newRun(heroId) {
  const hero = HEROES[heroId];
  G = {
    hero: heroId, t: 0, kills: 0, gold: 0, level: 1, xp: 0, xpNeed: XP_NEED(1),
    enemies: [], shots: [], eshots: [], parts: [], nums: [], gems: [], pickups: [],
    holes: [], tents: [], chains: [], rings: [], splats: [], toasts: [],
    up: {}, pendingLevels: 0, chestPending: 0, choices: null, choiceTitle: '',
    state: 'play', bossIdx: 0, spawnAcc: 0, nextWave: WAVE_EVENT_EVERY,
    boss: null, won: false, dmgDealt: 0,
  };
  P = {
    x: 0, y: 0, r: hero.radius, hp: 0, maxHp: 0, face: 1, walkT: 0, moving: false,
    tx: null, ty: null, flash: 0, hurtT: 0, iframes: 0,
    cds: { lmb: 0, q: 0, w: 0, e: 0, r: 0, t: 0, dash: 0 }, dash: null, dirX: 1, dirY: 0, shotCount: 0, hand: 0, handT: 0,
    shield: null, final: 0, beam: null, aim: 0, unlocked: { lmb: true },
    mod: {
      dmg: 1, lmbDmg: 1, atkSpd: 1, cdr: 1 - (SAVE.meta.cdr || 0) * 0.04, chainJumps: 0, chainFactor: 0,
      bhRadius: 1, bhDur: 0, bhDmg: 1, bhPull: 1, shield: 1, splashes: 0,
      tentRate: 1, poison: 1, tentCount: 1, finalDur: 0, finalCd: 0,
      beamDmg: 1, beamDur: 0, maxHp: 0, speed: 1, magnet: 1, regen: 0, armor: 0,
    },
  };
  recalcStats();
  P.hp = P.maxHp;
  cam.x = 0; cam.y = 0;
  toast('ÜBERLEBE!', LIME);
}

function recalcStats() {
  const h = HEROES[G.hero], m = P.mod, meta = SAVE.meta;
  const oldMax = P.maxHp;
  P.maxHp = h.hp + (meta.hp || 0) * 10 + m.maxHp;
  if (oldMax) P.hp += Math.max(0, P.maxHp - oldMax);
  P.speed = h.speed * (m.speed + (meta.speed || 0) * 0.04);
  P.magnet = h.magnet * (m.magnet + (meta.magnet || 0) * 0.15);
  P.armor = h.armor + m.armor;
  P.regen = h.regen + m.regen;
  P.dmgMult = m.dmg + (meta.dmg || 0) * 0.05;
  P.xpMult = 1 + (meta.xp || 0) * 0.08;
  P.goldMult = 1 + (meta.gold || 0) * 0.15;
}

function toast(txt, col = '#fff', time = 2.2, big = true) { G.toasts.push({ txt, col, t: time, max: time, big }); }

// ---------------------------------------------------------------------
//  Raster für schnelle Nachbarsuche
// ---------------------------------------------------------------------
const CELL = 32;
let GRID = new Map();
function buildGrid() {
  GRID = new Map();
  for (const e of G.enemies) {
    if (e.dead) continue;
    const k = Math.floor(e.x / CELL) + ',' + Math.floor(e.y / CELL);
    let a = GRID.get(k); if (!a) GRID.set(k, a = []); a.push(e);
  }
}
function forNear(x, y, r, cb) {
  const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL);
  const y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
    const a = GRID.get(cx + ',' + cy); if (!a) continue;
    for (const e of a) if (!e.dead) cb(e);
  }
}
function nearestEnemy(x, y, maxR, filter) {
  let best = null, bd = maxR * maxR;
  for (const e of G.enemies) {
    if (e.dead || (filter && !filter(e))) continue;
    const d = dist2(x, y, e.x, e.y);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

// ---------------------------------------------------------------------
//  Effekte
// ---------------------------------------------------------------------
function burst(x, y, n, col, spd = 60, life = 0.5, size = 2, grav = 0) {
  if (G.parts.length > 1400) n = Math.min(n, 2);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = spd * (0.3 + Math.random() * 0.7);
    G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: life * (0.6 + Math.random() * 0.4), max: life, col, size, grav });
  }
}
function dmgNum(x, y, v, col = '#fff') {
  if (G.nums.length > 160) G.nums.shift();
  G.nums.push({ x: x + rnd(-4, 4), y: y - 6, txt: String(Math.round(v)), col, t: 0.7 });
}
function ring(x, y, maxR, col, t = 0.35) { G.rings.push({ x, y, r: 2, maxR, col, t, max: t }); }

// ---------------------------------------------------------------------
//  Schaden
// ---------------------------------------------------------------------
function hitEnemy(e, dmg, o = {}) {
  if (e.dead) return;
  dmg = Math.max(1, dmg);
  G.dmgDealt += Math.min(dmg, e.hp); e.hp -= dmg;
  e.flash = 0.08;
  if (o.kx !== undefined && !e.boss) { const k = 1 - (e.def.heavy || 0); e.kx += o.kx * k; e.ky += o.ky * k; }
  if (!o.noNum) dmgNum(e.x, e.y - e.r, dmg, o.col || '#ffffff');
  if (!o.silent) SND.play('hit');
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true; G.kills++;
  SND.play('die');
  burst(e.x, e.y, e.boss ? 60 : 8, e.boss ? '#ff4a3a' : '#d9453b', e.boss ? 140 : 70, 0.5, 2);
  burst(e.x, e.y, 4, '#5c0d1c', 40, 0.6, 1);
  dropGem(e.x, e.y, e.xp);
  if (Math.random() < (e.def.gold || 0) * P.goldMult) G.pickups.push({ kind: 'coin', x: e.x + rnd(-4, 4), y: e.y + rnd(-4, 4), v: e.boss ? 0 : 1 });
  if (Math.random() < DROPS.heart) G.pickups.push({ kind: 'heart', x: e.x, y: e.y });
  if (Math.random() < DROPS.magnet) G.pickups.push({ kind: 'magnet', x: e.x, y: e.y });
  if (e.elite || e.boss) G.pickups.push({ kind: 'chest', x: e.x, y: e.y, gold: e.boss ? 60 : 15 });
  if (e.boss) {
    cam.shake = 0.6;
    for (let i = 0; i < 12; i++) dropGem(e.x + rnd(-30, 30), e.y + rnd(-30, 30), 10);
    if (G.boss === e) G.boss = null;
    if (e.final) { G.won = true; G.winT = 2.5; toast('SIEG!', LIME, 2.5); }
  }
}
function dropGem(x, y, v) {
  if (G.gems.length > 450) { const g = G.gems[Math.floor(Math.random() * G.gems.length)]; g.v += v; return; }
  G.gems.push({ x, y, v, pull: false, sp: 0 });
}

function damagePlayer(amount, srcX, srcY) {
  if (G.state !== 'play' || P.iframes > 0 || P.dash || G.won) return;
  amount = Math.max(1, amount - P.armor);
  if (P.shield) {
    const ab = Math.min(P.shield.amt, amount);
    P.shield.amt -= ab; amount -= ab;
    burst(P.x, P.y - 8, 4, LIME, 60, 0.3, 2);
    if (P.shield.amt <= 0) { // Schild ganz verbraucht -> kein Spritzer
      ring(P.x, P.y - 8, 26, LIME2, 0.3); burst(P.x, P.y - 8, 20, LIME2, 90, 0.5, 2);
      P.shield = null; SND.play('splash');
    }
    if (amount <= 0) return;
  }
  P.hp -= amount; P.flash = 0.12; P.hurtT = 0.25;
  dmgNum(P.x, P.y - 22, amount, '#ff5a4a');
  SND.play('hurt');
  cam.shake = Math.max(cam.shake, 0.15);
  if (P.hp <= 0) {
    P.hp = 0; endRun(false);
  }
}

// ---------------------------------------------------------------------
//  Gegner erzeugen
// ---------------------------------------------------------------------
function minutes() { return G.t / 60; }
function spawnEnemy(type, x, y, o = {}) {
  const d = ENEMIES[type];
  const min = minutes();
  const hpS = d.boss ? 1 : 1 + HP_SCALE_PER_MIN * min;
  const dmS = 1 + DMG_SCALE_PER_MIN * min;
  const elite = !d.boss && !o.noElite && Math.random() < ELITE.chance;
  const hp = d.hp * hpS * (o.hpMult || 1) * (elite ? ELITE.hpMult : 1);
  const e = {
    type, def: d, x, y, hp, maxHp: hp, speed: d.speed * rnd(0.9, 1.1), dmg: d.dmg * dmS * (elite ? ELITE.dmgMult : 1),
    r: d.r * (elite ? ELITE.scale : 1), xp: d.xp * (elite ? ELITE.xpMult : 1),
    kx: 0, ky: 0, flash: 0, hitCd: 0, face: 1, anim: Math.random() * 10, poison: null,
    elite, boss: !!d.boss, final: !!o.final, scale: d.boss ? 2 : elite ? ELITE.scale : 1,
    shootT: d.ranged ? rnd(1, d.ranged.cd) : 0, bossT: 3, bossState: 'walk', stateT: 0, chargeA: 0,
    wob: Math.random() * 6,
  };
  G.enemies.push(e);
  return e;
}
function spawnPos(extra = 0) {
  const a = Math.random() * Math.PI * 2, r = Math.hypot(W / 2, H / 2) + 20 + extra;
  return { x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r };
}
function pickMix(mix) {
  let sum = 0; for (const k in mix) sum += mix[k];
  let r = Math.random() * sum;
  for (const k in mix) { r -= mix[k]; if (r <= 0) return k; }
  return Object.keys(mix)[0];
}
function currentWave() { let w = WAVES[0]; for (const x of WAVES) if (G.t >= x.t) w = x; return w; }

function updateSpawns(dt) {
  const w = currentWave();
  const alive = G.enemies.length;
  G.spawnAcc += w.rate * dt;
  while (G.spawnAcc >= 1) {
    G.spawnAcc -= 1;
    if (alive >= w.max) continue;
    const p = spawnPos(); spawnEnemy(pickMix(w.mix), p.x, p.y);
  }
  // Ring-Welle jede Minute
  if (G.t >= G.nextWave && G.t < RUN_LENGTH) {
    G.nextWave += WAVE_EVENT_EVERY;
    const n = WAVE_EVENT_SIZE(Math.floor(minutes())), type = minutes() > 4 ? 'runner' : minutes() > 1.5 ? 'bat' : 'imp';
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      spawnEnemy(type, P.x + Math.cos(a) * 250, P.y + Math.sin(a) * 250, { noElite: true });
    }
    toast('WELLE!', '#ff6a4a', 1.6); SND.play('wave');
  }
  // Bosse
  const b = BOSSES[G.bossIdx];
  if (b && G.t >= b.t) {
    G.bossIdx++;
    const p = spawnPos(-60);
    const e = spawnEnemy(b.id, p.x, p.y, { hpMult: b.hpMult, final: b.final });
    G.boss = e;
    toast(e.def.name.toUpperCase() + ' ERSCHEINT!', '#ff5a4a', 3);
    SND.play('boss'); cam.shake = 0.5;
  }
}

// ---------------------------------------------------------------------
//  Fähigkeiten
// ---------------------------------------------------------------------
function handPos(h) {
  const a = P.aim, side = h ? 1 : -1;
  const sc = P.final > 0 ? FINAL_SCALE * 0.75 : 1;
  return { x: P.x + Math.cos(a) * 9 * sc - Math.sin(a) * 4 * side, y: P.y - 9 * sc + Math.sin(a) * 6 * sc + Math.cos(a) * 3 * side };
}
function lmbDamage() { return SKILLS.lmb.dmg * P.mod.lmbDmg * P.dmgMult; }

function fireLmb() {
  const S = SKILLS.lmb, mw = mouseWorld();
  P.aim = Math.atan2(mw.y - (P.y - 9), mw.x - P.x);
  P.face = Math.cos(P.aim) >= 0 ? 1 : -1;
  P.hand ^= 1; P.handT = 0.12;
  const fin = P.final > 0;
  P.cds.lmb = (fin ? SKILLS.r.rate : S.cd) * P.mod.atkSpd;
  P.shotCount++;
  const hp = handPos(P.hand);
  // jeder 3. Schuss (in der Finalform jeder Schuss) wird zur Blitzkette
  if ((fin || P.shotCount % S.chainEvery === 0) && chainLightning(hp)) return;
  G.shots.push({ kind: 'slime', x: hp.x, y: hp.y, vx: Math.cos(P.aim) * S.speed, vy: Math.sin(P.aim) * S.speed,
                 dmg: lmbDamage(), life: S.range / S.speed, r: 4 });
  burst(hp.x, hp.y, 3, LIME, 40, 0.2, 1);
  SND.play('shoot');
}

// Blitzschleim-Kette: sofort, Hauptziel normaler Schaden, danach weniger.
function chainLightning(from) {
  const S = SKILLS.lmb, mw = mouseWorld();
  const first = nearestEnemy(mw.x, mw.y, 140, e => dist2(e.x, e.y, P.x, P.y) < S.chainFirstRange * S.chainFirstRange)
             || nearestEnemy(P.x, P.y, S.chainFirstRange * 0.7);
  if (!first) return false;
  const pts = [{ x: from.x, y: from.y }];
  const hitSet = new Set();
  let cur = first;
  const base = lmbDamage(), jumps = S.chainJumps + P.mod.chainJumps, fac = S.chainFactor + P.mod.chainFactor;
  for (let i = 0; i <= jumps && cur; i++) {
    hitSet.add(cur);
    pts.push({ x: cur.x, y: cur.y - cur.r });
    hitEnemy(cur, i === 0 ? base : base * fac, { col: i === 0 ? '#ffffff' : LIME, silent: true });
    burst(cur.x, cur.y - cur.r, 6, LIME, 70, 0.3, 1);
    const c = cur;
    cur = nearestEnemy(c.x, c.y, S.chainRange, e => !hitSet.has(e));
  }
  G.chains.push({ pts, t: 0.18, max: 0.18 });
  SND.play('chain');
  return true;
}

// Tastenname für die Anzeige (WASD-Modus: Fähigkeiten auf 1-5)
function keyLabel(k) {
  if (k === 'lmb') return 'LMB';
  return SAVE.controls === 'wasd' ? String(SKILL_ORDER.indexOf(k)) : k.toUpperCase();
}
function doDash() {
  if (G.state !== 'play' || P.beam || P.dash || P.cds.dash > 0) return;
  let dx = P.dirX, dy = P.dirY;
  if (!P.moving) { // im Stehen: Richtung Mauszeiger (steht er auf Kynox: Blickrichtung)
    const mw = mouseWorld(); dx = mw.x - P.x; dy = mw.y - (P.y - 9); const d = Math.hypot(dx, dy);
    if (d < 4) { dx = P.face; dy = 0; } else { dx /= d; dy /= d; }
  }
  P.dash = { t: DASH.time, vx: dx * DASH.dist / DASH.time, vy: dy * DASH.dist / DASH.time };
  P.tx = null; P.cds.dash = DASH.cd;
  if (Math.abs(dx) > 0.1) P.face = dx > 0 ? 1 : -1;
  burst(P.x, P.y - 8, 10, LIME, 70, 0.35, 2);
  SND.play('dash');
}
function skillLocked(k) {
  if (!P.unlocked[k]) return true;
  if (P.beam) return true;
  if (P.final > 0 && k !== 'lmb') return true;
  return false;
}
function skillCd(k) {
  const s = SKILLS[k];
  if (k === 'r') return Math.max(10, s.cd - P.mod.finalCd) * P.mod.cdr;
  return s.cd * P.mod.cdr;
}
function castSkill(k) {
  if (G.state !== 'play' || skillLocked(k) || P.cds[k] > 0) return;
  const mw = mouseWorld();
  P.aim = Math.atan2(mw.y - (P.y - 9), mw.x - P.x);
  P.face = Math.cos(P.aim) >= 0 ? 1 : -1;
  P.cds[k] = skillCd(k);
  if (k === 'q') {
    const S = SKILLS.q;
    let dx = mw.x - P.x, dy = mw.y - P.y; const d = Math.hypot(dx, dy) || 1;
    const dd = Math.min(d, S.maxDist);
    G.holes.push({ x: P.x, y: P.y - 8, tx: P.x + dx / d * dd, ty: P.y + dy / d * dd, phase: 'fly', t: 0,
                   dur: S.dur + P.mod.bhDur, rad: S.radius * P.mod.bhRadius, tick: 0, rot: 0 });
    SND.play('hole');
  } else if (k === 'w') {
    const S = SKILLS.w, amt = P.maxHp * S.shield * P.mod.shield;
    P.shield = { amt, max: amt, t: S.dur };
    ring(P.x, P.y - 8, 24, LIME, 0.3);
    SND.play('shield');
  } else if (k === 'e') {
    const S = SKILLS.e, n = P.mod.tentCount;
    for (let i = 0; i < n; i++) {
      const side = n === 1 ? 0 : (i ? 1 : -1);
      const a = P.aim + side * 0.9;
      const x = P.x + Math.cos(a) * S.offset, y = P.y + Math.sin(a) * S.offset * 0.7;
      G.tents.push({ x, y, t: S.dur, max: S.dur, fireT: 0.4 + i * 0.3, grow: 0, sway: Math.random() * 6, shootAnim: 0 });
      burst(x, y, 14, '#7b3fb8', 60, 0.5, 2);
    }
    SND.play('tent');
  } else if (k === 'r') {
    P.final = SKILLS.r.dur + P.mod.finalDur;
    P.cds.lmb = 0;
    ring(P.x, P.y - 12, 90, LIME, 0.5); ring(P.x, P.y - 12, 60, PURP, 0.4);
    burst(P.x, P.y - 12, 40, LIME, 150, 0.7, 2);
    cam.shake = 0.35;
    toast('FINALFORM!', LIME, 1.4);
    SND.play('final');
  } else if (k === 't') {
    P.beam = { t: SKILLS.t.dur + P.mod.beamDur, tick: 0, len: 0 };
    SND.play('beam');
  }
}

function shieldExpire() {
  const S = SKILLS.w, sh = P.shield; P.shield = null;
  const n = S.splashes + P.mod.splashes;
  const dmg = S.splashDmg * (0.6 + 0.8 * sh.amt / sh.max) * P.dmgMult;
  const targets = [];
  for (const e of G.enemies) if (!e.dead && dist2(e.x, e.y, P.x, P.y) < S.splashRange * S.splashRange) targets.push(e);
  targets.sort((a, b) => dist2(a.x, a.y, P.x, P.y) - dist2(b.x, b.y, P.x, P.y));
  for (let i = 0; i < n; i++) {
    const tgt = targets.length ? targets[i % targets.length] : null;
    const a = tgt ? Math.atan2(tgt.y - P.y, tgt.x - P.x) + rnd(-0.1, 0.1) : i / n * Math.PI * 2;
    G.shots.push({ kind: 'splash', x: P.x, y: P.y - 8, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, dmg, life: 1.2, r: 4, target: tgt });
  }
  ring(P.x, P.y - 8, 40, LIME, 0.35); burst(P.x, P.y - 8, 24, LIME, 120, 0.5, 2);
  SND.play('splash');
}

function poisonEnemy(e, mult = 1) {
  const S = SKILLS.e;
  const dps = S.poisonDps * P.mod.poison * P.dmgMult;
  if (e.poison) { e.poison.t = Math.max(e.poison.t, S.poisonDur * mult); e.poison.dps = Math.max(e.poison.dps, dps); }
  else e.poison = { t: S.poisonDur * mult, dps, acc: 0, spread: S.spreadEvery };
}

// ---------------------------------------------------------------------
//  Update
// ---------------------------------------------------------------------
function update(dt) {
  if (G.state !== 'play') return;
  G.t += dt;
  if (G.winT) { G.winT -= dt; if (G.winT <= 0) { endRun(true); return; } }
  if (!G.won) updateSpawns(dt);
  updatePlayer(dt);
  buildGrid();
  updateEnemies(dt);
  updateShots(dt);
  updateHoles(dt);
  updateTents(dt);
  updateBeam(dt);
  updatePickups(dt);
  updateFx(dt);
  if (G.enemies.some(e => e.dead)) G.enemies = G.enemies.filter(e => !e.dead);
  if (G.state === 'play') checkLevelUp();
}

function updatePlayer(dt) {
  const m = P.mod;
  for (const k in P.cds) if (P.cds[k] > 0) P.cds[k] = Math.max(0, P.cds[k] - dt);
  P.flash = Math.max(0, P.flash - dt); P.hurtT = Math.max(0, P.hurtT - dt);
  P.iframes = Math.max(0, P.iframes - dt); P.handT = Math.max(0, P.handT - dt);
  if (P.hp < P.maxHp && P.regen > 0) P.hp = Math.min(P.maxHp, P.hp + P.regen * dt);

  // Bewegung: Pfeiltasten oder Rechtsklick (halten = folgen)
  let dx = 0, dy = 0;
  if (INPUT.keys.has('ArrowLeft')) dx--; if (INPUT.keys.has('ArrowRight')) dx++;
  if (SAVE.controls === 'wasd') {
    if (INPUT.keys.has('KeyA')) dx--; if (INPUT.keys.has('KeyD')) dx++;
    if (INPUT.keys.has('KeyW')) dy--; if (INPUT.keys.has('KeyS')) dy++;
  }
  if (INPUT.keys.has('ArrowUp')) dy--; if (INPUT.keys.has('ArrowDown')) dy++;
  if (dx || dy) { P.tx = null; }
  else {
    if (INPUT.rdown) { const mw = mouseWorld(); P.tx = mw.x; P.ty = mw.y; }
    if (P.tx !== null) {
      const ddx = P.tx - P.x, ddy = P.ty - P.y, d = Math.hypot(ddx, ddy);
      if (d < 3) P.tx = null; else { dx = ddx / d; dy = ddy / d; }
    }
  }
  const len = Math.hypot(dx, dy);
  let spd = P.speed;
  if (P.beam) spd *= SKILLS.t.moveMult;
  if (P.final > 0) spd *= SKILLS.r.speedMult;
  P.moving = len > 0;
  if (len > 0) {
    P.x += dx / len * spd * dt; P.y += dy / len * spd * dt; P.walkT += dt;
    P.dirX = dx / len; P.dirY = dy / len;
    if (!INPUT.ldown && !SAVE.autofire && !P.beam) P.face = dx > 0 ? 1 : dx < 0 ? -1 : P.face;
  }
  // Dash
  if (P.dash) {
    P.x += P.dash.vx * dt; P.y += P.dash.vy * dt; P.dash.t -= dt;
    G.parts.push({ x: P.x + rnd(-4, 4), y: P.y - rnd(2, 16), vx: -P.dash.vx * 0.1, vy: -P.dash.vy * 0.1, t: 0.3, max: 0.3, col: Math.random() < 0.5 ? LIME : '#9a5ad0', size: 2, grav: 0 });
    if (P.dash.t <= 0) P.dash = null;
  }

  // Angriff (Linksklick halten oder Autoschuss)
  if ((INPUT.ldown || SAVE.autofire) && !P.beam && P.cds.lmb <= 0) fireLmb();

  // Schild
  if (P.shield) { P.shield.t -= dt; if (P.shield.t <= 0) shieldExpire(); }
  // Finalform
  if (P.final > 0) {
    P.final -= dt;
    if (Math.random() < 0.5) burst(P.x + rnd(-12, 12), P.y - rnd(0, 30), 1, LIME, 20, 0.5, 1);
    if (P.final <= 0) { P.final = 0; ring(P.x, P.y - 10, 40, PURP, 0.3); burst(P.x, P.y - 10, 20, PURP, 80, 0.5, 2); }
  }
}

function updateEnemies(dt) {
  for (const e of G.enemies) {
    if (e.dead) continue;
    e.flash = Math.max(0, e.flash - dt); e.hitCd = Math.max(0, e.hitCd - dt);
    e.anim += dt;
    let dx = P.x - e.x, dy = P.y - e.y; const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    let vx = 0, vy = 0, sp = e.speed;
    if (e.poison) sp *= 0.85;
    if (e.boss) { bossAI(e, dt, dx, dy, d); vx = e.vx || 0; vy = e.vy || 0; }
    else if (e.def.ranged) {
      const R = e.def.ranged;
      if (d > R.range) { vx = dx * sp; vy = dy * sp; }
      else if (d < R.range * 0.6) { vx = -dx * sp * 0.6; vy = -dy * sp * 0.6; }
      e.shootT -= dt;
      if (e.shootT <= 0 && d < R.range * 1.2) {
        e.shootT = R.cd;
        G.eshots.push({ x: e.x, y: e.y - 8, vx: dx * R.speed, vy: dy * R.speed, dmg: R.dmg * (1 + DMG_SCALE_PER_MIN * minutes()), life: 3, r: 3 });
      }
    } else {
      vx = dx * sp; vy = dy * sp;
      if (e.def.wobble) { e.wob += dt * 5; vx += -dy * Math.sin(e.wob) * sp * 0.6; vy += dx * Math.sin(e.wob) * sp * 0.6; }
    }
    // Rückstoß
    e.x += (vx + e.kx) * dt; e.y += (vy + e.ky) * dt;
    const kd = Math.pow(0.0005, dt); e.kx *= kd; e.ky *= kd;
    if (Math.abs(vx) > 1) e.face = vx > 0 ? 1 : -1;
    // Gegner schieben sich auseinander
    forNear(e.x, e.y, e.r + 12, o => {
      if (o === e) return;
      const ox = e.x - o.x, oy = e.y - o.y, rr = e.r + o.r, dd = ox * ox + oy * oy;
      if (dd < rr * rr && dd > 0.01) {
        const dl = Math.sqrt(dd), push = (rr - dl) * 0.5;
        const wE = e.boss ? 0.1 : 1, wO = o.boss ? 0.1 : 1;
        e.x += ox / dl * push * wE; e.y += oy / dl * push * wE;
        o.x -= ox / dl * push * wO; o.y -= oy / dl * push * wO;
      }
    });
    // Berührung = Schaden
    if (d < e.r + P.r + 2 && e.hitCd <= 0) { e.hitCd = 0.8; damagePlayer(e.dmg, e.x, e.y); }
    // Gift
    if (e.poison) {
      const p = e.poison; p.t -= dt; p.acc += dt; p.spread -= dt;
      if (p.acc >= 0.5) { p.acc -= 0.5; hitEnemy(e, p.dps * 0.5, { col: LIME2, silent: true }); }
      if (!e.dead && p.spread <= 0) {
        p.spread = SKILLS.e.spreadEvery;
        const n = nearestEnemy(e.x, e.y, SKILLS.e.spreadRadius, o => !o.poison && o !== e);
        if (n) { poisonEnemy(n, 0.8); burst(n.x, n.y - 6, 4, LIME2, 30, 0.4, 1); }
      }
      if (p.t <= 0) e.poison = null;
    }
    // zu weit weg -> neu vor dem Spieler platzieren
    if (!e.boss && d > 620) { const p = spawnPos(); e.x = p.x; e.y = p.y; }
  }
}

function bossAI(e, dt, dx, dy, d) {
  e.stateT -= dt;
  const sp = e.speed;
  if (e.bossState === 'walk') {
    e.vx = dx * sp; e.vy = dy * sp;
    e.bossT -= dt;
    if (e.bossT <= 0) {
      const r = Math.random();
      if (r < 0.4) { e.bossState = 'tele'; e.stateT = 0.8; e.chargeA = Math.atan2(dy, dx); }
      else if (r < 0.75) { bossRing(e); e.bossT = 3.5; }
      else { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; spawnEnemy('imp', e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 30, { noElite: true }); } burst(e.x, e.y, 30, '#d9453b', 90, 0.6, 2); e.bossT = 3.5; }
      if (e.bossState === 'walk') e.bossT = e.type === 'boss2' ? 2.6 : 3.5;
    }
  } else if (e.bossState === 'tele') {
    e.vx = 0; e.vy = 0;
    if (e.stateT <= 0) { e.bossState = 'charge'; e.stateT = 0.9; SND.play('hurt'); }
  } else if (e.bossState === 'charge') {
    e.vx = Math.cos(e.chargeA) * sp * 6; e.vy = Math.sin(e.chargeA) * sp * 6;
    if (Math.random() < 0.6) burst(e.x, e.y, 1, '#ff4a3a', 30, 0.4, 2);
    if (e.stateT <= 0) { e.bossState = 'walk'; e.bossT = 3; if (e.type === 'boss2') bossRing(e); }
  }
}
function bossRing(e) {
  const n = e.type === 'boss2' ? 20 : 14, off = Math.random();
  for (let i = 0; i < n; i++) {
    const a = (i + off) / n * Math.PI * 2;
    G.eshots.push({ x: e.x, y: e.y - 16, vx: Math.cos(a) * 85, vy: Math.sin(a) * 85, dmg: e.dmg * 0.6, life: 4, r: 4 });
  }
  ring(e.x, e.y - 16, 40, '#ff4a3a', 0.4);
}

function updateShots(dt) {
  for (const s of G.shots) {
    s.life -= dt;
    if ((s.kind === 'fbolt' || s.kind === 'splash') && s.target && !s.target.dead) { // zielsuchend
      const a = Math.atan2(s.target.y - s.target.r - s.y, s.target.x - s.x), sp = Math.hypot(s.vx, s.vy);
      const cur = Math.atan2(s.vy, s.vx);
      let da = a - cur; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      const na = cur + clamp(da, -10 * dt, 10 * dt);
      s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp;
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (Math.random() < 0.6) G.parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, t: 0.18, max: 0.18, col: s.kind === 'spit' ? LIME2 : LIME, size: 2, grav: 0 });
    let hit = null;
    forNear(s.x, s.y, s.r + 24, e => {
      if (hit) return;
      const ey = e.y - e.r * 0.8 * e.scale;
      if (dist2(s.x, s.y, e.x, ey) < (s.r + e.r * e.scale) * (s.r + e.r * e.scale)) hit = e;
    });
    if (hit) {
      const sp = Math.hypot(s.vx, s.vy) || 1;
      hitEnemy(hit, s.dmg, { kx: s.vx / sp * 70, ky: s.vy / sp * 70, col: s.kind === 'spit' ? LIME2 : '#ffffff' });
      if (s.kind === 'spit') poisonEnemy(hit);
      burst(s.x, s.y, 5, s.kind === 'spit' ? LIME2 : LIME, 60, 0.3, 2);
      G.splats.push({ x: hit.x + rnd(-4, 4), y: hit.y + rnd(-2, 2), t: 3, s: rnd(2, 4) });
      s.life = 0;
    }
  }
  G.shots = G.shots.filter(s => s.life > 0);

  for (const s of G.eshots) {
    s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
    if (dist2(s.x, s.y, P.x, P.y - 8) < (s.r + P.r + 2) * (s.r + P.r + 2)) { damagePlayer(s.dmg); s.life = 0; burst(s.x, s.y, 6, '#ff6a3a', 50, 0.3, 2); }
  }
  G.eshots = G.eshots.filter(s => s.life > 0);
}

function updateHoles(dt) {
  const S = SKILLS.q;
  for (const h of G.holes) {
    h.rot += dt * 6;
    if (h.phase === 'fly') {
      const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy), st = S.flySpeed * dt;
      if (d <= st) { h.x = h.tx; h.y = h.ty; h.phase = 'on'; h.t = h.dur; ring(h.x, h.y, h.rad, PURP, 0.4); }
      else { h.x += dx / d * st; h.y += dy / d * st; }
      continue;
    }
    h.t -= dt; h.tick -= dt;
    const pullR = h.rad * 1.5, pull = S.pull * P.mod.bhPull;
    const doTick = h.tick <= 0; if (doTick) h.tick = S.tick;
    forNear(h.x, h.y, pullR + 20, e => {
      const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy);
      if (d > pullR + e.r) return;
      if (!e.boss && d > 3) { const f = pull * (0.4 + 0.6 * (1 - d / pullR)) * (1 - (e.def.heavy || 0) * 0.6); e.x += dx / d * f * dt; e.y += dy / d * f * dt; }
      if (doTick && d < h.rad + e.r) hitEnemy(e, S.dmg * P.mod.bhDmg * P.dmgMult, { col: '#c08af0', silent: true });
    });
    if (Math.random() < 0.8) { // Partikel werden reingesaugt
      const a = Math.random() * Math.PI * 2, r = pullR;
      G.parts.push({ x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 1.6, vy: -Math.sin(a) * r * 1.6, t: 0.55, max: 0.55, col: Math.random() < 0.5 ? '#9a5ad0' : LIME, size: 1, grav: 0 });
    }
  }
  G.holes = G.holes.filter(h => h.phase === 'fly' || h.t > 0);
}

function updateTents(dt) {
  const S = SKILLS.e;
  for (const t of G.tents) {
    t.t -= dt; t.grow = Math.min(1, t.grow + dt * 3); t.sway += dt; t.shootAnim = Math.max(0, t.shootAnim - dt);
    t.fireT -= dt;
    if (t.fireT <= 0 && t.grow >= 1) {
      const tip = { x: t.x + 6, y: t.y - 30 };
      const e = nearestEnemy(t.x, t.y, S.range);
      if (e) {
        t.fireT = S.rate * P.mod.tentRate; t.shootAnim = 0.2;
        const a = Math.atan2(e.y - e.r - tip.y, e.x - tip.x);
        G.shots.push({ kind: 'spit', x: tip.x, y: tip.y, vx: Math.cos(a) * S.spitSpeed, vy: Math.sin(a) * S.spitSpeed,
                       dmg: S.spitDmg * P.dmgMult, life: S.range / S.spitSpeed + 0.3, r: 4 });
        burst(tip.x, tip.y, 4, LIME2, 40, 0.3, 1);
        SND.play('spit');
      } else t.fireT = 0.2;
    }
  }
  G.tents = G.tents.filter(t => t.t > 0);
}

function beamGeom() {
  const mw = mouseWorld(), sx = P.x + P.face * 8, sy = P.y - 10;
  const a = Math.atan2(mw.y - sy, mw.x - sx);
  return { sx, sy, a, ex: sx + Math.cos(a) * SKILLS.t.length, ey: sy + Math.sin(a) * SKILLS.t.length };
}
function updateBeam(dt) {
  if (!P.beam) return;
  const S = SKILLS.t, b = P.beam;
  b.t -= dt; b.tick -= dt; b.len = Math.min(1, b.len + dt * 6);
  const g = beamGeom();
  P.aim = g.a; P.face = Math.cos(g.a) >= 0 ? 1 : -1;
  if (b.tick <= 0) {
    b.tick = S.tick;
    const L = S.length * b.len, ux = Math.cos(g.a), uy = Math.sin(g.a);
    for (const e of G.enemies) {
      if (e.dead) continue;
      const ex = e.x - g.sx, ey = e.y - e.r - g.sy;
      const proj = ex * ux + ey * uy;
      if (proj < 0 || proj > L) continue;
      const perp = Math.abs(ex * uy - ey * ux);
      if (perp < S.width / 2 + e.r * e.scale) {
        hitEnemy(e, S.dmg * P.mod.beamDmg * P.dmgMult, { kx: ux * 30, ky: uy * 30, col: LIME, silent: true });
        if (Math.random() < 0.4) burst(e.x, e.y - e.r, 3, LIME, 70, 0.3, 2);
      }
    }
    SND.play('hit');
  }
  cam.shake = Math.max(cam.shake, 0.05);
  if (b.t <= 0) P.beam = null;
}

function updatePickups(dt) {
  const mr = P.magnet;
  for (const g of G.gems) {
    const d2 = dist2(g.x, g.y, P.x, P.y - 6);
    if (!g.pull && d2 < mr * mr) g.pull = true;
    if (g.pull) {
      g.sp = Math.min(420, g.sp + 600 * dt);
      const d = Math.sqrt(d2) || 1;
      g.x += (P.x - g.x) / d * g.sp * dt; g.y += (P.y - 6 - g.y) / d * g.sp * dt;
      if (d < 8) { g.dead = true; G.xp += g.v * P.xpMult; SND.play('gem'); }
    }
  }
  if (G.gems.some(g => g.dead)) G.gems = G.gems.filter(g => !g.dead);
  for (const p of G.pickups) {
    const d2 = dist2(p.x, p.y, P.x, P.y - 6);
    if (p.kind === 'coin' && d2 < mr * mr) { const d = Math.sqrt(d2) || 1; p.x += (P.x - p.x) / d * 220 * dt; p.y += (P.y - 6 - p.y) / d * 220 * dt; }
    if (d2 < 14 * 14) {
      p.dead = true;
      if (p.kind === 'coin') { G.gold += 1 * P.goldMult; SND.play('gem'); }
      else if (p.kind === 'heart') { P.hp = Math.min(P.maxHp, P.hp + HEART_HEAL); dmgNum(P.x, P.y - 24, HEART_HEAL, LIME); SND.play('pick'); }
      else if (p.kind === 'magnet') { for (const g of G.gems) g.pull = true; SND.play('pick'); toast('MAGNET!', LIME, 1, false); }
      else if (p.kind === 'chest') { G.gold += p.gold * P.goldMult; G.chestPending++; SND.play('pick'); toast('+' + Math.round(p.gold * P.goldMult) + ' GOLD', '#ffd84a', 1.4, false); }
    }
  }
  if (G.pickups.some(p => p.dead)) G.pickups = G.pickups.filter(p => !p.dead);
}

function updateFx(dt) {
  for (const p of G.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; p.vx *= 0.96; p.vy *= 0.96; }
  G.parts = G.parts.filter(p => p.t > 0);
  for (const n of G.nums) { n.t -= dt; n.y -= 22 * dt; }
  G.nums = G.nums.filter(n => n.t > 0);
  for (const c of G.chains) c.t -= dt;
  G.chains = G.chains.filter(c => c.t > 0);
  for (const r of G.rings) { r.t -= dt; r.r = r.maxR * (1 - r.t / r.max); }
  G.rings = G.rings.filter(r => r.t > 0);
  for (const s of G.splats) s.t -= dt;
  if (G.splats.length > 120) G.splats.splice(0, G.splats.length - 120);
  G.splats = G.splats.filter(s => s.t > 0);
  for (const t of G.toasts) t.t -= dt;
  G.toasts = G.toasts.filter(t => t.t > 0);
  cam.shake = Math.max(0, cam.shake - dt);
  cam.x += (P.x - cam.x) * Math.min(1, dt * 10);
  cam.y += (P.y - 10 - cam.y) * Math.min(1, dt * 10);
}

// ---------------------------------------------------------------------
//  Level-Up
// ---------------------------------------------------------------------
function checkLevelUp() {
  while (G.xp >= G.xpNeed) { G.xp -= G.xpNeed; G.level++; G.xpNeed = XP_NEED(G.level); G.pendingLevels++; }
  if (G.pendingLevels > 0) openChoice('LEVEL UP!');
  else if (G.chestPending > 0) openChoice('SCHATZTRUHE!');
}
function openChoice(title) {
  G.state = 'choice'; G.choiceTitle = title;
  G.choiceT = G.chainChoice ? 0 : LEVELUP_LOCK; // kurz sperren, damit man nicht aus Versehen klickt
  // Werte-Karten + Karten für bereits freigeschaltete Fähigkeiten
  const pool = UPGRADES.filter(u => (G.up[u.id] || 0) < u.max && (!u.skill || P.unlocked[u.skill])
    && (u.id !== 'cdr' || Object.keys(P.unlocked).length > 1));
  const pick = [];
  // Freischalt-Level (UNLOCK_PLAN): nur die neuen Fähigkeiten zur Wahl
  const lvl = G.level - G.pendingLevels + 1;
  if (title === 'LEVEL UP!' && UNLOCK_PLAN[lvl]) {
    const opts = UNLOCKS.filter(u => UNLOCK_PLAN[lvl].includes(u.unlock) && !P.unlocked[u.unlock]);
    if (opts.length) { G.choices = opts; INPUT.ldown = false; SND.play('level'); return; }
  }
  while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  for (const f of FALLBACK_UPGRADES) if (pick.length < 3) pick.push(f);
  G.choices = pick;
  INPUT.ldown = false;
  SND.play('level');
}
function chooseUpgrade(i) {
  const u = G.choices && G.choices[i]; if (!u || G.choiceT > 0) return;
  G.up[u.id] = (G.up[u.id] || 0) + 1;
  u.apply(P.mod, P);
  recalcStats();
  if (G.choiceTitle === 'LEVEL UP!') G.pendingLevels--; else G.chestPending--;
  G.choices = null; G.state = 'play';
  SND.play('click');
  ring(P.x, P.y - 8, 50, LIME, 0.4);
  G.chainChoice = true; checkLevelUp(); G.chainChoice = false;
}

// ---------------------------------------------------------------------
//  Ende
// ---------------------------------------------------------------------
function endRun(win) {
  if (G.state === 'over') return;
  const bonus = Math.floor(G.t / 60) * GOLD_PER_MINUTE * P.goldMult + (win ? 150 : 0);
  G.goldTotal = Math.round(G.gold + bonus);
  G.state = 'over'; G.won = win;
  SAVE.gold += G.goldTotal;
  SAVE.stats.runs++; SAVE.stats.kills += G.kills;
  if (win) SAVE.stats.wins++;
  SAVE.stats.bestTime = Math.max(SAVE.stats.bestTime, Math.floor(G.t));
  SAVE.stats.bestLevel = Math.max(SAVE.stats.bestLevel, G.level);
  saveGame();
  SND.play(win ? 'win' : 'lose');
}
