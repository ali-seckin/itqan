// S01: Moduswechsel zählt den Tagesstand nicht doppelt, und die Startseite rechnet je Modus mit der passenden Gliederung
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Z, D, gliederungSetzen, frisch, wirdErfuellen, tagSetzenZurueck } from './umgebung.mjs';
import { einheitenZahl, alles, ausBereiche } from '../js/auswahl.js';
after(() => { gliederungSetzen('fort'); tagSetzenZurueck(); });

const wechsel = (modus) => { const alt = D.A.map(e => e.v); gliederungSetzen(modus, 'v2'); Z.gliederungUmstellen(alt); Z.plaeneBereinigen(); };

test('Fortgeschritten → Seiten → Fortgeschritten → Anfänger → Fortgeschritten: Stand bleibt 3/3', () => {
  frisch({ pensum: 3 });
  wirdErfuellen();
  const stand = () => { const t = Z.tagesplan(); return [t.fertig.length, t.plan.length]; };
  assert.deepEqual(stand(), [3, 3]);
  for (const m of ['seite', 'fort', 'anf', 'fort', 'seite', 'anf', 'fort']) {
    wechsel(m);
    assert.deepEqual(stand(), [3, 3], `nach Wechsel zu ${m}`);
    assert.ok(Z.tagesplan().plan.every(id => D.A[id]));
  }
});
test('angefangener Tag: 1 von 3 bleibt 1 von 3', () => {
  frisch({ pensum: 3 });
  const t = Z.tagesplan(), id = t.plan[0];
  Z.abschnittAbschliessen(id, Array.from({ length: D.A[id].ayat }, () => 'ok'));
  for (const m of ['anf', 'seite', 'fort']) {
    wechsel(m);
    const n = Z.tagesplan(); assert.equal(n.fertig.length, 1, m); assert.equal(n.plan.length, 3, m);
  }
});
test('Startseite: Empfehlung rechnet je Modus mit der eigenen Gliederung', () => {
  gliederungSetzen('fort');
  const anfA = JSON.parse(readFileSync(new URL('../daten/abschnitte_anf.json', import.meta.url)));
  const s = alles();
  assert.equal(einheitenZahl(s, 'fort', anfA), 739);
  assert.equal(einheitenZahl(s, 'anf', anfA), 1595);
  const seiten = einheitenZahl(s, 'seite', anfA); assert.ok(seiten > 590 && seiten < 620, String(seiten));
  assert.equal(Z.pensumEmpfehlung(einheitenZahl(s, 'anf', anfA)).N, 1595);
  // Teilauswahl: Anfänger hat mehr Einheiten als Fortgeschritten
  const teil = ausBereiche([[0, 300]]);
  assert.ok(einheitenZahl(teil, 'anf', anfA) > einheitenZahl(teil, 'fort', anfA));
});
