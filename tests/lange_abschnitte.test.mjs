// 2.13 · Lange Abschnitte (Ḥizb, Ǧuzʾ; Ali): Einblendung als Kartenstapel (erste Seite, Stapel der vollen Seiten, letzte Seite)
// und kompakter Übungskopf (schmale Seitenleiste, Fortschrittsbalken statt eines Punkts je Āya). Rubʿ und kürzere Längen bleiben wie bisher.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lies } from './umgebung.mjs';
import { istLang, stapelSeiten, fortLaeufe, LANGE_TEILE } from '../js/blaettern.js';

const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const amstueck = readFileSync(new URL('../js/amstueck.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/itqan.css', import.meta.url), 'utf8');
const SPRACHEN = ['de', 'en', 'tr', 'ar', 'fr', 'es', 'ur'];
const skizzeCode = app.slice(app.indexOf('function doppelseiteSkizze('), app.indexOf('// ---------- Üben ----------'));
const uebenCode = app.slice(app.indexOf('async function ueben('), app.indexOf('\nasync function ', app.indexOf('async function ueben(') + 10));

test('Nur Ḥizb und Ǧuzʾ gelten als lang', () => {
  assert.deepEqual(LANGE_TEILE, ['hizb', 'juz']);
  assert.equal(istLang({ teil: 'juz' }), true);
  assert.equal(istLang({ teil: 'hizb' }), true);
  assert.equal(istLang({ teil: 'rub' }), false);
  assert.equal(istLang({}), false);
  assert.equal(istLang(null), false);
});

test('Stapel: erste und letzte Seite, dazwischen von bis', () => {
  assert.deepEqual(stapelSeiten([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]), { erste: 1, letzte: 21, mitte: [2, 20], anzahl: 19 });
  assert.deepEqual(stapelSeiten([22, 23, 24]), { erste: 22, letzte: 24, mitte: [23, 23], anzahl: 1 });
  assert.deepEqual(stapelSeiten([22, 23]), { erste: 22, letzte: 23, mitte: null, anzahl: 0 });   // nur zwei Seiten: kein Stapel
  assert.deepEqual(stapelSeiten([5]), { erste: 5, letzte: null, mitte: null, anzahl: 0 });
  assert.deepEqual(stapelSeiten([9, 7, 8, 8]), { erste: 7, letzte: 9, mitte: [8, 8], anzahl: 1 });   // ungeordnet und doppelt
  assert.equal(stapelSeiten([]), null);
});

test('Stapel mit den echten Ḥizb- und Ǧuzʾ-Abschnitten: Stapel deckt genau die Seiten zwischen erster und letzter', () => {
  for (const teil of LANGE_TEILE) for (const e of lies(`daten/abschnitte_${teil}.json`)) {
    const st = stapelSeiten(e.seiten);
    assert.equal(st.erste, e.seiten[0], `${teil} ${e.tnr}`);
    assert.equal(st.letzte, e.seiten[e.seiten.length - 1], `${teil} ${e.tnr}`);
    assert.equal(st.anzahl, e.seiten.length - 2, `${teil} ${e.tnr}`);
    assert.ok(st.mitte && st.mitte[1] - st.mitte[0] + 1 === st.anzahl, `${teil} ${e.tnr}: Seiten dazwischen lückenlos`);
  }
});

test('Fortschrittsbalken: gleiche Bewertungen fließen zusammen, die aktuelle Āya ist eine eigene Marke', () => {
  const erg = ['ok', 'ok', 'fehler', 'ok'];
  assert.deepEqual(fortLaeufe(8, 4, i => erg[i]), [['ok', 2], ['fehler', 1], ['ok', 1], ['jetzt', 1], ['', 3]]);
  assert.deepEqual(fortLaeufe(3, 0), [['jetzt', 1], ['', 2]]);
  assert.deepEqual(fortLaeufe(2, 2, i => ['ok', 'hilfe'][i]), [['ok', 1], ['hilfe', 1]]);   // fertig: keine Marke
  assert.deepEqual(fortLaeufe(3, 1, i => ['ok', 'ok'][i]), [['ok', 2], ['', 1]]);   // bewertete aktuelle Āya bleibt Bewertung (wie bei den Punkten)
  const l = fortLaeufe(564, 300, i => i < 300 ? (i % 50 ? 'ok' : 'fehler') : '');
  assert.equal(l.reduce((s, x) => s + x[1], 0), 564);
  assert.ok(l.length < 30, 'ein Ǧuzʾ ergibt wenige Läufe statt hunderter Punkte');
});

test('Einblendung: lange Abschnitte zeigen den Stapel, sonst bleiben alle Doppelseiten', () => {
  assert.match(skizzeCode, /if \(istLang\(e\)\) \{/);
  assert.match(skizzeCode, /stapelSeiten\(e\.seiten\)/);
  assert.match(skizzeCode, /seite\(st\.erste\)\}\$\{stapel\}\$\{st\.letzte \? seite\(st\.letzte\) : ''\}/);
  assert.match(skizzeCode, /tx\('ueben\.stapel_eine'/);
  assert.match(skizzeCode, /tx\('ueben\.stapel_seiten'/);
  assert.match(skizzeCode, /paare\.push/);   // kurze Abschnitte: unverändert
});

test('Übungskopf: Seitenleiste und Balken nur bei langen Abschnitten, nie bei Kurzübungen und Fehlerstellen', () => {
  assert.match(uebenCode, /const lang = istLang\(e\) && !ABF && art !== 'stelle';/);
  assert.match(uebenCode, /\$\{lang \? `\$\{tx\('ueben\.s_von_bis'/);
  assert.match(uebenCode, /class="s-leiste" id="s-leiste"/);
  assert.match(uebenCode, /<span class="s-chip" data-p="\$\{p\}">\$\{p\}\$\{lageKnopf\(p\)\}<\/span>/);   // die L/R-Knöpfe bleiben (Tippen zeigt die Lage)
  assert.match(uebenCode, /join\('<i class="s-trenn"><\/i>'\)/);   // kurze Abschnitte: wie bisher
  assert.match(uebenCode, /class="punkte\$\{lang \? ' balken' : ''\}"/);
  assert.match(uebenCode, /lang \? balkenHTML\(liste\.length, pos,/);
  assert.match(uebenCode, /if \(lang && pos < liste\.length\) leisteFolgen\(liste\[pos\]\);/);
  assert.match(uebenCode, /sLeiste\.scrollBy\(/);   // nur die Leiste rollt, nicht die Ansicht
  assert.doesNotMatch(uebenCode, /neu\.scrollIntoView/);
  assert.match(uebenCode, /ab-nr/);   // Abschnittsnummer bleibt hervorgehoben
});

test('Am Stück: lange Abschnitte ebenfalls mit Balken', () => {
  assert.match(amstueck, /import \{[^}]*istLang[^}]*\} from '\.\/blaettern\.js'/);
  assert.match(amstueck, /lang \? h\.balkenHTML\(n, sitz\.pos,/);
  assert.match(app, /const asHelfer = \(\) => \(\{[^}]*balkenHTML/);
});

test('Stil: Stapel, Seitenleiste und Balken', () => {
  for (const r of ['.skizze.sk-lang{', '.sk-stapel::before{', '.sk-stapel::after{', '.sk-stapel[data-karten="1"]::before', '.s-leiste{', '.s-chip.jetzt{', '.punkte.balken{', '.punkte.balken i.jetzt{', '.fort-zeile.korrektur .punkte.balken{'])
    assert.ok(css.includes(r), r);
  assert.match(css, /\.s-leiste\{[^}]*overflow-x:auto/);
  assert.match(css, /\.s-leiste\{[^}]*mask-image/);
});

test('Texte: gleiche Schlüssel in allen sieben Sprachen, ohne Gedankenstriche', () => {
  for (const l of SPRACHEN) {
    const t = readFileSync(new URL(`../js/sprache/${l}.js`, import.meta.url), 'utf8');
    for (const k of ['s_von_bis', 'seiten_leiste', 'stapel_seiten', 'stapel_eine']) {
      const m = t.match(new RegExp(`\\n    ${k}: '([^']*)',`));
      assert.ok(m, `${l}: ${k}`);
      assert.doesNotMatch(m[1], /[–—]/, `${l}: ${k}`);
      if (k !== 'seiten_leiste') assert.ok(m[1].includes('{a}'), `${l}: ${k}`);
      if (k === 's_von_bis' || k === 'stapel_seiten') assert.ok(m[1].includes('{b}'), `${l}: ${k}`);
    }
  }
});
