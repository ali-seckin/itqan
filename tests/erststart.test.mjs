// Itqān · Erststart: Nach dem Löschen des Profils beginnt die App wieder mit Sprachwahl, Einführung und den Erklärungen
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Z, frisch } from './umgebung.mjs';

globalThis.location ??= { search: '' };   // sprache.js liest die Adresse; in Node gibt es keine
const S = await import('../js/sprache.js');
const F = await import('../js/fuehrung.js');
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const stueck = muster => { const m = app.match(muster); assert.ok(m, String(muster)); return m[0]; };

// die echten Zeilen aus app.js ausführen: Aufräumen nach dem Löschen und Weiche ohne Profil
const zuruecksetzen = new Function('spracheVergessen', 'tourZuruecksetzen', 'localStorage',
  `${stueck(/const EINF_KEY = .*;/)}\n${stueck(/function erststartZuruecksetzen\(\) \{[\s\S]*?\n\}/)}\nreturn erststartZuruecksetzen;`)(S.spracheVergessen, F.zuruecksetzen, localStorage);
const weiche = new Function('Z', 'name', 'spracheGewaehlt', 'localStorage', 'location',
  `${stueck(/const EINF_KEY = .*;/)}\n${stueck(/const einfuehrungGesehen = .*;/)}\n${stueck(/  if \(!Z\.P && name !== 'sprachwahl'.*\n.*location\.replace\(einfuehrungGesehen.*/)}\nreturn null;`);
const ziel = (name = 'heute') => { let z = name; weiche({ P: Z.P }, name, S.spracheGewaehlt, localStorage, { replace: h => { z = h.slice(1); } }); return z; };

test('Nach Profil löschen startet die App mit Sprachwahl, dann Einführung, dann Einrichtung', () => {
  frisch(); S.spracheMerken('tr'); localStorage.setItem('itqan-einfuehrung', '1'); F.merken('ueben-1');
  assert.equal(ziel(), 'heute');
  Z.loeschen(); zuruecksetzen();
  for (const name of ['heute', 'profil', 'start', 'einfuehrung']) assert.equal(ziel(name), 'sprachwahl', name);
  assert.equal(F.gesehen('ueben-1'), false, 'die Erklärung beim Üben kommt wieder');
  S.spracheMerken('de');
  assert.equal(ziel(), 'einfuehrung');
  localStorage.setItem('itqan-einfuehrung', '1');
  assert.equal(ziel(), 'start');
});

test('app.js: beide Löschwege räumen auf und führen zur Sprachwahl, ein neues Profil bekommt die Erklärungen', () => {
  assert.match(app, /function profilEntfernen\(\) \{[\s\S]*?erststartZuruecksetzen\(\);\n\}/);
  assert.equal(app.match(/profilEntfernen\(\)[^\n]*\n\s*location\.hash = '#sprachwahl';/g)?.length, 2);
  assert.match(app, /Z\.neuesProfil\(.*\n\s*tourZuruecksetzen\(\);/);
});
