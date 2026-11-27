'use strict';
// =====================================================================
//  Alien Survivors – ALLE Spielwerte (Balance) stehen hier.
// =====================================================================

const GAME_VERSION = '0.5.0';
const SAVE_KEY = 'alien-survivors-save';

const RUN_LENGTH = 900;          // Sekunden bis der Endboss kommt (15:00)

// ---------------------------------------------------------------------
//  Helden
// ---------------------------------------------------------------------
const HEROES = {
  kynox: {
    name: 'Kynox', title: 'Der Schleimbringer',
    hp: 120, speed: 66, armor: 0, regen: 0.2, magnet: 42, radius: 6,
  },
};

// ---------------------------------------------------------------------
//  Fähigkeiten von Kynox (cd = Abklingzeit in Sekunden)
// ---------------------------------------------------------------------
const SKILLS = {
  // Linksklick: grüner Schleim, abwechselnd linke/rechte Hand.
  // Jeder 3. Schuss = Blitzschleim-Kette (sofort), springt auf 4 weitere Gegner.
  lmb: { name: 'Schleimschuss', key: 'LMB', cd: 0.34, dmg: 14, speed: 290, range: 250,
         chainEvery: 3, chainJumps: 4, chainFactor: 0.55, chainRange: 90, chainFirstRange: 220 },
  // Q: Schwarzes Loch fliegt zum Mauszeiger, zieht leicht an, Dauerschaden.
  q: { name: 'Black Hole', key: 'Q', cd: 9, flySpeed: 260, maxDist: 230,
       dur: 3, radius: 60, pull: 50, tick: 0.25, dmg: 6 },
  // W: Schleimschild. Läuft er ab, ohne ganz verbraucht zu sein -> Schleimspritzer auf Gegner.
  w: { name: 'Schleimschild', key: 'W', cd: 15, dur: 5, shield: 0.4, // Anteil vom max. Leben
       splashes: 10, splashDmg: 22, splashRange: 260 },
  // E: Tentakel spuckt Gift. Vergiftete Gegner stecken Nachbarn an.
  e: { name: 'Alien-Tentakel', key: 'E', cd: 18, dur: 12, rate: 0.9, range: 175,
       spitDmg: 9, spitSpeed: 230, poisonDps: 7, poisonDur: 4,
       spreadRadius: 44, spreadEvery: 0.8, offset: 28 },
  // R: Finalform. Keine anderen Fähigkeiten, jeder Linksklick wird zur Blitzkette (rate = Zeit zwischen zwei Ketten).
  r: { name: 'Finalform', key: 'R', cd: 110, dur: 8, rate: 0.55, speedMult: 1.1 },
  // T: Schleimstrahl. Langsam laufen, sonst nichts benutzen, großer Schaden.
  t: { name: 'Schleimstrahl', key: 'T', cd: 22, dur: 3, tick: 0.1, dmg: 10,
       width: 16, length: 290, moveMult: 0.4 },
};
// Dash (Leertaste): Abklingzeit in s, Strecke in Weltpixeln, Dauer in s (währenddessen unverwundbar)
const DASH = { cd: 10, dist: 85, time: 0.16 };
// So lange (s) sind die Level-Up-Karten gesperrt, damit man nicht aus Versehen draufklickt
const LEVELUP_LOCK = 2;
// Wie stark vergiftete Gegner grün eingefärbt werden (0 = gar nicht, 1 = komplett grün)
const POISON_TINT = 0.35;

const FINAL_SCALE = 2;   // so viel größer wird Kynox in der Finalform
const SKILL_ORDER = ['lmb', 'q', 'w', 'e', 'r', 't'];

// Zu Beginn hat Kynox nur den Linksklick. Bei diesen Levels wählt man statt Werte-Karten eine neue Fähigkeit:
// Level 5: eine aus Q/W/E, Level 10: eine der zwei übrigen, Level 15: die letzte, Level 20: R, Level 25: T.
const UNLOCK_PLAN = { 5: ['q', 'w', 'e'], 10: ['q', 'w', 'e'], 15: ['q', 'w', 'e'], 20: ['r'], 25: ['t'] };
const UNLOCKS = [
  { id: 'u_q', unlock: 'q', name: 'Black Hole', desc: 'Zieht Gegner an, Dauerschaden', max: 1, icon: 'q' },
  { id: 'u_w', unlock: 'w', name: 'Schleimschild', desc: 'Schild, Rest spritzt auf Gegner', max: 1, icon: 'w' },
  { id: 'u_e', unlock: 'e', name: 'Alien-Tentakel', desc: 'Spuckt ansteckendes Gift', max: 1, icon: 'e' },
  { id: 'u_r', unlock: 'r', name: 'Finalform', desc: 'Jeder Schuss wird Blitzkette', max: 1, icon: 'r' },
  { id: 'u_t', unlock: 't', name: 'Schleimstrahl', desc: 'Großer Strahl, langsam laufen', max: 1, icon: 't' },
];
for (const u of UNLOCKS) u.apply = (m, P) => { P.unlocked[u.unlock] = true; };

// ---------------------------------------------------------------------
//  Level-Up-Auswahl (pro Level 3 zufällige Karten)
// ---------------------------------------------------------------------
const UPGRADES = [
  { id: 'lmbdmg', name: 'Ätzschleim', desc: 'Schleimschuss +25% Schaden', max: 5, icon: 'lmb', apply: m => { m.lmbDmg += 0.25; } },
  { id: 'atkspd', name: 'Flinke Klauen', desc: 'Linksklick 12% schneller', max: 5, icon: 'claw', apply: m => { m.atkSpd *= 0.88; } },
  { id: 'chain', name: 'Blitzschleim', desc: 'Kette springt +1 mal, +10% Kettenschaden', max: 4, icon: 'chain', apply: m => { m.chainJumps++; m.chainFactor += 0.1; } },
  { id: 'bh', skill: 'q', name: 'Ereignishorizont', desc: 'Black Hole +20% Größe und +0,5 s', max: 4, icon: 'q', apply: m => { m.bhRadius += 0.2; m.bhDur += 0.5; } },
  { id: 'bhdmg', skill: 'q', name: 'Singularität', desc: 'Black Hole +35% Schaden, stärkerer Sog', max: 4, icon: 'q', apply: m => { m.bhDmg += 0.35; m.bhPull += 0.25; } },
  { id: 'shield', skill: 'w', name: 'Dicker Schleim', desc: 'Schild +30% und +4 Spritzer', max: 4, icon: 'w', apply: m => { m.shield += 0.3; m.splashes += 4; } },
  { id: 'tent', skill: 'e', name: 'Tentakelbrut', desc: 'Tentakel spuckt 15% schneller, Gift +25%', max: 4, icon: 'e', apply: m => { m.tentRate *= 0.85; m.poison += 0.25; } },
  { id: 'tent2', skill: 'e', name: 'Zweites Tentakel', desc: 'E lässt zwei Tentakel wachsen', max: 1, icon: 'e', apply: m => { m.tentCount = 2; } },
  { id: 'final', skill: 'r', name: 'Urform', desc: 'Finalform +2 s, lädt 8 s schneller', max: 3, icon: 'r', apply: m => { m.finalDur += 2; m.finalCd += 8; } },
  { id: 'beam', skill: 't', name: 'Hochdruckstrahl', desc: 'Schleimstrahl +25% Schaden, +0,5 s', max: 4, icon: 't', apply: m => { m.beamDmg += 0.25; m.beamDur += 0.5; } },
  { id: 'hp', name: 'Zähe Haut', desc: '+20 maximales Leben', max: 5, icon: 'hp', apply: m => { m.maxHp += 20; } },
  { id: 'speed', name: 'Schleimspur', desc: '+8% Lauftempo', max: 4, icon: 'speed', apply: m => { m.speed += 0.08; } },
  { id: 'magnet', name: 'Anziehung', desc: '+35% Sammelradius', max: 3, icon: 'magnet', apply: m => { m.magnet += 0.35; } },
  { id: 'cdr', name: 'Hyperzellen', desc: 'Fähigkeiten laden 8% schneller', max: 4, icon: 'cdr', apply: m => { m.cdr *= 0.92; } },
  { id: 'regen', name: 'Regeneration', desc: '+0,6 Leben pro Sekunde', max: 4, icon: 'regen', apply: m => { m.regen += 0.6; } },
  { id: 'armor', name: 'Chitinpanzer', desc: '+2 Rüstung (weniger Schaden pro Treffer)', max: 4, icon: 'armor', apply: m => { m.armor += 2; } },
  { id: 'dmg', name: 'Alienwut', desc: 'Aller Schaden +10%', max: 5, icon: 'dmg', apply: m => { m.dmg += 0.1; } },
];
// Wenn alles ausgebaut ist:
const FALLBACK_UPGRADES = [
  { id: 'heal', name: 'Schleimherz', desc: '40 Leben heilen', max: 999, icon: 'hp', apply: (m, P) => { P.hp = Math.min(P.maxHp, P.hp + 40); } },
  { id: 'coins', name: 'Goldklumpen', desc: '+25 Gold', max: 999, icon: 'gold', apply: () => { G.gold += 25; } },
];

// ---------------------------------------------------------------------
//  Labor: dauerhafte Verbesserungen für Gold (bleiben gespeichert)
// ---------------------------------------------------------------------
const META = [
  { id: 'hp', name: 'Mehr Leben', desc: '+10 max. Leben', max: 5, cost: [40, 90, 160, 260, 400] },
  { id: 'dmg', name: 'Mehr Schaden', desc: '+5% Schaden', max: 5, cost: [60, 120, 200, 320, 480] },
  { id: 'speed', name: 'Schnellere Beine', desc: '+4% Lauftempo', max: 3, cost: [50, 120, 220] },
  { id: 'magnet', name: 'Sammelradius', desc: '+15% Sammelradius', max: 3, cost: [40, 90, 160] },
  { id: 'xp', name: 'Schnelles Lernen', desc: '+8% Erfahrung', max: 5, cost: [60, 120, 200, 300, 450] },
  { id: 'gold', name: 'Goldnase', desc: '+15% Gold', max: 3, cost: [80, 180, 320] },
  { id: 'cdr', name: 'Abklingzeit', desc: 'Fähigkeiten laden 4% schneller', max: 5, cost: [60, 120, 200, 320, 480] },
];

// ---------------------------------------------------------------------
//  Gegner
//  hp/dmg wachsen mit der Zeit: * (1 + HP_SCALE_PER_MIN * Minuten)
// ---------------------------------------------------------------------
const HP_SCALE_PER_MIN = 0.16;
const DMG_SCALE_PER_MIN = 0.06;
const ENEMIES = {
  imp:    { name: 'Kapuzling', sprite: 'imp', hp: 16, speed: 36, dmg: 7, xp: 1, r: 6, gold: 0.03 },
  bat:    { name: 'Sumpffledermaus', sprite: 'bat', hp: 9, speed: 60, dmg: 5, xp: 1, r: 5, gold: 0.02, wobble: true },
  runner: { name: 'Messerkapuze', sprite: 'runner', hp: 14, speed: 64, dmg: 8, xp: 2, r: 6, gold: 0.04 },
  brute:  { name: 'Hornträger', sprite: 'brute', hp: 95, speed: 27, dmg: 16, xp: 6, r: 9, gold: 0.15, heavy: 0.75 },
  caster: { name: 'Funkenpriester', sprite: 'caster', hp: 30, speed: 32, dmg: 6, xp: 4, r: 6, gold: 0.08,
            ranged: { range: 140, cd: 2.6, dmg: 9, speed: 95 } },
  boss1:  { name: 'Schädelfürst', sprite: 'boss', hp: 2400, speed: 30, dmg: 22, xp: 80, r: 18, gold: 1, boss: true, heavy: 1 },
  boss2:  { name: 'Knochenkönig', sprite: 'boss2', hp: 12000, speed: 34, dmg: 30, xp: 200, r: 22, gold: 1, boss: true, heavy: 1 },
};

// Spawn-Tabelle: ab Zeitpunkt t (Sekunden) gilt rate (Gegner/Sekunde), max (gleichzeitig) und mix (Gewichte)
const WAVES = [
  { t: 0,   rate: 1.2, max: 40,  mix: { imp: 1 } },
  { t: 45,  rate: 2.0, max: 70,  mix: { imp: 3, bat: 2 } },
  { t: 120, rate: 2.8, max: 100, mix: { imp: 3, bat: 2, runner: 1 } },
  { t: 200, rate: 3.4, max: 130, mix: { imp: 2, bat: 1, runner: 2, brute: 1 } },
  { t: 300, rate: 4.0, max: 160, mix: { imp: 2, runner: 2, brute: 1, caster: 1 } },
  { t: 420, rate: 5.0, max: 200, mix: { imp: 2, bat: 2, runner: 2, brute: 1, caster: 1 } },
  { t: 540, rate: 6.0, max: 240, mix: { imp: 1, bat: 2, runner: 3, brute: 2, caster: 2 } },
  { t: 690, rate: 7.5, max: 290, mix: { imp: 1, bat: 1, runner: 3, brute: 3, caster: 2 } },
  { t: 810, rate: 9.0, max: 340, mix: { bat: 2, runner: 3, brute: 3, caster: 3 } },
];
const WAVE_EVENT_EVERY = 60;    // jede Minute: Ring aus Gegnern um den Spieler
const WAVE_EVENT_SIZE = (min) => 16 + min * 4;

const BOSSES = [
  { t: 300, id: 'boss1', hpMult: 1 },
  { t: 600, id: 'boss1', hpMult: 2.6 },
  { t: RUN_LENGTH, id: 'boss2', hpMult: 1, final: true },
];

const ELITE = { chance: 0.006, hpMult: 8, dmgMult: 1.5, scale: 1.4, xpMult: 6 };

// Erfahrung bis zum nächsten Level
const XP_NEED = (lvl) => Math.floor(6 + lvl * 5 + lvl * lvl * 0.35);

const DROPS = { heart: 0.006, magnet: 0.0025 };
const HEART_HEAL = 30;
const GOLD_PER_MINUTE = 4;   // Bonus-Gold am Ende pro überlebter Minute
