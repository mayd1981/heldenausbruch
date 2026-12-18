'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const versionJs = fs.readFileSync(path.join(ROOT, 'version.js'), 'utf8');
const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));

function version() {
  const m = versionJs.match(/self\.HELDENAUSBRUCH_VERSION\s*=\s*\{\s*v:\s*"([0-9]+\.[0-9]+\.[0-9]+)"/);
  assert.ok(m, 'version.js definiert self.HELDENAUSBRUCH_VERSION');
  return m[1];
}

test('PWA: Manifest ist gültig und verweist auf vorhandene Icons', () => {
  assert.equal(manifest.name, 'Helden-Ausbruch');
  assert.equal(manifest.short_name, 'Helden-Ausbruch');
  assert.equal(manifest.lang, 'de');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.id, './');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.background_color, '#fff2cf');
  assert.equal(manifest.theme_color, '#fff2cf');
  assert.ok(Array.isArray(manifest.icons));
  const bySize = {};
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(ROOT, icon.src)), 'Icon-Datei vorhanden: ' + icon.src);
    const stat = fs.statSync(path.join(ROOT, icon.src));
    assert.ok(stat.size > 100, 'Icon nicht leer: ' + icon.src);
    bySize[icon.sizes + ':' + icon.purpose] = icon.src;
  }
  assert.equal(bySize['192x192:any'], 'icons/icon-192.png');
  assert.equal(bySize['512x512:any'], 'icons/icon-512.png');
  assert.equal(bySize['512x512:maskable'], 'icons/icon-maskable-512.png');
  assert.ok(manifest.icons.some((i) => i.src === 'icons/icon.svg' && i.type === 'image/svg+xml'));
  // PNG-Signatur und tatsächliche Größe prüfen
  for (const [src, w, h] of [['icons/icon-192.png', 192, 192], ['icons/icon-512.png', 512, 512], ['icons/icon-maskable-512.png', 512, 512]]) {
    const buf = fs.readFileSync(path.join(ROOT, src));
    assert.equal(buf.slice(0, 8).toString('hex'), '89504e470d0a1a0a', src + ' ist PNG');
    assert.equal(buf.readUInt32BE(16), w, src + ' Breite');
    assert.equal(buf.readUInt32BE(20), h, src + ' Höhe');
  }
  const svg = fs.readFileSync(path.join(ROOT, 'icons/icon.svg'), 'utf8');
  assert.ok(svg.startsWith('<svg') && svg.includes('</svg>'), 'icon.svg gültig');
});

test('PWA: HTML verknüpft Manifest, Icons, version.js und registriert den Service Worker', () => {
  assert.ok(html.includes('<link rel="manifest" href="manifest.webmanifest">'));
  assert.ok(html.includes('<link rel="icon" href="icons/icon.svg" type="image/svg+xml">'));
  assert.ok(html.includes('<link rel="apple-touch-icon" href="icons/icon-192.png">'));
  assert.ok(html.includes('<meta name="theme-color" content="#fff2cf">'));
  assert.ok(html.includes('name="mobile-web-app-capable"'));
  assert.ok(html.includes('name="apple-mobile-web-app-capable"'));
  assert.ok(html.includes('<script src="version.js"></script>'));
  assert.ok(html.includes("navigator.serviceWorker.register('sw.js')"));
  assert.ok(html.includes("HELDENAUSBRUCH_VERSION"));
  // Fußzeilen-Fallback passt zur version.js
  assert.ok(html.includes('id="app-version">v' + version() + '<'), 'Fußzeilen-Version passt');
});

test('PWA: Service Worker nutzt version.js, cached alle Dateien und räumt alte Caches auf', () => {
  const v = version();
  assert.ok(swJs.includes('importScripts("version.js")'), 'SW liest version.js');
  assert.ok(swJs.includes('heldenausbruch-'), 'Cache-Präfix');
  assert.ok(swJs.includes('self.HELDENAUSBRUCH_VERSION.v'), 'Cache-Name kommt aus version.js');
  for (const f of ['./', './index.html', './manifest.webmanifest', './version.js', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png']) {
    assert.ok(swJs.includes(f), 'SW cached ' + f);
  }
  assert.ok(swJs.includes('self.skipWaiting()'));
  assert.ok(swJs.includes('self.clients.claim()'));
  assert.ok(swJs.includes('CACHE_PREFIX'), 'eigenes Cache-Präfix');
  assert.ok(swJs.includes('k.indexOf(CACHE_PREFIX) === 0 && k !== VERSION'), 'löscht nur eigene alte Caches');
  assert.ok(swJs.includes('fetch(req, { cache: "no-cache" })'), 'Hintergrund-Aktualisierung');
  assert.ok(/v:\s*"\d+\.\d+\.\d+"/.test(versionJs));
});

function loadServiceWorker(initialCaches) {
  const listeners = {};
  const cacheStore = new Set(initialCaches);
  const deleted = [];
  let context;
  const sandbox = {
    console,
    URL,
    Promise,
    location: { origin: 'https://example.test' },
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
    fetch: async () => null,
    Request: class Request { constructor(url, opts) { this.url = url; this.opts = opts; } },
    Response: class Response {},
    caches: {
      keys: async () => Array.from(cacheStore),
      open: async () => ({ addAll: async () => {}, match: async () => null, put: async () => {} }),
      delete: async (key) => { deleted.push(key); cacheStore.delete(key); return true; },
    },
    importScripts: (file) => {
      assert.equal(file, 'version.js');
      vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), context, { filename: file });
    },
  };
  sandbox.self = sandbox;
  context = vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), context, { filename: 'sw.js' });
  return { listeners, deleted, cacheStore };
}

test('Service Worker löscht nur eigene alte Caches, keine fremden Apps derselben Origin', async () => {
  const PREFIX = 'heldenausbruch-';
  const current = PREFIX + version();
  const ownOld = [PREFIX + '0.0.1', PREFIX + '1.1.0'];
  const foreign = ['flowmay-1.1.0', 'sudokumay-1.1.4', 'andere-app-v1'];
  const sw = loadServiceWorker([current, ...ownOld, ...foreign]);
  assert.equal(typeof sw.listeners.activate, 'function');
  let pending;
  sw.listeners.activate({ waitUntil: (p) => { pending = p; } });
  await pending;
  assert.deepEqual(sw.deleted, ownOld, 'nur alte eigene Caches werden gelöscht');
  assert.ok(sw.cacheStore.has(current), 'aktueller Cache bleibt');
  for (const key of ownOld) assert.equal(sw.cacheStore.has(key), false);
  for (const key of foreign) assert.ok(sw.cacheStore.has(key), 'fremder Cache bleibt: ' + key);
});
