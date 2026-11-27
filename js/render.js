'use strict';
// Zeichnen: Boden, Figuren, Fähigkeiten-Effekte, Anzeige (HUD).

function drawGround(ctx, cx, cy) {
  const x0 = Math.floor((cx - W / 2) / TILE) - 1, y0 = Math.floor((cy - H / 2) / TILE) - 1;
  const ox = Math.round(cx - W / 2), oy = Math.round(cy - H / 2);
  for (let ty = y0; ty < y0 + H / TILE + 3; ty++) for (let tx = x0; tx < x0 + W / TILE + 3; tx++) {
    const v = Math.floor(hash2(tx, ty) * 4);
    ctx.drawImage(GROUND[v], tx * TILE - ox, ty * TILE - oy);
  }
  for (let ty = y0; ty < y0 + H / TILE + 3; ty++) for (let tx = x0; tx < x0 + W / TILE + 3; tx++)
    drawDecor(ctx, tx, ty, tx * TILE - ox, ty * TILE - oy);
}

function glow(ctx, img, x, y, size) {
  ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
}
function shadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(8,2,16,0.45)';
  ctx.fillRect(Math.round(x - w / 2), Math.round(y - 1), Math.round(w), 2);
  ctx.fillRect(Math.round(x - w / 2 + 2), Math.round(y - 2), Math.round(w - 4), 4);
}

// Sprite unten-mittig an (x,y) zeichnen
function drawSprite(ctx, frames, frame, x, y, face, scale = 1, flash = false, bob = 0, rim = false) {
  const f = frames[frame % frames.length];
  if (rim) { // grüner Umriss
    const im = face < 0 ? f.gl : f.gr, w = f.w * scale, h = f.h * scale, X = Math.round(x - w / 2), Y = Math.round(y - h + bob);
    ctx.globalAlpha = 0.75;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(im, X + dx, Y + dy, Math.round(w), Math.round(h));
    ctx.globalAlpha = 1;
  }
  const img = flash ? (face < 0 ? f.wl : f.wr) : (face < 0 ? f.l : f.r);
  const w = f.w * scale, h = f.h * scale;
  ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h + bob), Math.round(w), Math.round(h));
}

function render(ctx) {
  const sx = cam.shake > 0 ? rnd(-2, 2) * Math.min(1, cam.shake * 4) : 0;
  const sy = cam.shake > 0 ? rnd(-2, 2) * Math.min(1, cam.shake * 4) : 0;
  const cx = Math.round(cam.x + sx), cy = Math.round(cam.y + sy);
  drawGround(ctx, cx, cy);
  ctx.save();
  ctx.translate(Math.round(W / 2 - cx), Math.round(H / 2 - cy));
  const view = (x, y, m = 40) => Math.abs(x - cx) < W / 2 + m && Math.abs(y - cy) < H / 2 + m;

  // Schleimflecken
  for (const s of G.splats) {
    if (!view(s.x, s.y)) continue;
    ctx.globalAlpha = Math.min(1, s.t) * 0.7;
    ctx.fillStyle = '#3f8a22'; ctx.fillRect(Math.round(s.x - s.s), Math.round(s.y - 1), Math.round(s.s * 2), 2);
    ctx.fillStyle = '#7ed02a'; ctx.fillRect(Math.round(s.x - s.s / 2), Math.round(s.y - 1), Math.round(s.s), 1);
  }
  ctx.globalAlpha = 1;

  // Black Holes (unter den Gegnern)
  for (const h of G.holes) drawHole(ctx, h);

  // Edelsteine & Beute
  for (const g of G.gems) {
    if (!view(g.x, g.y)) continue;
    const big = g.v >= 20, mid = g.v >= 5;
    const c1 = big ? '#c08af0' : mid ? '#4ae0d0' : LIME, c2 = big ? '#7b3fb8' : mid ? '#1a9a8a' : LIME2;
    const x = Math.round(g.x), y = Math.round(g.y + Math.sin(G.t * 4 + g.x) * 1);
    ctx.fillStyle = DARK; ctx.fillRect(x - 2, y - 3, 5, 7);
    ctx.fillStyle = c2; ctx.fillRect(x - 1, y - 3, 3, 6); ctx.fillRect(x - 2, y - 1, 5, 2);
    ctx.fillStyle = c1; ctx.fillRect(x - 1, y - 2, 1, 3); ctx.fillRect(x, y - 3, 1, 1);
  }
  for (const p of G.pickups) {
    if (!view(p.x, p.y)) continue;
    const img = SPR[p.kind]; const bob = Math.round(Math.sin(G.t * 3 + p.x) * 1.5);
    shadow(ctx, p.x, p.y, img.width);
    ctx.drawImage(img, Math.round(p.x - img.width / 2), Math.round(p.y - img.height + bob));
  }

  // Tentakel, Gegner und Held nach Höhe sortiert
  const list = [];
  for (const e of G.enemies) if (view(e.x, e.y, 60)) list.push(e);
  for (const t of G.tents) list.push({ tent: t, y: t.y });
  list.push({ hero: true, y: P.y });
  list.sort((a, b) => a.y - b.y);
  for (const o of list) {
    if (o.hero) drawHero(ctx);
    else if (o.tent) drawTent(ctx, o.tent);
    else drawEnemy(ctx, o);
  }

  // Geschosse
  for (const s of G.shots) {
    const x = Math.round(s.x), y = Math.round(s.y);
    if (s.kind === 'fbolt') { ctx.fillStyle = LIME2; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = LIME; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = PAL.e; ctx.fillRect(x - 1, y - 1, 2, 2); }
    else if (s.kind === 'spit') { ctx.fillStyle = '#2a8f3a'; ctx.fillRect(x - 3, y - 2, 6, 5); ctx.fillStyle = LIME2; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = LIME; ctx.fillRect(x - 1, y - 2, 2, 1); }
    else { ctx.fillStyle = '#2a8f3a'; ctx.fillRect(x - 3, y - 2, 6, 5); ctx.fillRect(x - 2, y - 3, 4, 7); ctx.fillStyle = LIME2; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = LIME; ctx.fillRect(x - 1, y - 2, 2, 2); ctx.fillStyle = PAL.e; ctx.fillRect(x - 1, y - 2, 1, 1); }
  }
  for (const s of G.eshots) {
    const x = Math.round(s.x), y = Math.round(s.y);
    ctx.fillStyle = '#5c0d1c'; ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.fillStyle = '#ff5a3a'; ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 1, y - 1, 2, 2);
  }

  if (P.beam) drawBeam(ctx);
  for (const c of G.chains) drawChain(ctx, c);

  // Ringe
  for (const r of G.rings) {
    ctx.globalAlpha = r.t / r.max; ctx.strokeStyle = r.col; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.75, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Partikel
  for (const p of G.parts) {
    ctx.globalAlpha = Math.min(1, p.t / p.max * 1.5);
    ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // Leuchten (aufaddiert)
  ctx.globalCompositeOperation = 'lighter';
  for (const s of G.shots) glow(ctx, SPR.glowG, s.x, s.y, s.kind === 'fbolt' ? 26 : 20);
  for (const s of G.eshots) glow(ctx, SPR.glowR, s.x, s.y, 20);
  for (const g of G.gems) if (view(g.x, g.y)) glow(ctx, g.v >= 20 ? SPR.glowP : SPR.glowG, g.x, g.y, 12);
  for (const h of G.holes) glow(ctx, SPR.glowP, h.x, h.y, h.phase === 'fly' ? 30 : h.rad * 2.6);
  if (P.shield) glow(ctx, SPR.glowG, P.x, P.y - 10, 60);
  for (const p of G.pickups) if (p.kind === 'chest') glow(ctx, SPR.glowY, p.x, p.y - 4, 40);
  ctx.globalCompositeOperation = 'source-over';

  // Schadenszahlen
  for (const n of G.nums) {
    ctx.globalAlpha = Math.min(1, n.t * 3);
    drawText(ctx, n.txt, n.x, n.y, n.col, 1, 'c');
  }
  ctx.globalAlpha = 1;

  // Ziel-Kreuz am Mauszeiger
  const mw = mouseWorld();
  ctx.fillStyle = LIME;
  ctx.fillRect(Math.round(mw.x) - 4, Math.round(mw.y), 3, 1); ctx.fillRect(Math.round(mw.x) + 2, Math.round(mw.y), 3, 1);
  ctx.fillRect(Math.round(mw.x), Math.round(mw.y) - 4, 1, 3); ctx.fillRect(Math.round(mw.x), Math.round(mw.y) + 2, 1, 3);
  if (P.tx !== null && !INPUT.rdown) { ctx.globalAlpha = 0.6; ctx.strokeStyle = LIME2; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(P.tx, P.ty, 4, 3, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();

  ctx.drawImage(VIGNETTE, 0, 0);
  if (P.hurtT > 0) { ctx.fillStyle = `rgba(200,20,40,${P.hurtT * 0.6})`; ctx.fillRect(0, 0, W, H); }
  drawHUD(ctx);
}

// ---------------------------------------------------------------------
function drawHero(ctx) {
  const fin = P.final > 0;
  const frames = fin ? SPR.final : SPR.kynox;
  const frame = P.moving ? Math.floor(P.walkT * 8) % 2 : 0;
  const bob = P.moving ? 0 : Math.round(Math.sin(G.t * 3) * 0.6);
  const scale = fin ? FINAL_SCALE : 1;
  if (fin) drawFinalWings(ctx);
  shadow(ctx, P.x, P.y, fin ? 40 : 14);
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, SPR.glowG, P.x, P.y - 8, fin ? 60 : 34); ctx.globalCompositeOperation = 'source-over';
  if (P.iframes > 0 && Math.floor(G.t * 20) % 2) return;
  drawSprite(ctx, frames, frame, P.x, P.y, P.face, scale, P.flash > 0, bob, true);
  // Hand leuchtet beim Schießen
  if (P.handT > 0) { const h = handPos(P.hand); ctx.fillStyle = LIME; ctx.fillRect(Math.round(h.x) - 1, Math.round(h.y) - 1, 3, 3); }
  if (P.shield) drawShield(ctx);
  // kleiner Lebensbalken
  const w = 22, x = Math.round(P.x - w / 2), y = Math.round(P.y + 4);
  ctx.fillStyle = DARK; ctx.fillRect(x - 1, y - 1, w + 2, 4);
  ctx.fillStyle = '#5c0d1c'; ctx.fillRect(x, y, w, 2);
  ctx.fillStyle = '#ff4a3a'; ctx.fillRect(x, y, Math.round(w * P.hp / P.maxHp), 2);
}
function drawFinalWings(ctx) {
  const t = G.t, x = P.x, y = P.y - 44;
  ctx.lineCap = 'butt';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + side * (0.5 + i * 0.45) + Math.sin(t * 3 + i) * 0.06;
      ctx.strokeStyle = i === 1 ? '#7b3fb8' : '#4a1f78'; ctx.lineWidth = 4 - i;
      ctx.beginPath(); ctx.arc(x + side * 6, y + 8, 30 + i * 6, a - side * 0.5, a + side * 0.4, side < 0); ctx.stroke();
    }
  }
  // grüne Aura-Strahlen
  ctx.globalAlpha = 0.5; ctx.strokeStyle = LIME; ctx.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + t * 0.8, r0 = 28, r1 = 38 + Math.sin(t * 6 + i) * 5;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + 8 + Math.sin(a) * r0 * 0.8); ctx.lineTo(x + Math.cos(a) * r1, y + 8 + Math.sin(a) * r1 * 0.8); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function drawShield(ctx) {
  const s = P.shield, r = P.final > 0 ? 30 : 15, x = P.x, y = P.y - (P.final > 0 ? 24 : 10);
  const a = 0.25 + 0.15 * (s.amt / s.max) + (s.t < 1 ? Math.sin(G.t * 20) * 0.1 : 0);
  ctx.globalAlpha = a * 0.7; ctx.fillStyle = '#62d62a';
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.05, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.9; ctx.strokeStyle = LIME; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#e8ffc0'; ctx.fillRect(Math.round(x - r * 0.55), Math.round(y - r * 0.6), 3, 2); ctx.fillRect(Math.round(x - r * 0.7), Math.round(y - r * 0.35), 1, 2);
  // tropfende Unterkante
  ctx.fillStyle = LIME2;
  for (let i = 0; i < 4; i++) { const dx = Math.round(x - r * 0.6 + i * r * 0.4), dh = 2 + Math.floor((Math.sin(G.t * 2 + i * 2) + 1) * 1.5); ctx.fillRect(dx, Math.round(y + r * 0.9), 2, dh); }
  ctx.globalAlpha = 1;
}

function drawEnemy(ctx, e) {
  const frames = SPR[e.def.sprite];
  const frame = Math.floor(e.anim * (e.def.wobble ? 10 : 6)) % 2;
  const sc = e.scale;
  shadow(ctx, e.x, e.y, frames[0].w * sc * 0.7);
  if (e.elite) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, SPR.glowY, e.x, e.y - e.r * sc, 40); ctx.globalCompositeOperation = 'source-over'; }
  const bob = e.def.wobble ? Math.round(Math.sin(e.anim * 8) * 2) - 6 : 0;
  if (e.boss && e.bossState === 'tele') { // Ansturm-Warnung
    ctx.globalAlpha = 0.35 + Math.sin(G.t * 30) * 0.15; ctx.strokeStyle = '#ff3a2a'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(e.x, e.y - 10); ctx.lineTo(e.x + Math.cos(e.chargeA) * 170, e.y - 10 + Math.sin(e.chargeA) * 170); ctx.stroke(); ctx.globalAlpha = 1;
  }
  drawSprite(ctx, frames, frame, e.x, e.y, e.face, sc, e.flash > 0, bob);
  if (e.poison) {
    const f = frames[frame % frames.length], fw = f.w * sc, fh = f.h * sc;
    ctx.globalAlpha = POISON_TINT;
    ctx.drawImage(e.face < 0 ? f.gl : f.gr, Math.round(e.x - fw / 2), Math.round(e.y - fh + bob), Math.round(fw), Math.round(fh));
    ctx.globalAlpha = 1;
    ctx.drawImage(SPR.skull, Math.round(e.x - 2), Math.round(e.y - frames[0].h * sc - 8 + Math.sin(G.t * 5) * 1));
  }
  if (e.def.ranged) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, SPR.glowR, e.x + e.face * 6, e.y - 8, 14); ctx.globalCompositeOperation = 'source-over'; }
  if ((e.elite || e.def.heavy) && !e.boss && e.hp < e.maxHp) {
    const w = 16, x = Math.round(e.x - w / 2), y = Math.round(e.y + 2);
    ctx.fillStyle = DARK; ctx.fillRect(x - 1, y - 1, w + 2, 3); ctx.fillStyle = '#ff4a3a'; ctx.fillRect(x, y, Math.round(w * e.hp / e.maxHp), 1);
  }
}

function drawTent(ctx, t) {
  const g = t.grow, x = t.x, y = t.y, fade = Math.min(1, t.t * 2);
  ctx.globalAlpha = fade;
  // Kristall-Sockel
  ctx.fillStyle = '#1c0c2b'; ctx.fillRect(Math.round(x - 10), Math.round(y - 2), 20, 4);
  ctx.fillStyle = '#6a2ca8'; ctx.fillRect(Math.round(x - 9), Math.round(y - 6), 3, 6); ctx.fillRect(Math.round(x + 6), Math.round(y - 5), 3, 5);
  ctx.fillStyle = '#b07ae8'; ctx.fillRect(Math.round(x - 9), Math.round(y - 6), 1, 4); ctx.fillRect(Math.round(x + 6), Math.round(y - 5), 1, 3);
  // Tentakel aus Segmenten
  const n = 14, len = 34 * g;
  let px = x, py = y;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = i / n;
    const bend = Math.sin(t.sway * 2 + a * 3) * 4 * a + a * a * 8 - (t.shootAnim > 0 ? a * a * 6 : 0);
    px = x + bend; py = y - a * len;
    pts.push([px, py, Math.max(1.5, 5 - a * 3.5)]);
  }
  for (const [qx, qy, r] of pts) { ctx.fillStyle = DARK; ctx.beginPath(); ctx.arc(qx, qy, r + 1, 0, Math.PI * 2); ctx.fill(); }
  pts.forEach(([qx, qy, r], i) => {
    ctx.fillStyle = i % 3 === 0 ? '#4a1f78' : '#7b3fb8'; ctx.beginPath(); ctx.arc(qx, qy, r, 0, Math.PI * 2); ctx.fill();
    if (i % 3 === 1) { ctx.fillStyle = '#c08af0'; ctx.fillRect(Math.round(qx - r * 0.5), Math.round(qy), 1, 1); }
  });
  // grüne Spitze und Tropfen
  const tip = pts[pts.length - 1];
  ctx.fillStyle = LIME2; ctx.beginPath(); ctx.arc(tip[0], tip[1], 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = LIME; ctx.fillRect(Math.round(tip[0]), Math.round(tip[1] + 2), 1, 2 + Math.floor((Math.sin(G.t * 3) + 1) * 2));
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, SPR.glowG, tip[0], tip[1], 24); ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

function drawHole(ctx, h) {
  if (h.phase === 'fly') {
    ctx.fillStyle = '#05010a'; ctx.beginPath(); ctx.arc(h.x, h.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9a5ad0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(h.x, h.y, 6, h.rot, h.rot + 4); ctx.stroke();
    return;
  }
  const r = h.rad, life = Math.min(1, h.t * 2, (h.dur - h.t) * 4 + 0.2);
  ctx.save(); ctx.translate(h.x, h.y); ctx.scale(1, 0.75);
  ctx.globalAlpha = 0.35 * life; ctx.fillStyle = '#2a0a48'; ctx.beginPath(); ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2); ctx.fill();
  // Wirbelarme
  for (let k = 0; k < 4; k++) {
    const base = h.rot + k * Math.PI / 2;
    ctx.globalAlpha = 0.8 * life;
    ctx.strokeStyle = k % 2 ? '#7b3fb8' : '#b07ae8'; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) { const a = base + i * 0.22, rr = r * (1 - i / 18); const px = Math.cos(a) * rr, py = Math.sin(a) * rr; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
  }
  ctx.globalAlpha = 0.5 * life; ctx.strokeStyle = LIME; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.75, h.rot * 1.4, h.rot * 1.4 + 1.2); ctx.stroke();
  ctx.globalAlpha = life;
  ctx.fillStyle = '#05010a'; ctx.beginPath(); ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c08af0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.stroke();
  ctx.restore(); ctx.globalAlpha = 1;
}

function drawChain(ctx, c) {
  const a = c.t / c.max;
  for (const [col, w] of [['#2a8f3a', 4], [LIME, 2], ['#f4ffb0', 1]]) {
    ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath();
    for (let i = 0; i < c.pts.length - 1; i++) {
      const p = c.pts[i], q = c.pts[i + 1];
      if (i === 0) ctx.moveTo(p.x, p.y);
      const n = 5;
      for (let k = 1; k <= n; k++) {
        const t = k / n, jx = k < n ? (hash2(i * 13 + k, Math.floor(c.t * 60)) - 0.5) * 10 : 0, jy = k < n ? (hash2(k, i * 7 + Math.floor(c.t * 60)) - 0.5) * 10 : 0;
        ctx.lineTo(p.x + (q.x - p.x) * t + jx, p.y + (q.y - p.y) * t + jy);
      }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawBeam(ctx) {
  const g = beamGeom(), L = SKILLS.t.length * P.beam.len, Wd = SKILLS.t.width;
  ctx.save(); ctx.translate(g.sx, g.sy); ctx.rotate(g.a);
  const fl = Math.sin(G.t * 40) * 1.5;
  ctx.fillStyle = 'rgba(98,214,42,0.35)'; ctx.fillRect(0, -Wd / 2 - 3 - fl, L, Wd + 6 + fl * 2);
  ctx.fillStyle = LIME2; ctx.fillRect(0, -Wd / 2, L, Wd);
  ctx.fillStyle = LIME; ctx.fillRect(0, -Wd / 4 - fl / 2, L, Wd / 2 + fl);
  ctx.fillStyle = '#f4ffb0'; ctx.fillRect(0, -1.5, L, 3);
  // Wellen am Rand
  ctx.fillStyle = LIME;
  for (let i = 0; i < L; i += 10) { const o = Math.sin(i * 0.2 - G.t * 30) * 3; ctx.fillRect(i, -Wd / 2 - 2 + o, 4, 2); ctx.fillRect(i + 5, Wd / 2 + o, 4, 2); }
  // Ringe an der Hand
  ctx.strokeStyle = LIME; ctx.lineWidth = 2;
  for (let k = 0; k < 2; k++) { const rx = 6 + ((G.t * 60 + k * 12) % 24); ctx.beginPath(); ctx.ellipse(rx, 0, 3, Wd / 2 + 5, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < L; i += 30) glow(ctx, SPR.glowG, g.sx + Math.cos(g.a) * i, g.sy + Math.sin(g.a) * i, 46);
  ctx.globalCompositeOperation = 'source-over';
  if (Math.random() < 0.7) burst(g.sx + Math.cos(g.a) * L, g.sy + Math.sin(g.a) * L, 2, LIME, 90, 0.3, 2);
}

// ---------------------------------------------------------------------
//  HUD
// ---------------------------------------------------------------------
function fmtTime(s) { s = Math.max(0, Math.floor(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }

function drawHUD(ctx) {
  // Erfahrungsbalken oben
  ctx.fillStyle = DARK; ctx.fillRect(0, 0, W, 9);
  ctx.fillStyle = '#2e1247'; ctx.fillRect(1, 1, W - 2, 7);
  const fw = Math.floor((W - 2) * clamp(G.xp / G.xpNeed, 0, 1));
  ctx.fillStyle = LIME2; ctx.fillRect(1, 1, fw, 7); ctx.fillStyle = LIME; ctx.fillRect(1, 2, fw, 2);
  ctx.fillStyle = '#7b3fb8'; ctx.fillRect(0, 9, W, 1);
  drawPanel(ctx, 4, 12, 44, 15, { corners: false });
  drawText(ctx, 'LV ' + G.level, 26, 16, LIME, 1, 'c');

  // Zeit
  const remain = G.t < RUN_LENGTH ? fmtTime(G.t) : fmtTime(G.t);
  drawText(ctx, remain, W / 2, 14, '#ffffff', 2, 'c');
  // Kills und Gold
  drawPanel(ctx, W - 96, 12, 92, 15, { corners: false });
  ctx.drawImage(SPR.skullW, W - 90, 17);
  drawText(ctx, String(G.kills), W - 82, 16, '#ffffff');
  ctx.drawImage(SPR.coin, W - 46, 17);
  drawText(ctx, String(Math.floor(G.gold)), W - 38, 16, '#ffd84a');

  // Bossleiste
  const boss = G.boss && !G.boss.dead ? G.boss : null;
  if (boss) {
    const bw = 220, bx = W / 2 - bw / 2, by = 34;
    drawText(ctx, boss.def.name, W / 2, by - 1, '#ff6a4a', 1, 'c');
    ctx.fillStyle = DARK; ctx.fillRect(bx - 2, by + 8, bw + 4, 8);
    ctx.fillStyle = '#5c0d1c'; ctx.fillRect(bx, by + 10, bw, 4);
    ctx.fillStyle = '#ff4a3a'; ctx.fillRect(bx, by + 10, Math.round(bw * boss.hp / boss.maxHp), 4);
    ctx.fillStyle = '#ff9a7a'; ctx.fillRect(bx, by + 10, Math.round(bw * boss.hp / boss.maxHp), 1);
  }

  // Leben unten links
  drawPanel(ctx, 6, H - 30, 126, 24, { corners: false });
  ctx.fillStyle = '#5c0d1c'; ctx.fillRect(12, H - 24, 114, 6);
  ctx.fillStyle = '#ff4a3a'; ctx.fillRect(12, H - 24, Math.round(114 * P.hp / P.maxHp), 6);
  ctx.fillStyle = '#ff9a7a'; ctx.fillRect(12, H - 24, Math.round(114 * P.hp / P.maxHp), 1);
  if (P.shield) { ctx.fillStyle = LIME; ctx.fillRect(12, H - 25, Math.round(114 * Math.min(1, P.shield.amt / P.maxHp)), 2); }
  drawText(ctx, Math.ceil(P.hp) + '/' + P.maxHp, 69, H - 16, '#ffffff', 1, 'c');

  // Aktionsleiste
  const n = SKILL_ORDER.length, sw = 30, gap = 5, tw = n * sw + (n - 1) * gap;
  const x0 = Math.round(W / 2 - tw / 2), y0 = H - 40;
  drawPanel(ctx, x0 - 6, y0 - 4, tw + 12, sw + 10, { drips: true });
  SKILL_ORDER.forEach((k, i) => {
    const x = x0 + i * (sw + gap), y = y0 + 1;
    ctx.fillStyle = DARK; ctx.fillRect(x - 1, y - 1, sw + 2, sw + 2);
    ctx.fillStyle = '#7b3fb8'; ctx.fillRect(x, y, sw, sw);
    ctx.drawImage(icon(k), x + 4, y + 4);
    const locked = skillLocked(k);
    const cd = P.cds[k], max = k === 'lmb' ? 0 : skillCd(k);
    if (!P.unlocked[k]) { // noch nicht freigeschaltet: dunkel mit Schloss
      ctx.fillStyle = 'rgba(14,4,24,0.85)'; ctx.fillRect(x + 1, y + 1, sw - 2, sw - 2);
      ctx.fillStyle = '#6a4a8a'; ctx.fillRect(x + 11, y + 6, 8, 2); ctx.fillRect(x + 10, y + 7, 2, 5); ctx.fillRect(x + 18, y + 7, 2, 5);
      ctx.fillStyle = '#9a7ab8'; ctx.fillRect(x + 8, y + 12, 14, 9); ctx.fillStyle = '#2a1340'; ctx.fillRect(x + 14, y + 15, 2, 3);
    } else if (locked) { ctx.fillStyle = 'rgba(20,4,20,0.7)'; ctx.fillRect(x + 1, y + 1, sw - 2, sw - 2); ctx.fillStyle = '#ff4a3a'; for (let j = 0; j < 18; j++) { ctx.fillRect(x + 6 + j, y + 6 + j, 2, 1); ctx.fillRect(x + 23 - j, y + 6 + j, 2, 1); } }
    else if (cd > 0 && max > 0) {
      const f = cd / max;
      ctx.fillStyle = 'rgba(10,2,20,0.72)'; ctx.fillRect(x + 1, y + 1, sw - 2, Math.round((sw - 2) * f));
      drawText(ctx, cd >= 1 ? String(Math.ceil(cd)) : cd.toFixed(1).slice(1), x + sw / 2, y + 11, '#ffffff', 1, 'c');
    } else if (k !== 'lmb') { ctx.fillStyle = LIME; ctx.fillRect(x, y, sw, 1); }
    // aktiv-Anzeige
    const active = (k === 'r' && P.final > 0) || (k === 't' && P.beam) || (k === 'w' && P.shield);
    if (active) { ctx.strokeStyle = LIME; ctx.lineWidth = 2; ctx.strokeRect(x - 1, y - 1, sw + 2, sw + 2); }
    drawText(ctx, keyLabel(k), x + sw / 2, y + sw - 3, LIME, 1, 'c');
  });
  // Dash (Leertaste)
  {
    const dx = x0 + tw + 14, dy = y0 + 5, ds = 22;
    drawPanel(ctx, dx - 3, dy - 3, ds + 6, ds + 6, { corners: false });
    ctx.drawImage(icon('dash'), dx, dy);
    if (P.cds.dash > 0) {
      ctx.fillStyle = 'rgba(10,2,20,0.72)'; ctx.fillRect(dx, dy, ds, Math.round(ds * P.cds.dash / DASH.cd));
      drawText(ctx, String(Math.ceil(P.cds.dash)), dx + ds / 2, dy + 8, '#ffffff', 1, 'c');
    }
    drawText(ctx, 'LEER', dx + ds / 2, dy + ds + 5, LIME, 1, 'c');
  }
  // Blitzkette-Zähler am Linksklick
  const nxt = SKILLS.lmb.chainEvery - (P.shotCount % SKILLS.lmb.chainEvery);
  for (let i = 0; i < SKILLS.lmb.chainEvery - 1; i++) {
    ctx.fillStyle = i < SKILLS.lmb.chainEvery - nxt ? LIME : '#3a1a5a';
    ctx.fillRect(x0 + 3 + i * 5, y0 - 1, 4, 2);
  }

  // Meldungen
  let ty = 80;
  for (const t of G.toasts) {
    const a = Math.min(1, t.t * 2, (t.max - t.t) * 6);
    ctx.globalAlpha = a;
    drawText(ctx, t.txt, W / 2, ty, t.col, t.big ? 3 : 1, 'c');
    ty += t.big ? 28 : 12;
  }
  ctx.globalAlpha = 1;
}
