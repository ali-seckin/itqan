// Itqān · Versmarke: nur die Zahl wird schwarz. Der Ausschnitt gilt je Druck und ist ab der Grundlinie vermessen,
// damit er auf Windows und auf Apple-Geräten gleich sitzt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { zifferClip, grundlinie } from '../js/ziffern.js';

const FORM = /^inset\(calc\(var\(--gl7,(\.\d+em)\) \+ (-?[\d.]+)em\) calc\(100% - ([\d.]+)em\) calc\(100% - var\(--gl7,\1\) - (-?[\d.]+)em\) ([\d.]+)em round \.03em\)$/;

test('jede Āya hat in beiden Drucken einen Ausschnitt in der Größe einer Zahl', () => {
  for (const ausgabe of ['v1', 'v2']) for (let vi = 0; vi < 6236; vi++) {
    const m = FORM.exec(zifferClip(vi, ausgabe, 7));
    assert.ok(m, `${ausgabe} ${vi}`);
    const [oben, rechts, unten, links] = m.slice(2).map(Number);
    assert.ok(rechts - links > 0.1 && rechts - links < 0.76, `Breite ${ausgabe} ${vi}`);
    assert.ok(unten - oben > 0.2 && unten - oben < 0.46, `Höhe ${ausgabe} ${vi}`);
    assert.ok(oben > -0.6 && unten < 0.2, `Lage zur Grundlinie ${ausgabe} ${vi}`);
  }
});

test('die Drucke 1405 und 1421 haben eigene Werte und eigene Ersatz-Grundlinien', () => {
  assert.notEqual(zifferClip(100, 'v1', 7), zifferClip(100, 'v2', 7));
  assert.match(zifferClip(0, 'v1', 7), /var\(--gl7,\.784em\)/);
  assert.match(zifferClip(0, 'v2', 7), /var\(--gl7,\.8em\)/);
  assert.equal(zifferClip(6236, 'v2', 7), '');
});

test('Grundlinie aus den Höhenwerten des Geräts', () => {
  assert.equal(grundlinie(1200, 600), '0.8em');       // Apple, Seite 136 des Drucks 1421
  assert.equal(grundlinie(1427, 616), '0.9055em');    // Windows, dieselbe Schrift
  assert.equal(grundlinie(undefined, undefined), ''); // Browser ohne diese Werte: es gilt der Ersatzwert
});
