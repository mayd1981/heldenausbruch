'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const HTML_PATH = path.resolve(__dirname, '..', 'index.html');

function loadApp() {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m, 'index.html enthÃ¤lt einen <script>-Block');
  const mod = { exports: {} };
  new Function('module', m[1])(mod);
  return mod.exports.core;
}

function baseLevel(overrides) {
  return Object.assign({
    id: 1, world: 0, size: 5, heroRow: 2, heroCol: 0, pieces: [],
    gateCell: null, switchCell: null, ice: [], collectible: null, rail: null, minMoves: 2,
  }, overrides || {});
}

test('Struktur: 10 Welten, 150 Level, Metadaten und Mechanik-Schema', () => {
  const core = loadApp();
  assert.equal(core.WORLD_COUNT, 10);
  assert.equal(core.LEVELS_PER_WORLD, 15);
  assert.equal(core.TOTAL_LEVELS, 150);
  assert.equal(core.WORLDS.length, 10);
  assert.deepEqual(core.WORLDS.map((w) => w.name), [
    'Labor', 'Hafen', 'Raumstation', 'Dschungel-Basis', 'Schurken-Zentrale',
    'Wüstenstadt', 'Eishöhle', 'Vulkaninsel', 'Spielzeugfabrik', 'Wolkenfestung',
  ]);
  assert.deepEqual(core.WORLDS.map((w) => w.hero), [
    'Komet', 'Welle', 'Kosmo', 'Ranke', 'Lumi', 'Kiesel', 'Flocke', 'Funke', 'Pippa', 'Wolke',
  ]);
  assert.ok(core.WORLDS[2].mechanicText.includes('kein Rutschfeld mehr berührt'), 'Rutschfeld-Regeltext vollständig');
  assert.equal(core.PIECE_PALETTE.length, 8);

  for (let lv = 1; lv <= core.TOTAL_LEVELS; lv++) {
    const level = core.getLevel(lv);
    assert.ok(level, `Level ${lv} vorhanden`);
    assert.equal(level.id, lv);
    assert.equal(level.world, Math.floor((lv - 1) / 15));
    const idx = (lv - 1) % 15;
    const expectedSize = level.world === 0 ? 5
      : level.world >= 5 ? 6
      : level.world === 4 ? (idx < 5 ? 5 : 6)
      : (idx < 7 ? 5 : 6);
    assert.equal(level.size, expectedSize, `Level ${lv} Größe`);
    assert.ok(level.minMoves >= 2, `Level ${lv} minMoves >= 2`);
    assert.ok(level.heroCol + 2 <= level.size, `Level ${lv} Held passt`);
    assert.ok(!(level.heroCol >= level.size - 2), `Level ${lv} Held startet nicht am Ziel`);
    assert.ok(Array.isArray(level.pieces) && level.pieces.length >= 2, `Level ${lv} blocker`);
    for (const p of level.pieces) {
      assert.ok(['h', 'v'].includes(p.dir));
      assert.ok([2, 3].includes(p.len));
      assert.ok(['crate', 'bot'].includes(p.kind));
      assert.ok(p.r >= 0 && p.c >= 0);
      if (p.dir === 'h') { assert.ok(p.c + p.len <= level.size); assert.ok(p.r < level.size); }
      else { assert.ok(p.r + p.len <= level.size); assert.ok(p.c < level.size); }
    }
    const initial = core.initialState(level);
    assert.equal(core.validateState(level, initial), true, `Level ${lv} Initialzustand gültig`);
    const exit = level.heroRow * level.size + (level.size - 1);
    const walls = level.walls || [];
    const switchCells = level.switchCells || [];
    for (const w of walls) {
      assert.ok(Number.isInteger(w) && w >= 0 && w < level.size * level.size, `Level ${lv} Wand gültig`);
    }
    assert.equal(new Set(walls).size, walls.length, `Level ${lv} Wände eindeutig`);

    if (level.world === 1) {
      assert.equal(level.gateCell, exit, `Level ${lv} Tor am Ausgang`);
      assert.ok(Number.isInteger(level.switchCell) && level.switchCell !== level.gateCell);
      assert.equal(level.ice.length, 0); assert.equal(level.collectible, null); assert.equal(level.rail, null);
    } else if (level.world === 5) {
      assert.equal(level.gateCell, exit);
      assert.equal(level.switchCell, null);
      assert.equal(switchCells.length, 2, `Level ${lv} Doppel-Schalter`);
      assert.notEqual(switchCells[0], switchCells[1]);
      for (const c of switchCells) {
        assert.ok(Number.isInteger(c) && c !== exit && !walls.includes(c), `Level ${lv} Schalter frei`);
      }
      assert.equal(level.ice.length, 0); assert.equal(level.collectible, null); assert.equal(level.rail, null);
      assert.equal(level.keyCell, null);
    } else if (level.world === 6) {
      assert.equal(level.gateCell, exit);
      assert.ok(Number.isInteger(level.switchCell) && level.switchCell !== exit && !walls.includes(level.switchCell));
      assert.equal(level.ice.length >= 2, true, `Level ${lv} Rutschfelder`);
      assert.equal(new Set(level.ice).size, level.ice.length);
      assert.ok(walls.length >= 1 && walls.length <= 2, `Level ${lv} Wände`);
      assert.equal(level.rail, null); assert.equal(level.collectible, null); assert.equal(level.keyCell, null);
    } else if (level.world === 7) {
      assert.equal(level.gateCell, exit);
      assert.equal(level.switchCell, null);
      assert.equal(switchCells.length, 0);
      assert.ok(Number.isInteger(level.keyCell) && level.keyCell !== exit && !walls.includes(level.keyCell), `Level ${lv} Schlüssel`);
      assert.equal(level.ice.length, 0); assert.equal(level.rail, null); assert.equal(level.collectible, null);
      assert.ok(walls.length >= 1 && walls.length <= 2, `Level ${lv} Wände`);
    } else if (level.world === 4) {
      assert.ok(Array.isArray(level.rail) && level.rail.length === 2, `Level ${lv} Schiene`);
      assert.equal(level.rail[0], exit);
      assert.ok([-1, 1].includes(Math.floor(level.rail[1] / level.size) - level.heroRow));
      assert.equal(level.rail[1] % level.size, level.size - 1);
      assert.equal(level.gateCell, null); assert.equal(level.switchCell, null);
      assert.equal(level.ice.length, 0); assert.equal(level.collectible, null);
    } else if (level.world === 8) {
      assert.ok(Array.isArray(level.rail) && level.rail.length === 2, `Level ${lv} Schiene`);
      assert.equal(level.rail[0], exit);
      assert.ok([-1, 1].includes(Math.floor(level.rail[1] / level.size) - level.heroRow));
      assert.equal(level.rail[1] % level.size, level.size - 1);
      assert.ok(level.ice.length >= 2, `Level ${lv} Rutschfelder`);
      assert.equal(new Set(level.ice).size, level.ice.length);
      assert.equal(level.gateCell, null); assert.equal(level.switchCell, null); assert.equal(level.collectible, null);
      assert.ok(walls.length >= 1 && walls.length <= 2, `Level ${lv} Wände`);
    } else if (level.world === 9) {
      assert.equal(level.gateCell, exit);
      assert.equal(level.switchCell, null);
      assert.equal(switchCells.length, 2, `Level ${lv} Doppel-Schalter`);
      assert.notEqual(switchCells[0], switchCells[1]);
      for (const c of switchCells) {
        assert.ok(Number.isInteger(c) && c !== exit && !walls.includes(c), `Level ${lv} Schalter frei`);
      }
      assert.ok(level.ice.length >= 2, `Level ${lv} Rutschfelder`);
      assert.ok(walls.length >= 2 && walls.length <= 3, `Level ${lv} Wände`);
      assert.equal(level.rail, null); assert.equal(level.collectible, null); assert.equal(level.keyCell, null);
    } else if (level.world === 2) {
      assert.equal(level.gateCell, null); assert.equal(level.switchCell, null);
      assert.ok(level.ice.length >= 2, `Level ${lv} Rutschfelder`);
      assert.equal(level.collectible, null); assert.equal(level.rail, null);
    } else if (level.world === 3) {
      assert.equal(level.gateCell, null); assert.equal(level.switchCell, null);
      assert.equal(level.ice.length, 0);
      assert.ok(Number.isInteger(level.collectible), `Level ${lv} Leuchtkäfer`);
      assert.equal(level.rail, null);
    } else {
      assert.equal(level.gateCell, null); assert.equal(level.switchCell, null);
      assert.equal(level.ice.length, 0); assert.equal(level.collectible, null); assert.equal(level.rail, null);
    }
    if (level.world < 5) {
      assert.equal(level.walls, undefined, 'Alte Welten behalten ihr Level-Schema');
      assert.equal(level.switchCells, undefined);
      assert.equal(level.keyCell, undefined);
    }
  }
});

test('Alle 150 Level sind lösbar, minMoves stimmt, Lösungen sind gültig und Mechaniken greifen', () => {
  const core = loadApp();
  const unique = new Set();
  for (let lv = 1; lv <= core.TOTAL_LEVELS; lv++) {
    const level = core.getLevel(lv);
    const start = core.initialState(level);
    assert.equal(core.isWon(level, start), false, `Level ${lv} startet ungelÃ¶st`);
    const res = core.solve(level, start);
    assert.ok(res, `Level ${lv} lÃ¶sbar`);
    assert.equal(res.distance, level.minMoves, `Level ${lv} minMoves`);
    assert.equal(res.solution.length, level.minMoves);
    let state = core.cloneState(start);
    let slides = 0, gateOpened = false, collectedNow = false, keyCollected = false, switchHits = 0;
    for (const mv of res.solution) {
      const tr = core.applyMove(level, state, mv);
      assert.ok(tr, `Level ${lv} Zug ${JSON.stringify(mv)} gültig`);
      assert.equal(tr.move.piece, mv.piece);
      state = tr.state;
      assert.equal(core.validateState(level, state), true, `Level ${lv} Zustand nach Zug gültig`);
      if (tr.slid) slides++;
      if (tr.gateOpened) gateOpened = true;
      if (tr.collectedNow) collectedNow = true;
      if (tr.keyCollected) keyCollected = true;
      if (tr.switchPressed) switchHits++;
    }
    assert.equal(core.isWon(level, state), true, `Level ${lv} gewonnen`);
    if (level.world === 1) {
      assert.equal(state.gateOpen, true, `Level ${lv} Tor geöffnet`);
      assert.equal(gateOpened, true, `Level ${lv} Schalter ausgelöst`);
    }
    if (level.world === 2) {
      assert.ok(slides >= 1, `Level ${lv} mindestens ein Rutschfeld-Effekt in der Optimal-Lösung`);
    }
    if (level.world === 3) {
      const col = core.solve(level, start, { requireCollectible: true });
      assert.ok(col, `Level ${lv} Leuchtkäfer einsammelbar`);
      assert.ok(col.distance <= res.distance + 4, `Level ${lv} Leuchtkäfer schaffbar mit kleinem Umweg`);
      let cs = core.cloneState(start);
      for (const mv of col.solution) cs = core.applyMove(level, cs, mv).state;
      assert.equal(cs.collected, true);
      assert.equal(core.isWon(level, cs), true);
    }
    if (level.world === 4) {
      assert.equal(state.gatePos, 1, `Level ${lv} Klick-Bot am Ende auf der anderen Schiene`);
    }
    if (level.world === 5) {
      assert.equal(state.gateOpen, true, `Level ${lv} Tor geöffnet`);
      assert.equal(state.switches, 3, `Level ${lv} beide Schalter gedrückt`);
      assert.ok(switchHits >= 1, `Level ${lv} Schalter ausgelöst`);
    }
    if (level.world === 6) {
      assert.equal(state.gateOpen, true, `Level ${lv} Tor geöffnet`);
      assert.equal(gateOpened, true, `Level ${lv} Schalter ausgelöst`);
      assert.ok(slides >= 1, `Level ${lv} Rutschfeld genutzt`);
    }
    if (level.world === 7) {
      assert.equal(state.collected, true, `Level ${lv} Schlüssel eingesammelt`);
      assert.equal(state.gateOpen, true, `Level ${lv} Tor geöffnet`);
      assert.equal(keyCollected, true, `Level ${lv} Schlüssel-Schritt`);
    }
    if (level.world === 8) {
      assert.equal(state.gatePos, 1, `Level ${lv} Klick-Bot am Ende auf der anderen Schiene`);
      assert.ok(slides >= 1, `Level ${lv} Rutschfeld genutzt`);
    }
    if (level.world === 9) {
      assert.equal(state.gateOpen, true, `Level ${lv} Tor geöffnet`);
      assert.equal(state.switches, 3, `Level ${lv} beide Schalter gedrückt`);
      assert.ok(slides >= 1, `Level ${lv} Rutschfeld genutzt`);
    }
    const sig = JSON.stringify({ size: level.size, heroRow: level.heroRow, heroCol: level.heroCol, pieces: level.pieces, gateCell: level.gateCell, switchCell: level.switchCell, ice: level.ice, collectible: level.collectible, rail: level.rail, walls: level.walls || [], switchCells: level.switchCells || [], keyCell: level.keyCell === undefined ? null : level.keyCell });
    assert.ok(!unique.has(sig), `Level ${lv} ist ohne Doppelung`);
    unique.add(sig);
  }
});

test('Generator ist deterministisch und erzeugt die eingebetteten Level', () => {
  const core = loadApp();
  assert.equal(core.GENERATOR_VERSION, 2);
  for (let lv = 1; lv <= core.TOTAL_LEVELS; lv++) {
    const generated = core.generateLevel(lv);
    assert.deepEqual(generated, core.getLevel(lv), `Level ${lv} Generator == eingebettet`);
    assert.deepEqual(core.generateLevel(lv), generated, `Level ${lv} zweimal gleich`);
  }
});

test('Grundmechanik: Schieben, Blockieren, Rand und Ziel', () => {
  const core = loadApp();
  const level = baseLevel({ pieces: [{ r: 1, c: 3, len: 2, dir: 'v', kind: 'crate' }] });
  const start = core.initialState(level);
  assert.equal(core.maxSteps(level, start, 0, 1), 1, 'Held wird vom senkrechten Teil blockiert');
  assert.equal(core.maxSteps(level, start, 0, -1), 0, 'Held am linken Rand');
  assert.equal(core.maxSteps(level, start, 1, -1), 1, 'Kiste kann nach oben');
  assert.equal(core.maxSteps(level, start, 1, 1), 2, 'Kiste kann nach unten ausweichen');

  assert.equal(core.applyMove(level, start, { piece: 0, dir: 1, steps: 2 }), null, 'Zug durch Blocker ungÃ¼ltig');
  assert.equal(core.applyMove(level, start, { piece: 1, dir: 1, steps: 3 }), null, 'Zug Ã¼ber den Rand ungÃ¼ltig');
  assert.equal(core.applyMove(level, start, { piece: 1, dir: 1, steps: 0 }), null, 'Nullschritt ungÃ¼ltig');
  const up = core.applyMove(level, start, { piece: 1, dir: -1, steps: 1 });
  assert.ok(up);
  assert.equal(up.won, false);
  assert.equal(up.state.pos[1], 3);
  assert.equal(core.maxSteps(level, up.state, 0, 1), 3, 'Held frei bis zum Rand');
  const win = core.applyMove(level, up.state, { piece: 0, dir: 1, steps: 3 });
  assert.ok(win && win.won);
  assert.equal(win.state.pos[0], core.winPos(level));
  assert.equal(core.isWon(level, win.state), true);
  assert.equal(core.applyMove(level, up.state, { piece: 0, dir: 1, steps: 4 }), null, 'nicht Ã¼ber den Rand');
  // Ein Teil bewegt sich nur entlang seiner eigenen Achse (Richtungsvorzeichen Â±1).
  const down1 = core.applyMove(level, start, { piece: 1, dir: 1, steps: 1 });
  assert.ok(down1 && !down1.won);
  assert.equal(down1.state.pos[1], 13);
});

test('Rutschfelder: Teil rutscht weiter, bis es frei ist oder anstÃ¶ÃŸt', () => {
  const core = loadApp();
  // Held Reihe 3 (Index 2), Rutschfelder auf Spalte 2 und 3 dieser Reihe (Zellen 11 und 12).
  const level = baseLevel({ ice: [11, 12] });
  const start = core.initialState(level);
  assert.equal(start.pos[0], 10);
  const tr = core.applyMove(level, start, { piece: 0, dir: 1, steps: 1 });
  assert.ok(tr);
  assert.equal(tr.slid, true, 'Rutschfeld hat ausgelÃ¶st');
  assert.equal(tr.finalPos, 13, 'bis ans rechte Ende durchgerutscht');
  assert.equal(tr.won, true);

  // Mit Blocker direkt hinter dem Rutschfeld stoppt das Teil dort.
  const blocked = baseLevel({
    pieces: [{ r: 1, c: 3, len: 2, dir: 'v', kind: 'crate' }],
    ice: [11, 12],
  });
  const bs = core.initialState(blocked);
  const btr = core.applyMove(blocked, bs, { piece: 0, dir: 1, steps: 1 });
  assert.ok(btr);
  assert.equal(btr.finalPos, 11, 'Rutsch stoppt vor dem Blocker');
  assert.equal(btr.slid, false);
  assert.equal(btr.won, false);

  // Ein einzelnes Rutschfeld ohne Platz danach rutscht nicht weiter.
  const noSlide = baseLevel({ ice: [14] });
  const ns = core.applyMove(noSlide, core.initialState(noSlide), { piece: 0, dir: 1, steps: 3 });
  assert.ok(ns && ns.won);
  assert.equal(ns.slid, false);
});

test('Schalter & Tor: Tor blockiert den Ausgang, Schalter Ã¶ffnet dauerhaft', () => {
  const core = loadApp();
  const level = baseLevel({ world: 1, gateCell: 14, switchCell: 12 });
  const start = core.initialState(level);
  assert.equal(core.maxSteps(level, start, 0, 1), 2, 'geschlossenes Tor blockiert den Ausgang');
  assert.equal(core.isWon(level, start), false);
  // Held fÃ¤hrt Ã¼ber den Schalter (Ziel Spalte 2) und Ã¶ffnet das Tor.
  const t1 = core.applyMove(level, start, { piece: 0, dir: 1, steps: 2 });
  assert.ok(t1);
  assert.equal(t1.gateOpened, true);
  assert.equal(t1.won, false, 'noch nicht am Ausgang');
  assert.equal(t1.state.gateOpen, true);
  assert.equal(core.maxSteps(level, t1.state, 0, 1), 1, 'Tor jetzt frei');
  const t2 = core.applyMove(level, t1.state, { piece: 0, dir: 1, steps: 1 });
  assert.ok(t2 && t2.won);
  assert.equal(t2.state.gateOpen, true);
  // Undo-taugliche Klonbarkeit
  const snapshot = core.cloneState(start);
  snapshot.pos[0] = 11;
  assert.equal(start.pos[0], 10, 'Klon ist unabhÃ¤ngig');
  // Tor bleibt auch nach weiterem Zug offen
  const t3 = core.applyMove(level, t1.state, { piece: 0, dir: -1, steps: 1 });
  assert.equal(t3.state.gateOpen, true);
});

test('LeuchtkÃ¤fer: optionales Sammelziel, wird bei Ãœberfahren eingesammelt', () => {
  const core = loadApp();
  const level = baseLevel({ world: 3, collectible: 12 });
  const start = core.initialState(level);
  const tr = core.applyMove(level, start, { piece: 0, dir: 1, steps: 3 });
  assert.ok(tr && tr.won);
  assert.equal(tr.collectedNow, true);
  assert.equal(tr.state.collected, true);
  // Optional: auch ohne Sammeln wÃ¤re das Ziel erreichbar (Sweep Ã¼ber Zelle 12 unvermeidbar hier,
  // deshalb zweites Layout mit LeuchtkÃ¤fer auÃŸerhalb der Heldenreihe).
  const level2 = baseLevel({
    world: 3, collectible: 0,
    pieces: [{ r: 0, c: 2, len: 2, dir: 'h', kind: 'crate' }],
  });
  const s2 = core.initialState(level2);
  const withoutCollect = core.solve(level2, s2);
  assert.ok(withoutCollect && withoutCollect.distance === 1, 'Sieg geht ohne LeuchtkÃ¤fer');
  assert.equal(withoutCollect.finalState.collected, false, 'schneller Sieg sammelt nicht ein');
  const collect = core.solve(level2, s2, { requireCollectible: true });
  assert.ok(collect, 'Sammeln ist trotzdem mÃ¶glich');
  assert.ok(collect.distance > withoutCollect.distance, 'Sammeln kostet hier einen Umweg');
  let cs = s2;
  for (const mv of collect.solution) cs = core.applyMove(level2, cs, mv).state;
  assert.equal(cs.collected, true);
  assert.equal(core.isWon(level2, cs), true);
});

test('Klick-Bot-Tor: hÃ¼pft nach jedem Zug, wenn die andere Schiene frei ist', () => {
  const core = loadApp();
  // Held Reihe 2, Tor am Ausgang (14), Ausweichfeld (9) frei.
  const level = baseLevel({ world: 4, rail: [14, 9] });
  const start = core.initialState(level);
  assert.equal(start.gatePos, 0);
  assert.equal(core.railGateCell(level, start), 14);
  assert.equal(core.maxSteps(level, start, 0, 1), 2, 'Tor blockiert den Ausgang');
  const m1 = core.applyMove(level, start, { piece: 0, dir: 1, steps: 1 });
  assert.ok(m1);
  assert.equal(m1.won, false);
  assert.equal(m1.state.gatePos, 1, 'Bot hÃ¼pft auf die freie Schiene');
  assert.equal(core.railGateCell(level, m1.state), 9);
  assert.equal(core.maxSteps(level, m1.state, 0, 1), 2, 'Ausgang jetzt frei');
  const m2 = core.applyMove(level, m1.state, { piece: 0, dir: 1, steps: 2 });
  assert.ok(m2 && m2.won);
  assert.equal(m2.state.gatePos, 1, 'Sieg beendet den Zug vor dem nÃ¤chsten HÃ¼pfer');
  const res = core.solve(level);
  assert.equal(res.distance, 2);

  // Wenn das Ausweichfeld besetzt ist, bleibt der Bot stehen.
  const blocked = baseLevel({
    world: 4, rail: [14, 9],
    pieces: [{ r: 0, c: 4, len: 2, dir: 'v', kind: 'crate' }],
  });
  const bs = core.initialState(blocked);
  const b1 = core.applyMove(blocked, bs, { piece: 0, dir: 1, steps: 1 });
  assert.ok(b1);
  assert.equal(b1.state.gatePos, 0, 'Bot bleibt auf dem Ausgang');
  assert.equal(b1.won, false);

  // Ist das Ausweichfeld wieder frei, kann der Bot spÃ¤ter hÃ¼pfen.
  const movable = baseLevel({
    world: 4, rail: [14, 9],
    pieces: [{ r: 1, c: 3, len: 2, dir: 'h', kind: 'crate' }],
  });
  const ms = core.initialState(movable);
  assert.equal(core.maxSteps(movable, ms, 1, -1), 3, 'Kiste kann nach links weg');
  const mv1 = core.applyMove(movable, ms, { piece: 1, dir: -1, steps: 1 });
  assert.equal(mv1.state.gatePos, 1, 'nach dem Freimachen hÃ¼pft der Bot');
  assert.equal(core.solve(movable) !== null, true);
});

test('Sternenberechnung: groÃŸzÃ¼gig nach ZÃ¼gen, nie 0 Sterne', () => {
  const core = loadApp();
  const level = { minMoves: 4 };
  assert.equal(core.computeStars(level, 4), 3);
  assert.equal(core.computeStars(level, 6), 3);
  assert.equal(core.computeStars(level, 7), 2);
  assert.equal(core.computeStars(level, 10), 2);
  assert.equal(core.computeStars(level, 11), 1);
  assert.equal(core.computeStars(level, 99), 1);
  assert.equal(core.computeStars(2, 2), 3);
});

test('Hinweis liefert den optimalen nÃ¤chsten Zug ab jedem erreichbaren Zustand', () => {
  const core = loadApp();
  const level = core.getLevel(1);
  const start = core.initialState(level);
  const h = core.hint(level, start);
  assert.ok(h);
  assert.equal(h.distance, level.minMoves);
  assert.equal(h.move.piece, 1);
  assert.equal(h.move.dir, -1);
  // Hinweis aus einem Zwischenzustand
  const afterFirst = core.applyMove(level, start, h.move).state;
  const h2 = core.hint(level, afterFirst);
  assert.ok(h2);
  assert.equal(h2.distance, level.minMoves - 1);
  assert.equal(h2.move.piece, 0);
  assert.equal(h2.move.dir, 1);
  // GelÃ¶st: kein Hinweis mehr
  const solved = core.applyMove(level, afterFirst, h2.move).state;
  assert.equal(core.isWon(level, solved), true);
  assert.equal(core.hint(level, solved), null);
});

test('Speicher: Sanitizing, Bestwerte, Freischaltung und Gesamtsterne', () => {
  const core = loadApp();
  const empty = core.sanitizeStore(null);
  assert.equal(empty.unlocked, 1);
  assert.deepEqual(empty.levels, {});
  assert.equal(empty.current, null);
  assert.deepEqual(empty.introSeen, [false, false, false, false, false, false, false, false, false, false]);
  assert.equal(empty.sound, true);

  const dirty = core.sanitizeStore({
    unlocked: 999,
    levels: {
      1: { stars: 9, bestMoves: 3, collectible: true },
      2: { stars: -1, bestMoves: 'x' },
      999: { stars: 3 },
      foo: { stars: 3 },
    },
    current: { level: 999, state: null },
    introSeen: [true, 1, false],
    sound: false,
  });
  assert.equal(dirty.unlocked, 150);
  assert.equal(dirty.levels['1'].stars, 3);
  assert.equal(dirty.levels['1'].bestMoves, 3);
  assert.equal(dirty.levels['1'].collectible, true);
  assert.equal(dirty.levels['2'].stars, 0);
  assert.equal(dirty.levels['2'].bestMoves, null);
  assert.equal(dirty.levels['999'], undefined);
  assert.equal(dirty.levels['foo'], undefined);
  assert.equal(dirty.current, null);
  assert.deepEqual(dirty.introSeen, [true, true, false, false, false, false, false, false, false, false]);
  assert.equal(dirty.sound, false);

  const store = core.sanitizeStore(null);
  let r = core.recordResult(store, 1, { stars: 2, moves: 8, collectible: false });
  assert.equal(r.newBestMoves, true);
  assert.equal(r.entry.stars, 2);
  assert.equal(r.entry.bestMoves, 8);
  assert.equal(store.unlocked, 2);
  assert.equal(store.current, null);
  r = core.recordResult(store, 1, { stars: 1, moves: 9, collectible: true });
  assert.equal(r.newBestMoves, false);
  assert.equal(r.entry.stars, 2, 'Sterne werden nicht verschlechtert');
  assert.equal(r.entry.bestMoves, 8, 'Bestwert bleibt');
  assert.equal(r.entry.collectible, true, 'LeuchtkÃ¤fer bleibt');
  r = core.recordResult(store, 1, { stars: 3, moves: 6, collectible: false });
  assert.equal(r.newBestMoves, true);
  assert.equal(r.entry.stars, 3);
  assert.equal(r.entry.bestMoves, 6);
  assert.equal(core.totalStars(store), 3);
  // Level 75 schaltet Level 76 frei; Level 150 bleibt Endstand.
  const store2 = core.sanitizeStore({ unlocked: 75, levels: {} });
  core.recordResult(store2, 75, { stars: 1, moves: 20, collectible: false });
  assert.equal(store2.unlocked, 76);
  assert.equal(store2.current, null);
  const store3 = core.sanitizeStore({ unlocked: 150, levels: {} });
  core.recordResult(store3, 150, { stars: 1, moves: 20, collectible: false });
  assert.equal(store3.unlocked, 150);
  // Alte Spielstände mit gelöstem Level 75 bekommen Level 76 automatisch frei.
  const migrated = core.sanitizeStore({ unlocked: 75, levels: { 75: { stars: 2, bestMoves: 12 } }, introSeen: [true, true, true, true, true] });
  assert.equal(migrated.unlocked, 76);
  assert.equal(migrated.introSeen.length, 10);
  assert.equal(migrated.introSeen[4], true);
  assert.equal(migrated.introSeen[5], false);
  const notMigrated = core.sanitizeStore({ unlocked: 75, levels: { 74: { stars: 2, bestMoves: 12 } } });
  assert.equal(notMigrated.unlocked, 75);

  // UngÃ¼ltiger current-Stand wird verworfen, gÃ¼ltiger Ã¼bernommen.
  const lv1 = core.getLevel(1);
  const validState = core.initialState(lv1);
  validState.pos[0] = 11;
  const withCurrent = core.sanitizeStore({ unlocked: 2, levels: {}, current: { level: 1, state: validState, moves: 1 }, introSeen: [true, true, true, true, true], sound: false });
  assert.ok(withCurrent.current);
  assert.equal(withCurrent.current.level, 1);
  assert.equal(withCurrent.current.moves, 1);
  assert.deepEqual(withCurrent.current.state.pos, validState.pos);
  const invalid = core.cloneState(validState);
  invalid.pos = [0, 0, 0];
  const bad = core.sanitizeStore({ unlocked: 1, levels: {}, current: { level: 1, state: invalid, moves: 1 } });
  assert.equal(bad.current, null);
  const badLevel = core.sanitizeStore({ unlocked: 1, levels: {}, current: { level: 2, state: validState, moves: 1 } });
  assert.equal(badLevel.current, null, 'current darf nicht gesperrtes Level sein');
});

test('validateState lehnt Ãœberlappungen, Rand und blockierte Sonderfelder ab', () => {
  const core = loadApp();
  const level = baseLevel({ gateCell: 14, switchCell: 12 });
  const start = core.initialState(level);
  assert.equal(core.validateState(level, start), true);
  const overlap = core.cloneState(start);
  overlap.pos.push(10);
  assert.equal(core.validateState(level, overlap), false);
  const out = core.cloneState(start);
  out.pos[0] = 14;
  assert.equal(core.validateState(level, out), false);
  const gate = core.cloneState(start);
  gate.pos[0] = core.winPos(level);
  assert.equal(core.validateState(level, gate), false, 'geschlossenes Tor darf nicht besetzt sein');
  gate.gateOpen = true;
  assert.equal(core.validateState(level, gate), true, 'offenes Tor darf besetzt sein');
  assert.equal(core.validateState(level, null), false);
  assert.equal(core.validateState(level, { pos: [10, 10] }), false);
  assert.equal(core.validateState(level, {}), false);
});

test('UnlÃ¶sbare Stellung wird erkannt', () => {
  const core = loadApp();
  const level = baseLevel({
    world: 4, rail: [14, 9],
    pieces: [{ r: 0, c: 4, len: 2, dir: 'v', kind: 'crate' }],
  });
  assert.equal(core.solve(level), null);
  const blocked = baseLevel({
    pieces: [
      { r: 0, c: 2, len: 3, dir: 'v', kind: 'bot' },
      { r: 0, c: 3, len: 3, dir: 'v', kind: 'bot' },
      { r: 0, c: 4, len: 3, dir: 'v', kind: 'bot' },
    ],
  });
  assert.equal(core.solve(blocked), null, 'Held komplett eingemauert');
});

test('Doppel-Schalter: Tor öffnet erst nach beiden Schaltern', () => {
  const core = loadApp();
  const level = baseLevel({ world: 5, gateCell: 14, switchCells: [12, 13], walls: [] });
  const start = core.initialState(level);
  assert.equal(core.maxSteps(level, start, 0, 1), 2, 'geschlossenes Tor blockiert');
  const m1 = core.applyMove(level, start, { piece: 0, dir: 1, steps: 1 });
  assert.ok(m1 && !m1.won);
  assert.equal(m1.switchPressed, true);
  assert.equal(m1.state.switches, 1, 'nur erster Schalter gedrückt');
  assert.equal(m1.state.gateOpen, false, 'Tor bleibt zu');
  const m2 = core.applyMove(level, m1.state, { piece: 0, dir: 1, steps: 1 });
  assert.ok(m2 && !m2.won);
  assert.equal(m2.state.switches, 3);
  assert.equal(m2.state.gateOpen, true, 'Tor öffnet nach zweitem Schalter');
  assert.equal(m2.gateOpened, true);
  const m3 = core.applyMove(level, m2.state, { piece: 0, dir: 1, steps: 1 });
  assert.ok(m3 && m3.won);
  assert.equal(core.solve(level).distance, 2);
});

test('Schlüssel & Tor: Schlüssel wird eingesammelt und öffnet das Tor', () => {
  const core = loadApp();
  const level = baseLevel({ world: 7, gateCell: 14, keyCell: 12, walls: [] });
  const start = core.initialState(level);
  assert.equal(start.collected, false);
  assert.equal(start.gateOpen, false);
  const m1 = core.applyMove(level, start, { piece: 0, dir: 1, steps: 1 });
  assert.ok(m1 && !m1.won);
  assert.equal(m1.keyCollected, true);
  assert.equal(m1.gateOpened, true);
  assert.equal(m1.state.collected, true);
  assert.equal(m1.state.gateOpen, true);
  const m2 = core.applyMove(level, m1.state, { piece: 0, dir: 1, steps: 1 });
  assert.ok(m2 && !m2.won);
  const m3 = core.applyMove(level, m2.state, { piece: 0, dir: 1, steps: 1 });
  assert.ok(m3 && m3.won);
  assert.equal(core.solve(level).distance, 2);
});

test('Wände blockieren Teile und dürfen nicht betreten werden', () => {
  const core = loadApp();
  const level = baseLevel({ world: 7, walls: [12], gateCell: 14, keyCell: 8 });
  const start = core.initialState(level);
  assert.equal(core.maxSteps(level, start, 0, 1), 0, 'Wand blockiert den Weg');
  assert.equal(core.applyMove(level, start, { piece: 0, dir: 1, steps: 1 }), null);
  const onWall = core.cloneState(start);
  onWall.pos[0] = 12;
  assert.equal(core.validateState(level, onWall), false, 'Teil auf Wand ungültig');
});

test('Single-File-Kern: keine externen Ressourcen, ein Inline-Script, Fonts eingebettet', () => {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  assert.equal((html.match(/<script>/g) || []).length, 1, 'genau ein Inline-Script');
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(scripts, ['version.js'], 'nur lokales version.js wird geladen');
  assert.equal((html.match(/<link[^>]+href="https?:/g) || []).length, 0, 'kein externes Stylesheet/Font');
  assert.equal((html.match(/(src|href)="https?:\/\//g) || []).length, 0, 'keine externen URLs in src/href');
  assert.equal(/url\(\s*['"]?https?:/.test(html), false, 'keine externen CSS-URLs');
  assert.equal(/@import/.test(html), false, 'keine CSS-Imports');
  assert.ok(html.includes("@font-face{font-family:'Bangers'"), 'Comic-Schrift Bangers eingebettet');
  assert.ok(html.includes("@font-face{font-family:'Nunito'"), 'Fließtext-Schrift Nunito eingebettet');
  assert.ok(html.includes('<link rel="manifest" href="manifest.webmanifest">'), 'Manifest verlinkt');
  assert.ok(html.includes('<link rel="icon" href="icons/icon.svg"'), 'SVG-Icon verlinkt');
  // Erfolgs-Sound ist als MP3-Data-URI eingebettet (kein externer Pfad).
  const audioMatch = html.match(/var WIN_SOUND_DATA = 'data:audio\/mpeg;base64,([A-Za-z0-9+/=]+)';/);
  assert.ok(audioMatch, 'Erfolgs-Sound als data:audio/mpeg eingebettet');
  const audioBytes = Buffer.from(audioMatch[1], 'base64');
  assert.ok(audioBytes.length > 50000, 'Erfolgs-Sound hat echte Audiodaten');
  assert.equal(audioBytes.slice(0, 3).toString('latin1'), 'ID3', 'gültiger MP3-/ID3-Header');
});
