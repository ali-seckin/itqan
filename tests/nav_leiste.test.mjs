// Untere Menüleiste: fünf gleich breite Spalten, der Muṣḥaf genau in der Mitte, kurze Namen in allen Sprachen
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(APP, 'index.html'), 'utf8');
const css = readFileSync(join(APP, 'css/itqan.css'), 'utf8');
const SPRACHEN = ['de', 'en', 'tr', 'ar', 'fr', 'es', 'ur'];
const REITER = ['heute', 'lichtkarte', 'mushaf', 'ueben', 'profil'];

test('Leiste: fünf Reiter in fester Reihenfolge, der Muṣḥaf in der Mitte', () => {
  const nav = html.match(/<nav class="nav[^"]*" id="nav"[\s\S]*?<\/nav>/)[0];
  const reiter = [...nav.matchAll(/data-r="([a-z]+)"/g)].map(m => m[1]);
  assert.deepEqual(reiter, ['heute', 'karte', 'mushaf', 'uebungen', 'profil']);
});

test('Leiste: jeder Name nutzt den kurzen Schlüssel nav.*, sichtbar und als unsichtbares Doppel', () => {
  for (const k of REITER) {
    assert.ok(html.includes(`<span class="nav-name"><span data-tx="nav.${k}">`), k);
    assert.ok(html.includes(`<span data-tx="nav.${k}" aria-hidden="true">`), k);
  }
});

test('Leiste: gleich breite Spalten statt inhaltsabhängiger Breite', () => {
  assert.match(css, /\.nav div\{display:grid;grid-template-columns:repeat\(5,minmax\(0,1fr\)\)\}/);
  assert.match(css, /\.nav-name > span\{[^}]*white-space:nowrap[^}]*text-overflow:ellipsis/);
});

test('Leiste: alle Sprachen haben die fünf kurzen Namen, ohne Gedankenstriche und höchstens 11 Zeichen lang', async () => {
  for (const c of SPRACHEN) {
    const nav = (await import(`../js/sprache/${c}.js`)).default.nav;
    assert.deepEqual(Object.keys(nav), REITER, c);
    for (const k of REITER) {
      const t = nav[k];
      assert.ok(typeof t === 'string' && t.trim(), `${c}.${k}`);
      assert.ok(!/[–—]/.test(t), `${c}.${k}`);
      assert.ok([...t].length <= 11, `${c}.${k} zu lang: ${t}`);
    }
  }
});
