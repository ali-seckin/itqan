// S10: Beim Üben steht die vorige Seite über dem Abschnitt (Vereinbarung mit Ali), die Āya davor ist hell markiert.
// Beim Öffnen steht die Ansicht trotzdem am Abschnittsbeginn. Reine Logik (seitenDavor, startEinheit in js/blaettern.js)
// mit den echten Abschnitten, dazu Prüfungen, dass ueben() sie nutzt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { D, gliederungSetzen } from './umgebung.mjs';
import { seitenDavor, startEinheit, paarVon } from '../js/blaettern.js';

const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const amstueck = readFileSync(new URL('../js/amstueck.js', import.meta.url), 'utf8');
const uebenCode = app.slice(app.indexOf('async function ueben('), app.indexOf('\nasync function ', app.indexOf('async function ueben(') + 10));
// wie doppelseiten() in app.js: zu ganzen Doppelseiten ergänzen und paarweise gruppieren
const doppelseiten = s => { const m = new Map(); for (const x of [...new Set(s.flatMap(paarVon))].sort((a, b) => a - b)) { const r = x % 2 ? x : x - 1; if (!m.has(r)) m.set(r, []); m.get(r).push(x); } return [...m.values()]; };
// Seiten einer Abschnittsansicht wie in ueben(): Seiten der Āya davor (Startseite aus D.V) vor den Seiten des Abschnitts
const ansicht = e => { const vorVi = e.v[0] - 1; const davor = vorVi >= 0 && e.von[1] > 1 ? seitenDavor([D.V[vorVi][3]], e.seiten) : []; return { davor, zeigeS: [...davor, ...e.seiten] }; };

test('seitenDavor: nur Seiten, die nicht zum Abschnitt gehören, sortiert, ohne Doppelte', () => {
  assert.deepEqual(seitenDavor([11], [12, 13]), [11]);
  assert.deepEqual(seitenDavor([12], [12, 13]), [], 'Āya davor auf derselben Seite: nichts dazu');
  assert.deepEqual(seitenDavor([12, 11, 11], [12]), [11], 'Āya über zwei Seiten');
  assert.deepEqual(seitenDavor([], [1]), [], 'erster Abschnitt des Qurʾān: keine Āya davor');
  assert.deepEqual(seitenDavor([0, 605], [5]), []);
});

test('startEinheit: erste Einheit, die zum Abschnitt gehört', () => {
  assert.equal(startEinheit([[11], [12], [13]], [12, 13]), 1);
  assert.equal(startEinheit([[12], [13]], [12, 13]), 0);
  assert.equal(startEinheit([[11, 12]], [12]), 0, 'Doppelseite: vorige Seite links daneben, kein Rollen nötig');
  assert.equal(startEinheit([[11, 12], [13, 14]], [13]), 1);
  assert.equal(startEinheit([], [3]), -1);
});

for (const modus of ['fort', 'seite']) {
  test(`echte Abschnitte (${modus}): Beginn oben auf der Seite bringt die vorige Seite darüber, Start am Abschnitt`, () => {
    gliederungSetzen(modus);
    try {
      let oben = 0, mitte = 0;
      for (const e of D.A) {
        const vorVi = e.v[0] - 1, { davor, zeigeS } = ansicht(e);
        if (vorVi < 0 || e.von[1] === 1) { assert.deepEqual(davor, [], 'Sūrenanfang: keine vorige Seite'); continue; }
        const vorSeite = D.V[vorVi][3];
        if (vorSeite < e.seiten[0]) {
          oben++;
          assert.deepEqual(davor, [e.seiten[0] - 1], `Abschnitt ${e.id}: vorige Seite fehlt`);
          assert.equal(startEinheit(zeigeS.map(x => [x]), e.seiten), 1, `Abschnitt ${e.id}: Start nicht am Abschnitt`);
          const paare = doppelseiten(zeigeS), i = startEinheit(paare, e.seiten);
          // Doppelseite: Liegt die vorige Seite im selben Paar (Abschnitt beginnt links), steht nichts darüber
          assert.equal(i, e.seiten[0] % 2 ? 1 : 0, `Abschnitt ${e.id}: Doppelseite`);
          assert.ok(paare.flat().includes(e.seiten[0] - 1));
        } else { mitte++; assert.deepEqual(davor, [], `Abschnitt ${e.id}: beginnt mitten auf der Seite`); }
      }
      assert.ok(oben > 10 && (modus === 'seite' || mitte > 10), `${oben} oben, ${mitte} mitten`);
    } finally { gliederungSetzen('fort'); }
  });
}

test('ueben(): vorige Seite immer (außer Kurzübung ohne Kontext), Āya davor markiert, Start am Abschnitt', () => {
  assert.match(uebenCode, /const vorZeigen = vorVi >= 0 && e\.von\[1\] > 1 && \(!ABF \|\| ABF\.ctx\);/, 'nicht am Sūrenanfang');
  assert.match(uebenCode, /davorSeiten = vorZeigen \? seitenDavor\(/);
  assert.match(uebenCode, /klar: vorZeigen \? new Set\(\[vorVi\]\)/);
  assert.doesNotMatch(uebenCode, /E\.reihenfolge === 'zufall' \|\| art === 'fehler'/, 'alte Einschränkung (nur Zufall, Fehler, Ḍabṭ) ist weg');
  assert.match(uebenCode, /if \(pos\) sichtbar\([^\n]*\); else anAbschnitt\(\);/, 'Start ohne Zwischenstand am Abschnitt');
  assert.match(uebenCode, /function anAbschnitt\(\)[\s\S]{0,200}startEinheit\(gezeigt, e\.seiten\)/);
  assert.match(uebenCode, /if \(!pos && phase === 'haupt' && !offen && !vorschau\) anAbschnitt\(\);/, 'nach dem Drehen wieder am Abschnitt');
});

test('Am Stück üben: vorige Seite nicht am Sūrenanfang, Start und Weiterblättern am Abschnitt', () => {
  assert.match(amstueck, /kontext = vorVi >= 0 && e\.von\[1\] > 1;/);
  assert.match(amstueck, /davor = kontext \? seitenDavor\(/);
  assert.match(amstueck, /startI = startEinheit\(gezeigt, e\.seiten\);/);
  assert.match(amstueck, /if \(sitz\.pos\) sichtbar\([^\n]*\); else if \(startI > 0\) anAbschnitt\(\);/, 'Start');
  assert.equal((amstueck.match(/if \(amAnfang\(\)\) anAbschnitt\(\); else sichtbar/g) || []).length, 2, 'nach dem Weiterblättern und nach dem Drehen');
});
