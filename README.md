# Helden-Ausbruch

**Helden-Ausbruch** ist ein kindgerechtes Rush-Hour-/Schiebepuzzle (6–10 Jahre):
Schiebe Kisten und Klick-Bots nur geradeaus zur Seite und bringe den Helden zum
Ausgang. Kein Timer, kein Game Over, keine Werbung, kein Konto – einfach spielen.

**Spielen / Installieren:** https://mayd1981.github.io/heldenausbruch/

**Spielstart:** `index.html` im Browser öffnen (Doppelklick genügt) – der komplette
Spielcode steckt in **einer** HTML-Datei, inklusive Schriften, Grafiken, Leveln und
Erfolgs-Sound. Es wird nichts aus dem Netz geladen.

**Als installierbare App (PWA):** Über einen Webserver mit HTTPS (z. B. GitHub Pages,
Netlify) oder lokal über `http://localhost` aufrufen – dann lässt sich Helden-Ausbruch
auf Handy/Tablet/Desktop installieren und funktioniert danach offline. Die Datei
direkt per Doppelklick (`file://`) kann spielen, aber nicht installieren, weil Browser
Service Worker auf `file://` nicht erlauben.

## Funktionen

- **150 Level in 10 Welten** mit je 15 Leveln und einem eigenen Helden:
  1. **Labor** (Level 1–15) – Komet · Schieben & Ausgang (5×5, 3–4 Teile)
  2. **Hafen** (Level 16–30) – Welle · **Schalter & Tor** (5×5, ab Level 23 6×6)
  3. **Raumstation** (Level 31–45) – Kosmo · **Rutschfelder** (5×5, ab Level 38 6×6)
  4. **Dschungel-Basis** (Level 46–60) – Ranke · **Leuchtkäfer** als freiwilliges Sammelziel (5×5, ab Level 53 6×6)
  5. **Schurken-Zentrale** (Level 61–75) – Lumi · **Klick-Bot-Tor** (5×5, ab Level 66 6×6)
  6. **Wüstenstadt** (Level 76–90) – Kiesel · **Doppel-Schalter** (6×6, 5–7 Teile)
  7. **Eishöhle** (Level 91–105) – Flocke · **Rutschfelder & Schalter** (6×6, 1–2 Wände)
  8. **Vulkaninsel** (Level 106–120) – Funke · **Schlüssel & Tor** (6×6, 1–2 Wände)
  9. **Spielzeugfabrik** (Level 121–135) – Pippa · **Klick-Bot & Rutschfelder** (6×6, 1–2 Wände)
  10. **Wolkenfestung** (Level 136–150) – Wolke · **Finale: Doppel-Schalter & Rutschfelder** (6×6, 2–3 Wände)
- **Schwierigkeit zieht an:** Die neuen Welten sind alle 6×6, haben mehr Teile, längere Optimalzüge, Pflichtblocker, kombinierte Mechaniken und statische **Wände** (nicht betretbar) – die alten 75 Level bleiben unverändert spielbar.
- **Leicht verständliche Mechanik:** Teile bewegen sich nur waagerecht bzw. senkrecht.
  Der Held (roter Stern) muss rechts durch das Ausgangstor.
- **Hilfen ohne Strafe:** großer **Tipp**-Button (zeigt den optimalen nächsten Zug),
  **Zurück** (Undo) und **Neu** (Level neu starten). Sterne richten sich nur nach
  den Zügen: ★★★ bei höchstens `Optimalzüge + 2`, ★★ bei `+ 6`, sonst ★.
  Jedes Level bleibt auch mit einem Stern spielbar; kein Level ist gesperrt außer
  dem nächsten in der Reihenfolge.
- **Ohne Lesen bedienbar:** alle wichtigen Buttons haben große Symbole; kurze
  deutsche Sprachausgabe (optional) erklärt Welten und Tipp; Vorlesen-Knopf in der
  Weltkarte. Bei erfolgreichem Level ertönt ein eigener Erfolgs-Sound (KI-generierte
  Sprachdatei, als MP3 direkt in der HTML eingebettet). Ton/Stimme lässt sich oben
  rechts jederzeit ausschalten – dann bleibt auch der Erfolgs-Sound stumm.
- **Barrierefrei:** Farben **und** Symbole pro Teil, große Touchflächen (≥ 44 px,
  auf 320 px auch bei 6×6), Hell-/Dunkelmodus nach Geräteeinstellung,
  `prefers-reduced-motion`, Fokusringe, Tastaturbedienung, Fokusfallen in Dialogen,
  Screenreader-Beschriftungen und Live-Meldungen.
- **Originale Comic-Welt:** eigenständige Helden, Prof. Pfusch und Klick-Bots im
  bunten Comic-Look – **keine** Figuren, Namen oder Logos bestehender Marken.
- **Lokal & offline:** Fortschritt, Sterne, Bestwerte, Ton-Einstellung und das
  laufende Level liegen nur auf dem Gerät (`localStorage`, Schlüssel
  `heldenausbruch.v1`). Kein Server, kein Tracking, kein Konto.
- **Installierbare PWA:** installierbar auf Android (Chrome), iPhone/iPad (Safari)
  und Desktop; nach dem ersten Laden ist das Spiel offline spielbar (Service Worker
  `sw.js`, Cache `heldenausbruch-<Version>`).

## Als App installieren

- **Android (Chrome/Edge):** Seite öffnen → Menü (⋮) → **App installieren** bzw.
  **Zum Startbildschirm hinzufügen**.
- **iPhone/iPad (Safari):** Seite öffnen → Teilen-Symbol → **Zum Home-Bildschirm**.
- **Desktop (Chrome/Edge):** Symbol in der Adressleiste (Installieren) oder Menü →
  **Diese Seite als App installieren**.

Nach einem Update genügt ein Neuladen der App, damit der neue Offline-Cache greift.
Die Versionsnummer steht in `version.js` und wird bei jeder Änderung an
ausgelieferten Dateien erhöht; der Service Worker legt dann einen neuen Cache an
und löscht den alten.

## Steuerung

- **Finger/Maus:** Teil ziehen – es rastet entlang seiner Achse ein. Tippen wählt
  ein Teil aus; die großen Pfeiltasten unter dem Brett schieben es dann schrittweise.
- **Tastatur:** `Tab` wählt ein Teil, Pfeiltasten schieben es (passend zur Achse),
  `Enter`/`Leertaste` wählt aus und sagt die Beschreibung an.
- **Tipp / Zurück / Neu / Level** unten; **Hilfe (?)** und **Ton/Stimme** oben rechts.

## Welten-Mechaniken im Detail

| Welt | Idee | Regel |
|---|---|---|
| 2 · Hafen | Schalter & Tor | Das Ausgangsloch ist verriegelt. Fährt ein beliebiges Teil über den gelben Schalter, öffnet sich das Tor dauerhaft. |
| 3 · Raumstation | Rutschfelder | Bleibt ein Teil auf einem blauen Rutschfeld stehen, rutscht es in derselben Richtung weiter, bis es kein Rutschfeld mehr berührt oder anstößt. |
| 4 · Dschungel-Basis | Leuchtkäfer | Der leuchtende Käfer ist ein freiwilliges Extra. Wird er von einem Teil überfahren, wird er für das Level gutgeschrieben – für den Sieg ist er nicht nötig. |
| 5 · Schurken-Zentrale | Klick-Bot-Tor | Der Klick-Bot sitzt auf einer Zwei-Felder-Schiene am Ausgang und hüpft nach jedem Zug auf die andere Seite – wenn dort Platz ist. Ist das andere Feld besetzt, wartet er. |
| 6 · Wüstenstadt | Doppel-Schalter | Erst wenn beide gelben Schalter überfahren wurden, öffnet sich das Ausgangstor dauerhaft. |
| 7 · Eishöhle | Rutschfelder & Schalter | Rutschfelder ziehen Teile weiter; ein Schalter öffnet das Tor. Wände sind blockiert. |
| 8 · Vulkaninsel | Schlüssel & Tor | Ein goldenes Schlüsselfeld wird beim Überfahren eingesammelt und öffnet das Ausgangstor. Wände blockieren. |
| 9 · Spielzeugfabrik | Klick-Bot & Rutschfelder | Der Klick-Bot hüpft wie gewohnt; zusätzlich rutschen Teile über Rutschfelder. Wände blockieren. |
| 10 · Wolkenfestung | Finale | Beide Schalter und Rutschfelder müssen zusammen gelöst werden; 2–3 Wände versperren den Weg. |

## Entwicklung

- **Ein-Datei-Spiel:** `index.html` enthält HTML, CSS, JS, Leveldaten, Schriften
  (Bangers, Comic Neue, Nunito – SIL Open Font License 1.1) und den Erfolgs-Sound
  inline. Keine Bibliotheken, keine externen Requests.
- **PWA-Dateien:** `manifest.webmanifest`, `sw.js`, `version.js` und `icons/`
  (`icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`). Sie werden
  nur für Installation/Offline-Cache gebraucht; das Spiel selbst bleibt eine
  HTML-Datei.
- **Kern (`CORE`)** im Skript: Regeln, BFS-Solver (auch für Tipps), Sternenlogik,
  Speicher-Sanitizing und ein deterministischer Level-Generator mit
  `GENERATOR_VERSION = 2` (Welten 1–5 behalten ihre v1-Seeds und damit exakt ihre
  bisherigen Level; Welten 6–10 nutzen v2). Die 150 ausgelieferten Level sind mit
  diesem Generator erzeugt, per BFS auf Lösbarkeit/Optimalzüge und tatsächlich
  genutzte Mechaniken geprüft und eingebettet; der Generator liefert für jedes
  Level exakt dieselben Daten.
- **Tests (im Repo):**
  ```bash
  node --test tests/helden-core.test.js tests/helden-contrast.test.js tests/helden-pwa.test.js
  ```
  Geprüft werden u. a. alle 150 Level samt Optimalzügen und Mechaniken, Generator-
  Determinismus, Handmechaniken, Speicherlogik, Kontraste (hell/dunkel), die
  Figuren-Palette sowie Manifest, Icons und Service-Worker-Konfiguration.
- **Version:** 1.2.0 (Fußzeile liest die Version aus `version.js`). Bei jeder
  Änderung an ausgelieferten Dateien `version.js` erhöhen (z. B. `1.1.1`), damit
  der Service Worker den neuen Cache `heldenausbruch-<Version>` anlegt und alte
  eigene Caches löscht (fremde Caches anderer Apps bleiben erhalten). Ein Reload nach dem Update holt die neue Fassung.
- **Deploy:** Als statische Seite gedacht (GitHub Pages aus `main` / Root oder
  jeder HTTPS-Webserver); alle Pfade sind relativ, daher läuft die App auch in
  einem Unterordner.

## Rechtliches / Hinweis zur Gestaltung

Der Comic-Look ist von klassischen Superhelden-Comics inspiriert, aber alle
Figuren (Komet, Welle, Kosmo, Ranke, Lumi, Kiesel, Flocke, Funke, Pippa, Wolke, Prof. Pfusch, Klick-Bots), Namen,
Symbole und Illustrationen sind eigenständige Erfindungen für dieses Spiel.
Es werden keine Marvel-Figuren, -Namen oder -Logos verwendet oder nachgeahmt.
Vor einer Veröffentlichung sollten Namen und Gestaltung wie geplant rechtlich
geprüft werden.
