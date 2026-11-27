'use strict';
// Grafik: Farben, Pixel-Sprites, Pixel-Schrift, Boden, Symbole, Rahmen.
// Alles wird im Code erzeugt (keine Bilddateien nötig).

const W = 640, H = 360;   // interne Auflösung (wird pixelig hochskaliert)

const PAL = {
  k: '#14081f', p: '#2e1247', P: '#4a1f78', m: '#7b3fb8', l: '#a86ae0',
  g: '#b8ff3c', G: '#62d62a', h: '#2a8f3a', e: '#f4ffb0',
  t: '#2fc2a0', T: '#1a7c6c',
  r: '#a3202e', R: '#d9453b', d: '#5c0d1c', y: '#ffd84a', b: '#250812', s: '#d0d4e0',
  w: '#efe4d2', W: '#b9a892', o: '#ff8a2a', O: '#ffc04a', c: '#ffe680',
};
const LIME = '#b8ff3c', LIME2 = '#62d62a', PURP = '#7b3fb8', DARK = '#14081f';

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// rows: Strings, jedes Zeichen = Farbe aus PAL ('.' = durchsichtig)
function spriteFromRows(rows, pal) {
  pal = Object.assign({}, PAL, pal || {});
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const c = makeCanvas(w, h), x = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < rows[j].length; i++) {
    const ch = rows[j][i]; if (ch === '.' || ch === ' ') continue;
    x.fillStyle = pal[ch] || '#f0f'; x.fillRect(i, j, 1, 1);
  }
  return c;
}
function flipCanvas(src) {
  const c = makeCanvas(src.width, src.height), x = c.getContext('2d');
  x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); return c;
}
function silhouette(src, color) {
  const c = makeCanvas(src.width, src.height), x = c.getContext('2d');
  x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in';
  x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c;
}
// Sprite mit Varianten: [blick rechts, blick links], Blitz-Weiß
function buildSprite(frames, pal) {
  return frames.map(rows => {
    const r = spriteFromRows(rows, pal), l = flipCanvas(r);
    return { r, l, wr: silhouette(r, '#ffffff'), wl: silhouette(l, '#ffffff'), gr: silhouette(r, '#7dff3a'), gl: silhouette(l, '#7dff3a'), w: r.width, h: r.height };
  });
}
function legs(base, from, rows) { return base.slice(0, from).concat(rows); }

// ---------------------------------------------------------------------
//  Sprite-Karten
// ---------------------------------------------------------------------
const KYNOX_A = [
  '..k...k...........',
  '.kPk.kPk..k.......',
  '.kPPkPPk.kPk......',
  '..kPPPPPkPPk......',
  '.kPPPPPPPPPkk.....',
  'kmPPPPPPPPPPPk....',
  '.kkPPPPPgePPgek...',
  '..kPPPPPPPPPPPk...',
  '...kPPPPPgegePk...',
  '....kPPPPPPPPk....',
  '...kpPPPmPPPkTk...',
  '..kpPPPmmPPkTttk..',
  '.kTkPPPmPPPktttTk.',
  'kttkpPPPPPPpkTtTk.',
  'kTtkpPPPPPPpkkTk..',
  '.kk.kpPPkkpPPk.k..',
  '....kpPk..kpPk....',
  '...kpPk...kpPk....',
  '...kTTk...kTTk....',
  '...kkk.....kkk....',
];
const KYNOX_B = legs(KYNOX_A, 15, [
  '.kk.kpPPkkpPPk.k..',
  '.....kpPkkpPk.....',
  '.....kpPkkpPk.....',
  '.....kTTkkTTk.....',
  '.....kkk..kkk.....',
]);
const FINAL_A = [
  '....k..........k........',
  '...kPk..k..k..kPk.......',
  '..kPPk.kPk.kPkkPPk......',
  '..kPPPkPPPkPPPkPPk......',
  '.kPPPPPPPPPPPPPPPPk.....',
  'kPPmPPPPPPPPPPPPPPPk....',
  'kPmPPPPPPgePPPgePPPk....',
  '.kPPPPPPPPPPPPPPPPPk....',
  '..kPPPPPPPgePgePPPk.....',
  '..kkPPPPPPPPPPPPPkGk....',
  '.kGGkPPPPPPPPPPPkGGGk...',
  'kGGGGkPmmPPPPPPkGGgGGk..',
  'kGgGGkPmmmPPPPPkGGGgGGk.',
  'kGGgGkPPmmPPPPkGGgGGGgk.',
  '.kGGGkPPPmPPPPkGgGGGGk..',
  '.kGgGkPPPPPPPPPkGGGgk...',
  '..kGkkPPPPPPPPPkkGGk....',
  '...k.kpPPPPPPPpk.kk.....',
  '.....kpPPkkkpPPk........',
  '....kpPPk...kpPPk.......',
  '....kpPPk...kpPPk.......',
  '...kpPPk.....kpPPk......',
  '...kGGGk.....kGGGk......',
  '...kkkk.......kkkk......',
];
const FINAL_B = legs(FINAL_A, 18, [
  '.....kpPPkkkpPPk........',
  '.....kpPPk.kpPPk........',
  '.....kpPPk.kpPPk........',
  '.....kpPPk.kpPPk........',
  '.....kGGGk.kGGGk........',
  '.....kkkk...kkkk........',
]);
const IMP_A = [
  '....kkkk....',
  '...kRRRrk...',
  '..kRRrrrrk..',
  '..kRbbbbrk..',
  '.kRbybbybrk.',
  '.krbbbbbbrk.',
  '.krrbbbbrrk.',
  'kRrrrrrrrrrk',
  'kRrdrrrrdrrk',
  'skrrdrrrrdrk',
  '.skrrrrrrrk.',
  '..krdrrrdrk.',
  '..kdk..kdk..',
  '..kk....kk..',
];
const IMP_B = legs(IMP_A, 12, ['...kdkkdk...', '...kk..kk...']);
const BAT_A = [
  'kk........kk',
  'krk......krk',
  'krrk.kk.krrk',
  '.krrkrrkrrk.',
  '..krryyrrk..',
  '...krrrrk...',
  '....kddk....',
  '.....kk.....',
];
const BAT_B = [
  '............',
  '....kkkk....',
  '...krrrrk...',
  '..kkryyrkk..',
  '.krrkrrkrrk.',
  'krrk.kk.krrk',
  'krk......krk',
  'kk........kk',
];
const BRUTE_A = [
  'k..............k',
  'kWk..........kWk',
  '.kWk..kkkk..kWk.',
  '..kWkkRRRRkkWk..',
  '...kRRRrrrrRk...',
  '..kRRbbbbbbrrk..',
  '..kRbybbbybbrk..',
  '.kRrbbbbbbbbrrk.',
  '.kRrrbbbbbbrrrk.',
  'kRrrrrrrrrrrrrrk',
  'kRrdrrrrrrrrdrrk',
  'kRrdrrrrrrrrdrrk',
  'kkrrdrrrrrrdrrkk',
  'kd.krrrrrrrrk.dk',
  '...krdrrrrdrk...',
  '...krrk..krrk...',
  '...kddk..kddk...',
  '...kkk....kkk...',
];
const BRUTE_B = legs(BRUTE_A, 15, ['....krrkkrrk....', '....kddkkddk....', '....kkk..kkk....']);
const BOSS_A = [
  'kk......................kk',
  'kWk....................kWk',
  '.kWk..................kWk.',
  '.kWwk................kwWk.',
  '..kWwk....kkkkkk....kwWk..',
  '..kWwwkkkkwwwwwwkkkkwwWk..',
  '...kWwwwwwwwwwwwwwwwwwWk..',
  '....kkwwwwwwwwwwwwwwkk....',
  '......kwwwwwwwwwwwwk......',
  '......kwbbbwwwwbbbwk......',
  '......kwbbybwwbybbwk......',
  '......kwbbbwwwwbbbwk......',
  '......kwwwwwbbwwwwwk......',
  '.......kWwwwbbwwwWk.......',
  '...rr..kWkwkwkwkWk..rr....',
  '..rRrr.kkwkwkwkwkk.rrRr...',
  '.rRrdrrrkkkkkkkkkrrrdrRr..',
  'rRrdrRrrrrrrrrrrrrrRrdrRr.',
  'rrdrRrrdrrrrrrrrdrrrRrdrr.',
  '.rdRrrdrRrrrrrRrdrrRrrdr..',
  '.rRrrdrRrrddrrRrdrrRrrr...',
  '..rrdrRrrdrrdrrRrdrrrr....',
  '..rdrRrrdrrrrdrrRrdrr.....',
  '...rrRrdrrrrrrdrRrr.......',
  '...rdrrdrkk..kkdrrdr......',
  '....rr..kssk.kssk.rr......',
];
const BOSS_B = legs(BOSS_A, 24, ['...rdrrdkssk.kssk.dr......', '....rr...kk...kk..rr......']);
const CHEST = [
  '.kkkkkkkkkk.',
  'kOOOOOOOOOOk',
  'kOooooooooOk',
  'kOooooooooOk',
  'kkkkkkkkkkkk',
  'kOoooggoooOk',
  'kOoooggoooOk',
  'kOooooooooOk',
  'kOOOOOOOOOOk',
  '.kkkkkkkkkk.',
];
const HEART = ['.kk.kk.', 'kgGkgGk', 'kGGGGGk', 'kGGGGGk', '.kGGGk.', '..kGk..', '...k...'];
const COIN = ['.kkk.', 'kcOck', 'kOcOk', 'kcOck', '.kkk.'];
const MAGNET = ['kkk.kkk', 'kRk.ksk', 'kRk.ksk', 'kRkkkRk', 'kRRRRRk', '.kRRRk.', '..kkk..'];
const SKULL = ['.ggg.', 'ggggg', 'g.g.g', 'ggggg', '.g.g.'];
const SKULL_W = ['.www.', 'wwwww', 'w.w.w', 'wwwww', '.w.w.'];

const SPR = {};
function initSprites() {
  const heroPal = { p: '#3f1b66', P: '#6c34ae', m: '#a56ae6', k: '#0e0418' };
  SPR.kynox = buildSprite([KYNOX_A, KYNOX_B], heroPal);
  SPR.final = buildSprite([FINAL_A, FINAL_B], heroPal);
  SPR.imp = buildSprite([IMP_A, IMP_B]);
  SPR.runner = buildSprite([IMP_A, IMP_B], { R: '#ff9a3a', r: '#d0602a', d: '#7a2a10' });
  SPR.caster = buildSprite([IMP_A, IMP_B], { R: '#b04ad0', r: '#7a2a96', d: '#3d0f52', y: '#ff8a2a' });
  SPR.bat = buildSprite([BAT_A, BAT_B], { r: '#6a2a86', d: '#3a0f4a', y: '#ff4a3a' });
  SPR.brute = buildSprite([BRUTE_A, BRUTE_B]);
  SPR.boss = buildSprite([BOSS_A, BOSS_B]);
  SPR.boss2 = buildSprite([BOSS_A, BOSS_B], { r: '#3a1060', R: '#7b3fb8', d: '#1a0630', y: '#b8ff3c', w: '#e8f0ff' });
  SPR.chest = spriteFromRows(CHEST);
  SPR.heart = spriteFromRows(HEART);
  SPR.coin = spriteFromRows(COIN);
  SPR.magnet = spriteFromRows(MAGNET);
  SPR.skull = spriteFromRows(SKULL);
  SPR.skullW = spriteFromRows(SKULL_W);
  // Leuchtpunkte (werden mit 'lighter' aufaddiert)
  SPR.glowG = makeGlow(32, '184,255,60');
  SPR.glowP = makeGlow(32, '150,70,230');
  SPR.glowR = makeGlow(32, '255,80,60');
  SPR.glowY = makeGlow(32, '255,220,90');
  buildGround();
  buildVignette();
}
function makeGlow(r, rgb) {
  const c = makeCanvas(r * 2, r * 2), x = c.getContext('2d');
  const g = x.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, `rgba(${rgb},0.55)`); g.addColorStop(0.4, `rgba(${rgb},0.22)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); return c;
}

// ---------------------------------------------------------------------
//  Zufall mit festem Startwert (für Boden-Deko)
// ---------------------------------------------------------------------
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177 | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------------
//  Boden: dunkel-lila rissige Erde mit Steinen, Gras und Kristallen
// ---------------------------------------------------------------------
const TILE = 48;
const GROUND = [];
function buildGround() {
  for (let v = 0; v < 4; v++) {
    const c = makeCanvas(TILE, TILE), x = c.getContext('2d');
    x.fillStyle = '#2a1340'; x.fillRect(0, 0, TILE, TILE);
    for (let i = 0; i < 260; i++) {
      const px = Math.floor(hash2(i, v * 7 + 1) * TILE), py = Math.floor(hash2(v * 3 + 2, i) * TILE);
      const r = hash2(i, i + v);
      x.fillStyle = r < 0.45 ? '#241036' : r < 0.8 ? '#311749' : '#3a1c55';
      x.fillRect(px, py, 2, 1 + (r > 0.9 ? 1 : 0));
    }
    // Steinplatten mit Rissen
    for (let s = 0; s < 3; s++) {
      const sx = Math.floor(hash2(s + 11, v) * (TILE - 16)), sy = Math.floor(hash2(v + 5, s + 3) * (TILE - 12));
      const sw = 8 + Math.floor(hash2(s, v + 9) * 9), sh = 5 + Math.floor(hash2(v, s + 9) * 5);
      x.fillStyle = '#1c0c2b'; x.fillRect(sx, sy + 1, sw, sh);
      x.fillStyle = '#3d2058'; x.fillRect(sx, sy, sw - 1, sh - 1);
      x.fillStyle = '#4a2a68'; x.fillRect(sx, sy, sw - 1, 1);
      x.fillStyle = '#21102f';
      let cx = sx + 2 + Math.floor(hash2(s, v) * (sw - 4));
      for (let k = 0; k < sh - 1; k++) { x.fillRect(cx, sy + k, 1, 1); cx += hash2(k, s + v) < 0.5 ? -1 : 1; }
    }
    GROUND.push(c);
  }
}
function drawDecor(ctx, tx, ty, sx, sy) {
  const r = hash2(tx * 3 + 1, ty * 5 + 7);
  const ox = Math.floor(hash2(tx, ty + 99) * 36) + 4, oy = Math.floor(hash2(tx + 77, ty) * 36) + 6;
  const x = sx + ox, y = sy + oy;
  if (r < 0.18) { // Grasbüschel
    ctx.fillStyle = '#1d5a2a'; ctx.fillRect(x - 3, y, 7, 1);
    ctx.fillStyle = '#3f9a2e'; ctx.fillRect(x - 2, y - 3, 1, 3); ctx.fillRect(x, y - 4, 1, 4); ctx.fillRect(x + 2, y - 2, 1, 2);
    ctx.fillStyle = '#7fd23a'; ctx.fillRect(x, y - 4, 1, 1); ctx.fillRect(x - 2, y - 3, 1, 1);
  } else if (r < 0.24) { // lila Kristall
    ctx.fillStyle = '#1c0c2b'; ctx.fillRect(x - 3, y, 8, 2);
    ctx.fillStyle = '#6a2ca8'; ctx.fillRect(x - 2, y - 5, 3, 6); ctx.fillRect(x + 2, y - 3, 2, 4);
    ctx.fillStyle = '#b07ae8'; ctx.fillRect(x - 1, y - 5, 1, 4); ctx.fillRect(x + 2, y - 3, 1, 2);
  } else if (r < 0.28) { // Leuchtpilz
    ctx.fillStyle = '#d8d0e0'; ctx.fillRect(x, y - 2, 1, 3);
    ctx.fillStyle = '#62d62a'; ctx.fillRect(x - 2, y - 4, 5, 2);
    ctx.fillStyle = '#b8ff3c'; ctx.fillRect(x - 1, y - 4, 2, 1);
  } else if (r < 0.31) { // Schleimpfütze
    ctx.fillStyle = '#2e5a1c'; ctx.fillRect(x - 5, y - 1, 11, 3); ctx.fillRect(x - 3, y - 2, 7, 5);
    ctx.fillStyle = '#4f9a26'; ctx.fillRect(x - 3, y - 1, 7, 2);
    ctx.fillStyle = '#9ee03a'; ctx.fillRect(x - 1, y - 1, 2, 1);
  } else if (r < 0.33) { // Knochen
    ctx.fillStyle = '#b9a892'; ctx.fillRect(x - 3, y, 7, 1);
    ctx.fillStyle = '#efe4d2'; ctx.fillRect(x - 4, y - 1, 2, 3); ctx.fillRect(x + 3, y - 1, 2, 3);
  }
}

let VIGNETTE = null;
function buildVignette() {
  VIGNETTE = makeCanvas(W, H); const x = VIGNETTE.getContext('2d');
  const g = x.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
  g.addColorStop(0, 'rgba(10,2,20,0)'); g.addColorStop(1, 'rgba(10,2,20,0.75)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------------
//  Pixel-Schrift 5x7
// ---------------------------------------------------------------------
const GLYPHS = {
  'A': '.###.|#...#|#...#|#####|#...#|#...#|#...#', 'B': '####.|#...#|#...#|####.|#...#|#...#|####.',
  'C': '.###.|#...#|#....|#....|#....|#...#|.###.', 'D': '####.|#...#|#...#|#...#|#...#|#...#|####.',
  'E': '#####|#....|#....|####.|#....|#....|#####', 'F': '#####|#....|#....|####.|#....|#....|#....',
  'G': '.###.|#...#|#....|#.###|#...#|#...#|.####', 'H': '#...#|#...#|#...#|#####|#...#|#...#|#...#',
  'I': '.###.|..#..|..#..|..#..|..#..|..#..|.###.', 'J': '..###|...#.|...#.|...#.|#..#.|#..#.|.##..',
  'K': '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', 'L': '#....|#....|#....|#....|#....|#....|#####',
  'M': '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', 'N': '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#',
  'O': '.###.|#...#|#...#|#...#|#...#|#...#|.###.', 'P': '####.|#...#|#...#|####.|#....|#....|#....',
  'Q': '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#', 'R': '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  'S': '.####|#....|#....|.###.|....#|....#|####.', 'T': '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  'U': '#...#|#...#|#...#|#...#|#...#|#...#|.###.', 'V': '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
  'W': '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#', 'X': '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
  'Y': '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', 'Z': '#####|....#|...#.|..#..|.#...|#....|#####',
  'Ä': '.#.#.|.###.|#...#|#...#|#####|#...#|#...#', 'Ö': '.#.#.|.###.|#...#|#...#|#...#|#...#|.###.',
  'Ü': '.#.#.|.....|#...#|#...#|#...#|#...#|.###.', 'ß': '.##..|#..#.|#.#..|#..#.|#...#|#...#|#.##.',
  '0': '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.', '1': '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
  '2': '.###.|#...#|....#|...#.|..#..|.#...|#####', '3': '####.|....#|....#|.###.|....#|....#|####.',
  '4': '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', '5': '#####|#....|####.|....#|....#|#...#|.###.',
  '6': '.###.|#....|#....|####.|#...#|#...#|.###.', '7': '#####|....#|...#.|..#..|.#...|.#...|.#...',
  '8': '.###.|#...#|#...#|.###.|#...#|#...#|.###.', '9': '.###.|#...#|#...#|.####|....#|....#|.###.',
  ' ': '.....|.....|.....|.....|.....|.....|.....', '.': '.....|.....|.....|.....|.....|.##..|.##..',
  ',': '.....|.....|.....|.....|.##..|..#..|.#...', ':': '.....|.##..|.##..|.....|.##..|.##..|.....',
  '!': '..#..|..#..|..#..|..#..|..#..|.....|..#..', '?': '.###.|#...#|....#|..##.|..#..|.....|..#..',
  '-': '.....|.....|.....|.###.|.....|.....|.....', '+': '.....|..#..|..#..|#####|..#..|..#..|.....',
  '%': '##..#|##..#|...#.|..#..|.#...|#..##|#..##', '/': '....#|...#.|...#.|..#..|.#...|.#...|#....',
  '(': '...#.|..#..|.#...|.#...|.#...|..#..|...#.', ')': '.#...|..#..|...#.|...#.|...#.|..#..|.#...',
  "'": '..#..|..#..|.....|.....|.....|.....|.....', '>': '.#...|..#..|...#.|....#|...#.|..#..|.#...',
  '<': '...#.|..#..|.#...|#....|.#...|..#..|...#.', '=': '.....|.....|#####|.....|#####|.....|.....',
  '·': '.....|.....|.....|.##..|.##..|.....|.....', '"': '.#.#.|.#.#.|.....|.....|.....|.....|.....',
};
const GLYPH_BITS = {};
for (const k in GLYPHS) GLYPH_BITS[k] = GLYPHS[k].split('|');

const textCache = new Map();
function textWidth(str, s = 1) { return str.length * 6 * s - s; }
// Text als fertiges Bild (mit dunklem Rand), wird zwischengespeichert
function textImage(str, color, s, outline) {
  str = String(str).toUpperCase();
  const key = str + '|' + color + '|' + s + '|' + outline;
  let c = textCache.get(key);
  if (c) return c;
  if (textCache.size > 700) textCache.clear();
  const o = outline ? s : 0;
  c = makeCanvas(textWidth(str, s) + o * 2 + 1, 7 * s + o * 2 + 1);
  const x = c.getContext('2d');
  const paint = (col, dx, dy) => {
    x.fillStyle = col;
    for (let i = 0; i < str.length; i++) {
      const g = GLYPH_BITS[str[i]] || GLYPH_BITS['?'];
      for (let j = 0; j < 7; j++) for (let b = 0; b < 5; b++)
        if (g[j][b] === '#') x.fillRect(o + dx + (i * 6 + b) * s, o + dy + j * s, s, s);
    }
  };
  if (outline) {
    const oc = outline === true ? DARK : outline;
    for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [-o, -o], [o, o], [-o, o], [o, -o], [0, o + s]]) paint(oc, dx, dy);
  }
  paint(color, 0, 0);
  textCache.set(key, c);
  return c;
}
// align: 'l' | 'c' | 'r'
function drawText(ctx, str, x, y, color = '#fff', s = 1, align = 'l', outline = true) {
  const img = textImage(str, color, s, outline);
  const o = outline ? s : 0;
  let dx = x - o;
  if (align === 'c') dx = x - Math.floor((img.width - 1) / 2);
  else if (align === 'r') dx = x - img.width + o + 1;
  ctx.drawImage(img, Math.round(dx), Math.round(y - o));
}
function wrapText(str, maxW, s = 1) {
  const words = String(str).split(' '), lines = []; let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (textWidth(t, s) > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

// ---------------------------------------------------------------------
//  Rahmen im Stil der Vorlage: dunkles Lila, Lila-Kante, grüne Ecken
// ---------------------------------------------------------------------
function drawPanel(ctx, x, y, w, h, opts = {}) {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = DARK; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = opts.bg || 'rgba(30,12,48,0.94)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = opts.edge || '#7b3fb8';
  ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y + h - 2, w, 2); ctx.fillRect(x, y, 2, h); ctx.fillRect(x + w - 2, y, 2, h);
  ctx.fillStyle = '#3a1a5a'; ctx.fillRect(x + 3, y + 3, w - 6, 1); ctx.fillRect(x + 3, y + h - 4, w - 6, 1);
  ctx.fillRect(x + 3, y + 3, 1, h - 6); ctx.fillRect(x + w - 4, y + 3, 1, h - 6);
  if (opts.corners !== false) {
    ctx.fillStyle = opts.corner || LIME;
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
      ctx.fillRect(sx > 0 ? cx : cx - 5, sy > 0 ? cy : cy - 2, 5, 2);
      ctx.fillRect(sx > 0 ? cx : cx - 2, sy > 0 ? cy : cy - 5, 2, 5);
    }
  }
  if (opts.drips) { // Schleimtropfen oben
    ctx.fillStyle = LIME2;
    for (let i = 0; i < 6; i++) {
      const dx = x + 8 + Math.floor(hash2(i, w) * (w - 16)), dh = 3 + Math.floor(hash2(w, i) * 6);
      ctx.fillRect(dx, y + 2, 2, dh); ctx.fillStyle = LIME; ctx.fillRect(dx, y + 2 + dh, 2, 1); ctx.fillStyle = LIME2;
    }
  }
}

// ---------------------------------------------------------------------
//  Symbole (22x22) für Fähigkeiten und Upgrades
// ---------------------------------------------------------------------
const ICONS = {};
function icon(id) {
  if (ICONS[id]) return ICONS[id];
  const c = makeCanvas(22, 22), x = c.getContext('2d');
  const R = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const disc = (cx, cy, r, col) => { x.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j)); x.fillRect(cx - w, cy + j, w * 2 + 1, 1); } };
  R('#1a0a2a', 0, 0, 22, 22);
  switch (id) {
    case 'lmb':
      disc(13, 9, 5, '#2a8f3a'); disc(13, 9, 4, LIME2); disc(12, 8, 2, LIME); R(PAL.e, 11, 7, 1, 1);
      R(LIME2, 4, 14, 3, 2); R(LIME2, 7, 16, 2, 2); R(LIME, 16, 16, 2, 2); R(LIME2, 3, 9, 3, 1); R(LIME2, 2, 10, 2, 1);
      break;
    case 'claw':
      for (let i = 0; i < 3; i++) { R('#7b3fb8', 5 + i * 5, 4 + i, 2, 12); R(PAL.t, 5 + i * 5, 15 + i, 2, 3); R(PAL.e, 5 + i * 5, 17 + i, 1, 1); }
      break;
    case 'chain': {
      let px = 3, py = 4; x.fillStyle = LIME;
      for (const [nx, ny] of [[9, 9], [7, 12], [14, 15], [12, 18], [19, 19]]) {
        const n = Math.max(Math.abs(nx - px), Math.abs(ny - py));
        for (let i = 0; i <= n; i++) x.fillRect(Math.round(px + (nx - px) * i / n), Math.round(py + (ny - py) * i / n), 2, 2);
        px = nx; py = ny;
      }
      R(PAL.e, 9, 9, 1, 1); R(PAL.e, 14, 15, 1, 1);
      break;
    }
    case 'q':
      disc(11, 11, 9, '#4a1f78'); disc(11, 11, 7, '#7b3fb8'); disc(11, 11, 5, '#3a1060'); disc(11, 11, 3, '#05010a');
      R('#c08af0', 4, 7, 3, 1); R('#c08af0', 15, 14, 3, 1); R(LIME, 16, 5, 2, 1); R(LIME, 4, 16, 2, 1);
      break;
    case 'w':
      disc(11, 11, 9, '#2a8f3a'); disc(11, 11, 8, '#3fae32'); disc(11, 11, 6, '#2c6a26');
      R('#4a1f78', 8, 8, 6, 7); R(PAL.g, 9, 10, 1, 1); R(PAL.g, 12, 10, 1, 1); R('#d8ffa0', 6, 5, 3, 2);
      break;
    case 'e':
      R('#3a1060', 3, 17, 16, 3); R('#8a4fc0', 5, 15, 2, 3); R('#8a4fc0', 15, 16, 2, 2);
      for (let i = 0; i < 14; i++) { const a = i / 13; const cx = 9 + Math.sin(a * 3) * 4, cy = 17 - i; R('#7b3fb8', Math.round(cx) - 2 + Math.round(a * 2), cy, 4 - Math.round(a * 2), 1); }
      R(LIME, 13, 4, 2, 4); R(LIME2, 14, 8, 1, 2); R(LIME, 17, 6, 2, 2);
      break;
    case 'r':
      disc(11, 12, 8, '#4a1f78'); R('#4a1f78', 3, 2, 3, 6); R('#4a1f78', 16, 2, 3, 6); R('#7b3fb8', 4, 1, 1, 4); R('#7b3fb8', 17, 1, 1, 4);
      R(LIME, 6, 9, 3, 2); R(LIME, 13, 9, 3, 2); R(LIME, 8, 13, 2, 2); R(LIME, 12, 13, 2, 2);
      R(PAL.e, 7, 9, 1, 1); R(PAL.e, 14, 9, 1, 1);
      break;
    case 't':
      for (let i = 0; i < 20; i++) { R(LIME2, i, 13 - Math.floor(i * 0.4) - 2, 2, 6); R(LIME, i, 13 - Math.floor(i * 0.4) - 1, 2, 3); R(PAL.e, i, 13 - Math.floor(i * 0.4), 1, 1); }
      R('#4a1f78', 1, 12, 4, 6);
      break;
    case 'hp':
      x.drawImage(spriteFromRows(['.kk.kk.', 'kRRkRRk', 'kRRRRRk', 'kRRRRRk', '.kRRRk.', '..kRk..', '...k...']), 0, 0, 7, 7, 4, 4, 14, 14);
      R('#ffb0a0', 6, 7, 2, 2);
      break;
    case 'speed':
      for (let i = 0; i < 3; i++) { R(LIME2, 3 + i * 5, 6, 3, 2); R(LIME2, 5 + i * 5, 8, 3, 2); R(LIME2, 7 + i * 5, 10, 3, 2); R(LIME2, 5 + i * 5, 12, 3, 2); R(LIME2, 3 + i * 5, 14, 3, 2); }
      break;
    case 'magnet': x.drawImage(SPR.magnet, 0, 0, 7, 7, 4, 4, 14, 14); break;
    case 'cdr':
      R('#b9a892', 5, 3, 12, 2); R('#b9a892', 5, 17, 12, 2);
      for (let j = 0; j < 6; j++) { R('#7b3fb8', 6 + j, 5 + j, 10 - j * 2, 1); R('#7b3fb8', 6 + j, 16 - j, 10 - j * 2, 1); }
      R(LIME, 9, 12, 4, 3); R(LIME, 10, 8, 2, 4);
      break;
    case 'regen': R(LIME2, 9, 3, 4, 16); R(LIME2, 3, 9, 16, 4); R(LIME, 10, 4, 2, 14); R(LIME, 4, 10, 14, 2); break;
    case 'armor':
      for (let j = 0; j < 16; j++) { const w = j < 9 ? 14 : 14 - (j - 8) * 2; R('#7b3fb8', 11 - w / 2, 3 + j, w, 1); }
      R(PAL.t, 9, 6, 4, 9); R(PAL.e, 10, 7, 1, 3);
      break;
    case 'dmg':
      R(LIME2, 9, 2, 4, 12); R(LIME, 10, 3, 2, 10); R('#7b3fb8', 5, 14, 12, 2); R('#4a1f78', 9, 16, 4, 4);
      break;
    case 'gold': x.drawImage(SPR.coin, 0, 0, 5, 5, 4, 4, 14, 14); break;
    case 'dash':
      R('#4a1f78', 2, 6, 7, 2); R('#4a1f78', 1, 11, 8, 2); R('#4a1f78', 3, 16, 6, 2);
      for (let j = 0; j < 7; j++) { R(LIME2, 10 + j, 4 + j, 3, 1); R(LIME2, 10 + j, 18 - j, 3, 1); }
      R(LIME, 16, 10, 4, 2); R(PAL.e, 18, 10, 1, 1);
      break;
    default: R('#7b3fb8', 6, 6, 10, 10);
  }
  ICONS[id] = c;
  return c;
}
