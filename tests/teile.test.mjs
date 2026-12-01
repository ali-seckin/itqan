// S15 · Feineinstellung „Rubʿ/Ḥizb/Ǧuzʾ“: Gliederungen aus den klassischen Teilen, Titel, Wechsel hin und her, Profilprüfung
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { Z, D, lies, frisch, gliederungSetzen, wirdErfuellen, tagSetzenZurueck } from './umgebung.mjs';
import { einheitenZahl, alles } from '../js/auswahl.js';

const daten = await import('../js/daten.js');
const rund = x => JSON.parse(JSON.stringify(x));
after(() => { gliederungSetzen('fort'); tagSetzenZurueck(); });
const ZAHL = { rub: 240, hizb: 60, juz: 30 };
const verse = A => A.flatMap(e => Array.from({ length: e.v[1] - e.v[0] + 1 }, (_, i) => e.v[0] + i));

for (const teil of daten.TEILE) {
  test(`Gliederung ${teil}: ${ZAHL[teil]} Einheiten, alle 6236 Āyāt genau einmal, Bereichsdatei passt`, () => {
    const A = lies(`daten/abschnitte_${teil}.json`), G = lies(`daten/gliederungen/${teil}-1.json`), V = lies('daten/verse.json');
    assert.equal(A.length, ZAHL[teil]);
    assert.deepEqual(G, A.map(e => e.v));
    assert.deepEqual(verse(A), Array.from({ length: 6236 }, (_, i) => i));
    A.forEach((e, i) => {
      assert.equal(e.id, i); assert.equal(e.teil, teil); assert.equal(e.tnr, i + 1); assert.equal(e.ayat, e.v[1] - e.v[0] + 1);
      assert.deepEqual(e.von, V[e.v[0]].slice(0, 2)); assert.deepEqual(e.bis, V[e.v[1]].slice(0, 2));
      assert.ok(e.zeilen > 0 && e.seiten.length > 0 && e.buchstaben > 0);
    });
    assert.deepEqual(daten.gliederungVon(teil, 'v1'), daten.gliederungVon(teil, 'v2'));   // Grenzen an Āyāt: gleich für beide Drucke
    assert.equal(daten.gliederungVon(teil).name, `${teil}-1`);
  });
}

test('Ḥizb = 4 Rubʿ, Ǧuzʾ = 8 Rubʿ; Ǧuzʾ-Anfänge stimmen mit JUZ_VERS überein', () => {
  const R = lies('daten/abschnitte_rub.json'), H = lies('daten/abschnitte_hizb.json'), J = lies('daten/abschnitte_juz.json');
  assert.deepEqual(H.map(e => e.v[0]), R.filter((e, i) => i % 4 === 0).map(e => e.v[0]));
  assert.deepEqual(J.map(e => e.v[0]), R.filter((e, i) => i % 8 === 0).map(e => e.v[0]));
  gliederungSetzen('juz');
  for (let j = 1; j <= 30; j++) assert.equal(J[j - 1].v[0], daten.juzStartVers(j), `Ǧuzʾ ${j}`);
});

test('Stichproben der Standard-Einteilung (Madanī-Muṣḥaf)', () => {
  const R = lies('daten/abschnitte_rub.json'), H = lies('daten/abschnitte_hizb.json'), J = lies('daten/abschnitte_juz.json');
  assert.deepEqual(R[1].von, [2, 26]);      // Rubʿ 2: إِنَّ اللَّهَ لَا يَسْتَحْيِي
  assert.deepEqual(R[105].von, [15, 49]);   // Rubʿ 106: نَبِّئْ عِبَادِي (Tanzil nennt 15:50, quran.com und das Zeichen ۞ 15:49)
  assert.deepEqual(R[239].von, [100, 9]); assert.deepEqual(R[239].bis, [114, 6]);
  assert.deepEqual(H[1].von, [2, 75]); assert.deepEqual(H[59].von, [87, 1]);
  assert.deepEqual(J[1].von, [2, 142]); assert.deepEqual(J[29].von, [78, 1]);
  assert.equal(J[1].seiten[0], 22); assert.equal(J[29].seiten[0], 582);
});

test('Titel und Namen: Rubʿ/Ḥizb/Ǧuzʾ mit Nummer, Name nach den Sūren wie bei ganzen Seiten', () => {
  gliederungSetzen('rub');
  assert.equal(D.gliederung, 'rub-1');
  assert.equal(D.A[0].titel, 'Rubʿ 1 · Ḥizb 1');
  assert.equal(D.A[4].titel, 'Rubʿ 5 · Ḥizb 2');
  assert.equal(daten.abschnittName(D.A[1]), daten.sureName(2));                       // ganz in al-Baqarah
  assert.ok(daten.abschnittName(D.A[0]).includes(daten.sureName(1)) && daten.abschnittName(D.A[0]).includes(daten.sureName(2)));
  gliederungSetzen('hizb'); assert.equal(D.A[3].titel, 'Ḥizb 4 · Ǧuzʾ 2');
  gliederungSetzen('juz'); assert.equal(D.A[29].titel, 'Ǧuzʾ 30');
  assert.ok(daten.ohneTon('rub') && daten.ohneTon('hizb') && daten.ohneTon('juz') && daten.ohneTon('seite'));
  assert.ok(!daten.ohneTon('fort') && !daten.ohneTon('anf'));
});

test('Zahl der Einheiten im geladenen Modus', () => {
  for (const teil of daten.TEILE) { gliederungSetzen(teil); assert.equal(einheitenZahl(alles(), teil), ZAHL[teil]); }
});

const wechsel = modus => { const alt = D.A.map(e => e.v); gliederungSetzen(modus, 'v2'); Z.gliederungUmstellen(alt); Z.plaeneBereinigen(); };

test('Wechsel Fortgeschritten → Rubʿ → Ḥizb → Ǧuzʾ → Seiten → Anfänger → Ǧuzʾ → Fortgeschritten: Stand bleibt 3/3', () => {
  frisch({ pensum: 3 });
  wirdErfuellen();
  const stand = () => { const t = Z.tagesplan(); return [t.fertig.length, t.plan.length]; };
  assert.deepEqual(stand(), [3, 3]);
  for (const m of ['rub', 'hizb', 'juz', 'seite', 'anf', 'juz', 'rub', 'fort']) {
    wechsel(m);
    assert.equal(Z.P.gliederung, D.gliederung);
    assert.deepEqual(stand(), [3, 3], `nach Wechsel zu ${m}`);
    assert.ok(Z.tagesplan().plan.every(id => D.A[id]), m);
  }
});

test('angefangener Tag: 1 von 3 bleibt 1 von 3 über alle Teile', () => {
  frisch({ pensum: 3 });
  const t = Z.tagesplan(), id = t.plan[0];
  Z.abschnittAbschliessen(id, Array.from({ length: D.A[id].ayat }, () => 'ok'));
  for (const m of ['juz', 'hizb', 'rub', 'fort']) {
    wechsel(m);
    const n = Z.tagesplan(); assert.equal(n.fertig.length, 1, m); assert.equal(n.plan.length, 3, m);
  }
});

test('Wechsel hin und zurück: ein gleich sicherer Bereich behält seine Stufe, Fehlerstellen und Summe bleiben', async () => {
  frisch({ modus: 'fort' });
  const fort = lies('daten/gliederungen/fort-2.json');
  const sicher = new Set(D.A.filter(e => e.juz <= 2).map(e => e.id));
  const setzen = () => { Z.P.karten = {}; for (const id of sicher) Z.P.karten[id] = { st: 3, n: 4, fe: 0, zul: null, fa: [] }; };
  Z.fehlerstellenMerken([`${D.A[5].v[0]}.0`], 'haraka');
  Z.speichern();
  const vor = { fstellen: rund(Z.P.fstellen), summe: rund(Z.P.summe) };
  const deckt = ([a, b]) => fort.map((x, i) => i).filter(i => fort[i][0] <= b && fort[i][1] >= a);
  for (const teil of ['rub', 'hizb', 'juz']) {
    setzen();   // jede Runde vom selben Stand aus: ein Teil an der Grenze zum unsicheren Bereich bekommt den schwächeren Stand und gibt ihn beim Zurück weiter
    gliederungSetzen(teil);
    assert.equal(await Z.gliederungAbgleichen(), true);
    assert.equal(Z.P.gliederung, `${teil}-1`);
    let geprueft = 0;
    D.A.forEach((e, nid) => { const os = deckt(e.v); if (os.every(o => sicher.has(o))) { assert.equal(Z.karte(nid).st, 3, `${teil} ${nid + 1}`); geprueft++; } else assert.ok(Z.karte(nid).st < 3); });
    assert.ok(geprueft > 0, teil);
    assert.deepEqual(rund(Z.P.fstellen), vor.fstellen); assert.deepEqual(rund(Z.P.summe), vor.summe);
    gliederungSetzen('fort');
    assert.equal(await Z.gliederungAbgleichen(), true);
    assert.equal(Z.P.gliederung, 'fort-2');
    // zurück: die Abschnitte, die ganz in einem sicheren Teil liegen, sind wieder auf Stufe 3
    const teile = lies(`daten/gliederungen/${teil}-1.json`), sicherTeil = teile.map((v, i) => i).filter(i => deckt(teile[i]).every(o => sicher.has(o)));
    for (const id of sicher) if (sicherTeil.some(i => teile[i][0] <= fort[id][0] && teile[i][1] >= fort[id][1])) assert.equal(Z.karte(id).st, 3, `zurück aus ${teil}: ${id}`);
  }
});

test('Profil im Modus Rubʿ/Ḥizb/Ǧuzʾ besteht die Prüfung (Datei, Konto)', () => {
  for (const teil of daten.TEILE) {
    frisch({ modus: teil });
    assert.equal(Z.P.gliederung, `${teil}-1`);
    wirdErfuellen();
    assert.doesNotThrow(() => Z.profilPruefen(rund({ ...Z.P, log: [] })), teil);
  }
  frisch({ modus: 'fort' });
  assert.throws(() => Z.profilPruefen(rund({ ...Z.P, log: [], einst: { ...Z.P.einst, modus: 'achtel' } })));
});
