// S11: Verszeichen sind keine Wörter (Alis Testfeedback B3, 2026-12-01). „Noch ein Wort“ deckt nur Wörter auf,
// das Verszeichen ist keine Fehlerstelle und bleibt beim Verdecken sichtbar (Einstellung, Standard sichtbar).
// Als Fehlerstelle markierte Verszeichen älterer Stände gehören zum letzten Wort; die übrigen Wortindizes bleiben.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { D, Z, lies, frisch } from './umgebung.mjs';
const daten = await import('../js/daten.js');

const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/itqan.css', import.meta.url), 'utf8');
const mushaf = readFileSync(new URL('../js/mushaf.js', import.meta.url), 'utf8');
const U = lies('daten/text.json').u.map(x => x.split('|'));
const uebenCode = app.slice(app.indexOf('async function ueben('), app.indexOf('\nasync function ', app.indexOf('async function ueben(') + 10));
const vi255 = D.V.findIndex(v => v[0] === 2 && v[1] === 255);

for (const f of ['v1', 'v2']) {
  test(`istVerszeichen (${f}): genau das letzte Stück jeder Āya, die Wörter davor nicht`, () => {
    daten.layoutSetzen(lies(`daten/layout_${f}.json`));
    U.forEach((w, vi) => {
      assert.ok(daten.istVerszeichen(vi, w.length), `Āya ${vi}: Verszeichen`);
      assert.ok(!daten.istVerszeichen(vi, w.length - 1), `Āya ${vi}: letztes Wort`);
    });
    assert.ok(!daten.istVerszeichen(0, 0));
    assert.ok(!daten.istVerszeichen(0, 99), 'kein Eintrag: kein Verszeichen');
  });
}

test('Fehlerstellen: ein markiertes Verszeichen wird zum letzten Wort, echte Wörter bleiben', () => {
  daten.layoutSetzen(lies('daten/layout_v2.json'));
  frisch();
  const n = U[vi255].length, vz = `${vi255}.${n}`, letztes = `${vi255}.${n - 1}`;
  Z.fehlerstellenMerken([`${vi255}.0`, vz], 'haenger');
  assert.deepEqual(Object.keys(Z.P.fstellen).sort(), [`${vi255}.0`, letztes].sort());
  // letztes Wort und Verszeichen zugleich markiert: eine Stelle, einmal gezählt
  Z.fehlerstellenMerken([letztes, vz], 'abweichung');
  assert.equal(Z.P.fstellen[letztes].n, 2);
  assert.equal(Z.P.fstellen[`${vi255}.0`].n, 1);
  Z.fehlerstelleLoeschen(vz);
  assert.ok(!(letztes in Z.P.fstellen), 'Löschen über den alten Schlüssel trifft das letzte Wort');
});

test('Migration alter Stände: Verszeichen-Stelle wird umbenannt oder mit dem letzten Wort zusammengelegt', () => {
  daten.layoutSetzen(lies('daten/layout_v2.json'));
  const n = U[vi255].length, v0 = U[0].length;
  const p = { fstellen: {
    [`0.${v0}`]: { n: 2, t: { haenger: 2 }, d: '2026-11-01' },
    [`${vi255}.${n}`]: { n: 1, t: { haraka: 1 }, d: '2026-11-20', gut: 2, m: { 5: 1 } },
    [`${vi255}.${n - 1}`]: { n: 3, t: { haraka: 1, haenger: 2 }, d: '2026-11-10', gut: 1 },
    [`${vi255}.2`]: { n: 1, t: {}, d: '2026-11-11' }
  } };
  assert.equal(Z.verszeichenStellenUmstellen(p), true);
  assert.deepEqual(p.fstellen[`0.${v0 - 1}`], { n: 2, t: { haenger: 2 }, d: '2026-11-01' });
  assert.deepEqual(p.fstellen[`${vi255}.${n - 1}`], { n: 4, t: { haraka: 2, haenger: 2 }, d: '2026-11-20', gut: 1, m: { 5: 1 } });
  assert.deepEqual(p.fstellen[`${vi255}.2`], { n: 1, t: {}, d: '2026-11-11' }, 'echte Wörter verrutschen nicht');
  assert.equal(Object.keys(p.fstellen).length, 3);
  assert.equal(Z.verszeichenStellenUmstellen(p), false, 'ein zweites Mal ändert nichts');
  // ohne Seitendaten bleibt alles, wie es ist (Laden des Profils vor ladeDaten)
  const W = D.W; D.W = null;
  try { const q = { fstellen: { [`0.${v0}`]: { n: 1, t: {} } } }; assert.equal(Z.verszeichenStellenUmstellen(q), false); assert.ok(`0.${v0}` in q.fstellen); }
  finally { D.W = W; }
  assert.match(app, /await ladeDaten\([^\n]*\n\s*if \(Z\.verszeichenStellenUmstellen\(\)\) Z\.speichern\(\);/, 'nach dem Laden der Daten wird umgestellt');
});

test('Üben: „Noch ein Wort“ und das Markieren lassen das Verszeichen aus', () => {
  assert.match(uebenCode, /const woerter = vi => spans\(vi\)\.filter\(x => !x\.classList\.contains\('ende'\)\)/);
  const hilfe = uebenCode.slice(uebenCode.indexOf("const hb = app.querySelector('#hilfe')"), uebenCode.indexOf("const nb = app.querySelector('#neu-bewerten')"));
  assert.match(hilfe, /woerter\(vi\)\.find\(x => x\.classList\.contains\('zu'\)\)/);
  assert.match(hilfe, /if \(!woerter\(vi\)\.some\(x => x\.classList\.contains\('zu'\)\)\) return aufdecken\(\);/, 'nach dem letzten Wort ist die Āya aufgedeckt');
  assert.ok(!/spans\(vi\)/.test(hilfe));
  assert.match(uebenCode, /abhoeren \? \[\.\.\.seitenEl\.querySelectorAll\('\.w\.in:not\(\.ende\)'\)\] : markieren \? woerter\(liste\[pos\]\)/);
  assert.match(uebenCode, /if \(markieren\) \{ if \(\+w\.dataset\.v === liste\[pos\] && !w\.classList\.contains\('ende'\)\)/);
  assert.match(uebenCode, /if \(!w\.classList\.contains\('in'\) \|\| w\.classList\.contains\('ende'\)\) return;/);
  // auch in einfacher Schrift (fehlende Seitenschrift) trägt das Verszeichen die Klasse ende
  assert.match(mushaf, /const ende = !D\.W\.has\(vi \+ '\.' \+ \(i \+ 1\)\);[^\n]*\n\s*if \(ers\) return `<span class="\$\{k\}\$\{ende \? ' ende' : ''\}"/);
});

test('Einstellung „Verszeichen beim Verdecken“: Standard sichtbar, Option verdeckt sie mit', () => {
  frisch();
  assert.ok(!Z.P.einst.vzZu, 'neues Profil: Verszeichen sichtbar');
  assert.match(app, /if \(Z\.P\.einst\.vzZu\) h\.dataset\.vz = 'zu'; else delete h\.dataset\.vz;/);
  assert.match(app, /wahl\('verszeichen', w => \{ E\.vzZu = w === '1'; themaAnwenden\(\); \}\);/);
  const gruppe = app.slice(app.indexOf("tx('einstellungen.gruppe_funktionen')"), app.indexOf("tx('einstellungen.gruppe_zeit')"));
  assert.ok(gruppe.includes('id="verszeichen"'), 'steht unter „Funktionen verwalten“');
  assert.ok(gruppe.includes("tx('einstellungen.verszeichen_zeigen')") && gruppe.includes("tx('einstellungen.verszeichen_verdecken')"));
  assert.ok(css.includes('html:not([data-vz=zu]) .w.zu.ende{color:inherit!important;--wbg:transparent;cursor:default}'));
  assert.ok(css.includes('html[data-stopp]:not([data-vz=zu]) .w.zu.ende::after{display:flex}'));
  // die Regel für sichtbare Verszeichen steht nach .w.zu und .w.zu.naechste und ist spezifischer
  assert.ok(css.indexOf('html:not([data-vz=zu]) .w.zu.ende{') > css.indexOf('.w.zu.naechste{'));
  for (const l of ['de', 'en', 'tr', 'ar', 'fr', 'es', 'ur']) {
    const s = readFileSync(new URL(`../js/sprache/${l}.js`, import.meta.url), 'utf8');
    for (const k of ['verszeichen_titel', 'verszeichen_text', 'verszeichen_zeigen', 'verszeichen_verdecken']) assert.ok(s.includes(`    ${k}: '`), `${l}: ${k}`);
  }
});
