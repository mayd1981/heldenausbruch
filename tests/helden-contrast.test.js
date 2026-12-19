'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const HTML_PATH = path.resolve(__dirname, '..', 'index.html');

function loadApp() {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m, 'index.html enthält einen <script>-Block');
  const mod = { exports: {} };
  new Function('module', m[1])(mod);
  return { core: mod.exports.core, html };
}

function parseTokens(css, marker) {
  const start = css.indexOf(marker);
  assert.ok(start >= 0, 'CSS-Block vorhanden: ' + marker);
  const open = css.indexOf('{', start);
  const close = css.indexOf('\n}', open);
  assert.ok(open >= 0 && close > open, 'CSS-Block geschlossen: ' + marker);
  const body = css.slice(open + 1, close);
  const out = {};
  for (const line of body.split('\n')) {
    const m = line.match(/^\s*--([\w-]+):\s*([^;]+);/);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

function luminance(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  ));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const THEMES = {};
{
  const { html } = loadApp();
  THEMES.light = parseTokens(html, ':root {');
  THEMES.dark = parseTokens(html, ':root[data-theme="dark"] {');
}

for (const name of ['light', 'dark']) {
  test('Theme ' + name + ': Tokens und Kontraste', () => {
    const t = THEMES[name];
    const required = [
      'bg', 'bg-2', 'panel', 'panel-2', 'ink', 'text', 'muted', 'line', 'line-soft', 'shadow',
      'accent', 'accent-ink', 'gold', 'gold-ink', 'good', 'focus', 'board', 'cell-a', 'cell-b',
      'cell-line', 'ice', 'ice-2', 'ice-ink', 'switch', 'switch-ink', 'exit', 'exit-ink',
      'exit-locked', 'exit-locked-ink', 'rail', 'rail-ink', 'overlay', 'bubble-bg', 'bubble-ink',
      'piece-line', 'star', 'hero', 'hero-ink', 'hero-badge', 'hero-badge-ink',
    ];
    for (const key of required) {
      assert.equal(typeof t[key], 'string', name + ': --' + key + ' vorhanden');
    }
    const check = (fg, bg, min, label) => {
      const ratio = contrast(fg, bg);
      assert.ok(ratio >= min, `${name}: ${label} ${ratio.toFixed(2)} >= ${min} (${fg} auf ${bg})`);
    };
    const c = (a, b, min, label) => check(t[a], t[b], min, label);

    for (const surface of ['bg', 'panel', 'panel-2']) {
      c('text', surface, 4.5, 'Text auf ' + surface);
      c('muted', surface, 4.5, 'Muted auf ' + surface);
    }
    for (const surface of ['bg', 'panel', 'panel-2']) {
      c('accent', surface, 4.5, 'Akzent auf ' + surface);
    }
    c('accent-ink', 'accent', 4.5, 'Akzent-Text auf Akzent');
    for (const surface of ['bg', 'panel', 'cell-a']) {
      c('line', surface, 3, 'Strukturlinie auf ' + surface);
    }
    for (const surface of ['bg', 'panel', 'panel-2', 'cell-a', 'cell-b']) {
      c('focus', surface, 3, 'Fokusring auf ' + surface);
    }
    for (const surface of ['cell-a', 'cell-b']) {
      c('cell-line', surface, 3, 'Rasterlinie auf ' + surface);
    }
    for (const surface of ['bg', 'panel', 'panel-2']) {
      c('good', surface, 4.5, 'Gut-Farbe auf ' + surface);
    }
    c('gold-ink', 'gold', 4.5, 'Gold-Button-Text');
    c('hero-badge-ink', 'hero-badge', 4.5, 'Held-Stern auf Badge');
    c('exit-ink', 'exit', 4.5, 'Ausgangs-Symbol');
    c('exit-locked-ink', 'exit-locked', 4.5, 'Gesperrt-Symbol');
    c('ice-ink', 'ice', 4.5, 'Rutschfeld-Symbol');
    c('switch-ink', 'switch', 4.5, 'Schalter-Symbol');
    c('rail-ink', 'rail', 3, 'Schienen-Symbol');
    c('bubble-ink', 'bubble-bg', 4.5, 'Sprechblasen-Text');

    // Held: rot mit Stern; auf dunklem Brett und hellen Text-freien Flächen sichtbar.
    check(t.hero, t['cell-a'], 3, 'Held auf hellem Brett');
    check(t.hero, t['cell-b'], 3, 'Held auf hellem Brett (alt)');
    check(t.hero, t['hero-ink'], 4.5, 'Held-Text auf Held');
    // Dunkles Brett: helle Füllungen/Umrisse müssen sich abheben.
    const darkBoard = name === 'light' ? THEMES.dark['cell-a'] : t['cell-a'];
    check(t.hero, darkBoard, 3, 'Held auf dunklem Brett');

    // Feste Comic-Farben aus dem Stylesheet
    check('#1b1626', '#a78bfa', 4.5, 'Klick-Bot-Symbol auf Bot');
    check('#a78bfa', THEMES.dark['cell-a'], 3, 'Klick-Bot auf dunklem Brett');
    check('#1b1626', '#fffaf0', 4.5, 'Schloss-Symbol auf hellem Tor');
    check('#1b1626', '#d91f32', 3, 'Held-Rahmen dunkel auf Rot (Grafik)');
    check(t['gold-ink'], '#ffcf24', 4.5, 'Primärbutton-Label');
  });
}

test('Weltfarben tragen dunkle Schrift (>= 4.5:1)', () => {
  const { core } = loadApp();
  assert.equal(new Set(core.WORLDS.map((w) => w.color)).size, 10);
  for (const w of core.WORLDS) {
    const r = contrast('#1b1626', w.color);
    assert.ok(r >= 4.5, `Welt ${w.name}: ${r.toFixed(2)} >= 4.5 (${w.color})`);
  }
});

test('Figuren-Palette: 8 eindeutige Farben/Symbole, Symbole kontrastreich, im Dunkeln sichtbar', () => {
  const { core } = loadApp();
  const pal = core.PIECE_PALETTE;
  assert.equal(pal.length, 8);
  assert.equal(new Set(pal.map((p) => p.name)).size, 8);
  assert.equal(new Set(pal.map((p) => p.sym)).size, 8);
  assert.equal(new Set(pal.map((p) => p.bg)).size, 8);
  for (const p of pal) {
    const r = contrast(p.ink, p.bg);
    assert.ok(r >= 4.5, `${p.name}: Symbol ${r.toFixed(2)} >= 4.5 (${p.ink} auf ${p.bg})`);
    const rd = contrast(p.bg, THEMES.dark['cell-a']);
    assert.ok(rd >= 3, `${p.name}: Füllung auf dunklem Brett ${rd.toFixed(2)} >= 3 (${p.bg})`);
    const rl = contrast('#1b1626', THEMES.light['cell-a']);
    assert.ok(rl >= 3, 'Rahmenfarbe auf hellem Brett');
  }
  // Held verwendet eine eigene, von allen 8 Blockerfarben verschiedene Farbe.
  for (const p of pal) assert.notEqual(p.bg.toLowerCase(), core.HERO_COLORS.bg.toLowerCase());
});

test('Hell/Dunkel-Umschaltung: gleiche Token-Struktur und kein Farbwert fehlt', () => {
  const keysLight = Object.keys(THEMES.light).sort();
  const keysDark = Object.keys(THEMES.dark).sort();
  assert.deepEqual(keysLight, keysDark);
  for (const key of keysLight) {
    if (key === 'overlay' || key === 'dot') continue;
    assert.match(THEMES.light[key], /^#[0-9a-fA-F]{3,6}$/, 'light --' + key + ' Hex');
    assert.match(THEMES.dark[key], /^#[0-9a-fA-F]{3,6}$/, 'dark --' + key + ' Hex');
  }
});

function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function blend(fg, bg, alpha) {
  return fg.map((v, i) => Math.round(alpha * v + (1 - alpha) * bg[i]));
}

function contrastRgb(a, b) {
  const lum = (rgb) => {
    const c = rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

test('Gedimmte Noop-Buttons bleiben in hell und dunkel >= 4.5:1', () => {
  const { html } = loadApp();
  const m = html.match(/\.btn\.noop\s*\{\s*opacity:\s*([0-9.]+)\s*;/);
  assert.ok(m, 'CSS-Regel .btn.noop { opacity: ... } vorhanden');
  const alpha = parseFloat(m[1]);
  assert.ok(alpha > 0 && alpha <= 1);
  for (const name of ['light', 'dark']) {
    const t = THEMES[name];
    const fg = blend(hexToRgb(t.text), hexToRgb(t.panel), alpha);
    const ratio = contrastRgb(fg, hexToRgb(t.panel));
    assert.ok(ratio >= 4.5, `${name}: Noop-Label ${ratio.toFixed(2)} >= 4.5 (Opacity ${alpha})`);
  }
});
