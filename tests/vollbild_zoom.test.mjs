// S09: Im Vollbild gezoomt schließt kein Wischen das Vollbild und blättert nicht; ungezoomt schon.
// Reine Logik (wischSperre in js/blaettern.js) als Gestenfolgen, dazu Prüfungen, dass app.js sie an allen Wischstellen nutzt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { istGezoomt, wischSperre, BROWSER_ZOOM_AB } from '../js/blaettern.js';

const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/itqan.css', import.meta.url), 'utf8');

// Spielt eine Geste durch: jedes Ereignis { typ: 'start'|'move'|'end', finger: e.touches.length, eigen, browser }
function geste(schritte, gesperrt = false) {
  for (const s of schritte) gesperrt = wischSperre(gesperrt, { finger: s.finger, eigen: s.eigen ?? 1, browser: s.browser ?? 1, neu: s.typ === 'start' && s.finger === 1 });
  return gesperrt;
}

test('istGezoomt: eigener Zoom oder Zoom der WebView', () => {
  assert.equal(istGezoomt(1, 1), false);
  assert.equal(istGezoomt(2.4, 1), true);
  assert.equal(istGezoomt(1, 1.5), true, 'Pinch des Systems (visualViewport.scale)');
  assert.equal(istGezoomt(1, BROWSER_ZOOM_AB), false, 'Rundungsrauschen um 1 zählt nicht');
  assert.equal(istGezoomt(1, undefined), false, 'ohne visualViewport');
});

test('ungezoomt: ein Finger darf wischen (schließen oder blättern)', () => {
  assert.equal(geste([{ typ: 'start', finger: 1 }, { typ: 'move', finger: 1 }, { typ: 'end', finger: 0 }]), false);
});

test('gezoomt: Verschieben nach oben oder unten ist gesperrt, auch am Rand des Bildes', () => {
  assert.equal(geste([{ typ: 'start', finger: 1, eigen: 2.4 }, { typ: 'move', finger: 1, eigen: 2.4 }, { typ: 'end', finger: 0, eigen: 2.4 }]), true);
});

test('Zoom der WebView sperrt ebenso, auch wenn der eigene Maßstab 1 ist', () => {
  assert.equal(geste([{ typ: 'start', finger: 1, browser: 1.8 }, { typ: 'move', finger: 1, browser: 1.8 }]), true);
});

test('Geste beginnt mit zwei Fingern (Pinch) und endet mit einem: bleibt bis zum Loslassen gesperrt', () => {
  const g = geste([{ typ: 'start', finger: 2 }, { typ: 'move', finger: 2, eigen: 2 }, { typ: 'end', finger: 1, eigen: 2 }, { typ: 'move', finger: 1, eigen: 2 }]);
  assert.equal(g, true);
  // auch wenn der Pinch wieder auf Maßstab 1 zurückgeht, wischt der übrige Finger nicht
  assert.equal(geste([{ typ: 'start', finger: 2 }, { typ: 'move', finger: 2 }, { typ: 'end', finger: 1 }, { typ: 'move', finger: 1 }]), true);
});

test('ein Finger beginnt, ein zweiter kommt dazu: gesperrt', () => {
  assert.equal(geste([{ typ: 'start', finger: 1 }, { typ: 'move', finger: 1 }, { typ: 'start', finger: 2 }, { typ: 'end', finger: 1 }]), true);
});

test('nach dem Loslassen aller Finger und Herauszoomen darf eine neue Geste wieder wischen', () => {
  const vorher = geste([{ typ: 'start', finger: 1, eigen: 2 }, { typ: 'end', finger: 0, eigen: 1 }]);
  assert.equal(vorher, true);
  assert.equal(geste([{ typ: 'start', finger: 1 }, { typ: 'move', finger: 1 }], vorher), false);
});

test('app.js: alle Wischstellen fragen die Sperre statt nur Z0.s', () => {
  assert.doesNotMatch(app, /x0 != null && Z0\.s === 1/, 'touchmove');
  assert.doesNotMatch(app, /senkrecht && Z0\.s === 1/, 'touchend schließen');
  assert.doesNotMatch(app, /if \(Z0\.s === 1 && \(Math\.abs\(dx\) > 45/, 'touchend blättern');
  assert.match(app, /x0 != null && !gesperrt && e\.touches\.length === 1/);
  assert.match(app, /if \(senkrecht && gesperrt\) \{ ziehenAbbrechen\(\); return; \}/);
  assert.match(app, /if \(!gesperrt && \(Math\.abs\(dx\) > 45/);
  assert.match(app, /sperre\(e\.touches\.length, e\.touches\.length === 1\)/, 'neue Geste nur mit genau einem Finger');
  assert.match(app, /browser: bz\(\)/, 'visualViewport.scale fließt ein');
  // morphZu (Schließen per Wischen) wird nur aus dem freigegebenen Zweig gerufen; sonst nur noch von der Escape-Taste
  const rufe = app.split('\n').filter(z => /morphZu\(\)/.test(z) && !/const morphZu/.test(z) && !/escape: \(\) => morphZu\(\)/.test(z));
  assert.equal(rufe.length, 1);
});

test('Zoom der WebView: touch-action gibt Verschieben und Herauszoomen frei, Listener wird beim Schließen entfernt', () => {
  assert.match(css, /\.vollbild\.browserzoom\{touch-action:manipulation\}/);
  assert.match(app, /visualViewport\?\.addEventListener\('resize', browserZoom\)/);
  assert.match(app, /visualViewport\?\.removeEventListener\('resize', browserZoom\)/);
});
