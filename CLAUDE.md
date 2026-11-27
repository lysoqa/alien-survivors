# Alien Survivors – Hinweise für Claude

Eigenständiges Survivors-Spiel (Ansicht von oben, Pixel-Art, Gegnerhorden, Level-Up-Karten). Stil nach einem Vorlagenbild des Nutzers: dunkles Lila, giftgrüner Schleim, rote Kapuzen-Gegner, lila Rahmen mit grünen Ecken.
Der Nutzer vibecodet, spricht Deutsch und ist kein Profi. Kurz und verständlich erklären, Antworten auf Deutsch.
**Hat nichts mit Soulgrind/Soulbound zu tun** (ausdrücklicher Nutzerwunsch): keinen Code, keine Mechaniken, keinen Stil von dort übernehmen. Auch kein Code aus Soqa Adventure.

## Starten
- Testen im Browser: `node tools/server.js`, dann http://localhost:8766 (Doppelklick auf `index.html` geht auch).
- Kein Build. `index.html` lädt `js/*.js` als klassische Scripts (gemeinsame globale Variablen, Reihenfolge beachten).
- Keine Bilddateien: alle Sprites sind Pixel-Karten (Strings) in `js/gfx.js`, Töne in `js/sound.js` im Code erzeugt.

## Vom Nutzer festgelegt
- Erster Held **Kynox**: Alien mit 4 Augen. Weitere Helden folgen (Heldenwahl hat Platz dafür).
- Linksklick: grüner Schleim, abwechselnd linke/rechte Hand. Jeder 3. Schuss = Blitzschleim-Kette, sofort, springt auf 4 weitere Gegner (weniger Schaden), Hauptziel immer normaler Schaden.
- Q Black Hole: fliegt zum Mauszeiger, zieht leicht an, leichter Dauerschaden.
- W Schleimschild: läuft er nach 5 s ab, **ohne ganz verbraucht** zu sein, verschießt er Schleimspritzer auf Gegner (Schaden steigt mit dem Rest-Schild).
- E Alien-Tentakel: spawnt vor Kynox, spuckt Gift (Dauerschaden), Vergiftete stecken Nachbarn an.
- R Finalform: Kynox wird groß (`FINAL_SCALE`), keine anderen Fähigkeiten, jeder Linksklick wird zur Blitzkette.
- T Schleimstrahl: Strahl zum Mauszeiger, langsam laufen, sonst nichts benutzbar, großer Schaden.
- Kynox startet nur mit Linksklick. Freischalten nach `UNLOCK_PLAN` (data.js): Level 5 eine aus Q/W/E, Level 10 eine der zwei übrigen, Level 15 die letzte, Level 20 R, Level 25 T. Sonst Werte-Karten (plus Verbesserungen für schon freigeschaltete Fähigkeiten).
- R ist bewusst schwach: jeder Linksklick wird zur Blitzkette (nicht schneller als normal), lange Abklingzeit.
- Steuerung: Modus Maus (Rechtsklick/Pfeiltasten laufen, Q W E R T) oder WASD (WASD laufen, Fähigkeiten auf 1-5). Umschalten unter Steuerung oder in der Pause, gespeichert als `SAVE.controls`.
- Leertaste = Dash (`DASH` in data.js, 10 s Abklingzeit, kurz unverwundbar). Autoschuss im Titelmenü/Pause (`SAVE.autofire`).
- Level-Up-Karten sind beim Öffnen `LEVELUP_LOCK` s gesperrt (nicht aus Versehen klicken). Vergiftete Gegner werden nur grün eingefärbt (`POISON_TINT`), kein Kasten.
- Testmodus: `index.html#boss` startet kurz vor dem ersten Boss, unverwundbar.

## Technik
- Interne Auflösung 640x360 (`W`, `H` in `gfx.js`), wird pixelig auf das Fenster skaliert.
- Ablauf: `SCREEN` (title/hero/labor/help/game) in `ui.js`, im Spiel `G.state` (play/choice/pause/over).
- Ein Lauf dauert 15:00 (`RUN_LENGTH`), Bosse bei 5:00 und 10:00, Endboss bei 15:00, Sieg wenn er fällt.
- Spielstand: `localStorage['alien-survivors-save']` (Gold, Labor-Stufen, Statistik, Ton).

| Datei | Inhalt |
|---|---|
| `js/data.js` | **Alle Werte**: Held, Fähigkeiten, Level-Up-Karten, Labor, Gegner, Wellen, Bosse, Erfahrung |
| `js/gfx.js` | Farben, Sprite-Karten, Pixel-Schrift, Boden, Rahmen, Symbole |
| `js/music.js` | Musik (Alien-Synthwave im Code erzeugt): Stücke `menu`, `game`, `boss`, Lautstärke `MUSIC_VOLUME` |
| `js/sound.js` | Töne (Ton aus = auch Musik aus) |
| `js/game.js` | Logik: Lauf, Fähigkeiten, Gegner-KI, Bosse, Geschosse, Beute, Level-Up, Ende |
| `js/render.js` | Welt, Effekte und HUD zeichnen |
| `js/ui.js` | Menüs, Level-Up-Karten, Pause, Spielende |
| `js/main.js` | Eingabe, Spielstand, Schleife; `GAME_VERSION` steht in `data.js` |

## Testen
Im Browser-Pane mit `node tools/server.js`. Szenarien per JavaScript: `startGame('kynox'); G.t = 290;` (kurz vor Boss). Unverwundbar: `damagePlayer = () => {}`. Nach Tests `localStorage.removeItem('alien-survivors-save')`.
Der Nutzer testet das Spielgefühl selbst. Balance-Werte immer in `data.js` bündeln und sagen, wo sie stehen.

## Releases (Soqa Launcher)
Repo `lysoqa/alien-survivors` (öffentlich). Seit Soqa Launcher 0.9.0 im Regal; der Launcher holt das Spiel aus dem neuesten Release (Eintrag in `C:/Users/lk24/Projekte/Soulgrind/src/games.default.json`, dort liegt nur der Launcher-Code).
1. `GAME_VERSION` in `js/data.js` erhöhen, committen, pushen. Commits mit `339582153+lysoqa@users.noreply.github.com`, nie mit privater E-Mail.
2. Zip: `C:\Windows\System32\tar.exe -a -cf AlienSurvivors-<version>.zip index.html js`
3. `gh release create v<version> AlienSurvivors-<version>.zip --title "Alien Survivors <version>" --notes-file notes-<version>.md`. Patch Notes auf Deutsch, für Spieler.
