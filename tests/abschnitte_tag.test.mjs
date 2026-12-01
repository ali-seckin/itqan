// S14: Zahl der abgeschlossenen Abschnitte je Tag (Fenster am Balken im Punkte-Diagramm des Profils)
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Z, D, gliederungSetzen, frisch, wirdErfuellen, tagSetzenZurueck, naechsterTag } from './umgebung.mjs';
after(() => { gliederungSetzen('fort'); tagSetzenZurueck(); });

const ok = id => Array.from({ length: D.A[id].ayat }, () => 'ok');
const wechsel = (modus) => { const alt = D.A.map(e => e.v); gliederungSetzen(modus, 'v2'); Z.gliederungUmstellen(alt); Z.plaeneBereinigen(); };
const heuteZeile = art => Z.punkteReihe(art).at(-1);

test('jeder Abschnitt zählt einmal am Tag, ein zweiter Durchgang nicht', () => {
  frisch({ pensum: 3 });
  assert.equal(heuteZeile('tage').a, null);
  wirdErfuellen();
  assert.equal(Z.P.abschnitteTag[Z.heute()], 3);
  const id = Z.tagesplan().plan[0];
  Z.abschnittAbschliessen(id, ok(id), 'frei');   // zweiter Durchgang desselben Abschnitts
  assert.equal(Z.P.abschnitteTag[Z.heute()], 3);
  const frei = D.A.findIndex((e, i) => !Z.tagesplan().fertig.includes(i));
  Z.abschnittAbschliessen(frei, ok(frei), 'frei');   // freies Üben zählt mit
  assert.equal(Z.P.abschnitteTag[Z.heute()], 4);
  const z = heuteZeile('tage'); assert.equal(z.a, 4); assert.ok(z.p > 0);
});

test('Moduswechsel ändert die Zahl des Tages nicht (auch nicht frei Geübtes)', () => {
  frisch({ pensum: 3 });
  wirdErfuellen();
  const frei = D.A.findIndex((e, i) => !Z.tagesplan().fertig.includes(i));
  Z.abschnittAbschliessen(frei, ok(frei), 'frei');
  assert.equal(Z.P.abschnitteTag[Z.heute()], 4);
  for (const m of ['seite', 'fort', 'anf', 'fort']) {
    wechsel(m);
    assert.equal(Z.P.abschnitteTag[Z.heute()], 4, `nach Wechsel zu ${m}`);
    assert.equal(Z.tagesplan().plan.length, 3, m);   // S01: der Plan bleibt 3
  }
});

test('Wochen und Monate summieren, Tage ohne Übung bleiben leer', () => {
  frisch({ datum: '2026-01-05', pensum: 2 });
  wirdErfuellen();
  naechsterTag(); tagSetzenZurueck(); wirdErfuellen();
  naechsterTag(); tagSetzenZurueck();
  const tage = Z.punkteReihe('tage');
  assert.deepEqual(tage.slice(-3).map(x => x.a), [2, 2, null]);
  assert.equal(heuteZeile('wochen').a, 4);
  assert.equal(heuteZeile('monate').a, 4);
});

test('rückwirkend: ältere Profile bekommen die Zahl aus den vorhandenen Tagen', () => {
  frisch({ pensum: 3 });
  wirdErfuellen();
  const alt = JSON.parse(JSON.stringify(Z.P)); delete alt.abschnitteTag;
  const p = Z.ergaenzen(alt);
  assert.deepEqual(p.abschnitteTag, { [Z.heute()]: 3 });
  assert.equal(Z.profilPruefen(JSON.parse(JSON.stringify(p))) != null, true);
  assert.throws(() => Z.profilPruefen({ ...JSON.parse(JSON.stringify(p)), abschnitteTag: { [Z.heute()]: -1 } }));
});

test('Nachbau aus Sockel und Einträgen ergibt dieselbe Zahl wie das Gerät', () => {
  frisch({ pensum: 2 });
  const sockel = JSON.parse(JSON.stringify({ ...Z.P, log: [] }));
  Z.logGrenze(1e9);
  wirdErfuellen();
  const id = Z.tagesplan().plan[0]; Z.abschnittAbschliessen(id, ok(id), 'frei');
  const p = Z.nachbau(sockel, Z.P.log);
  assert.deepEqual(p.abschnitteTag, Z.P.abschnitteTag);
  assert.equal(p.abschnitteTag[Z.heute()], 2);
  Z.logGrenze(0);
});

test('Oberfläche: Balken trägt die Zahl, das Fenster zeigt sie', () => {
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /data-a="\$\{esc\(tx\('profil\.dia_abschnitte'/);
  assert.match(app, /balken\[i\]\.dataset\.a \? `<span>\$\{esc\(balken\[i\]\.dataset\.a\)\}<\/span>`/);
});
