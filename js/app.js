// Itqān · Oberfläche
import { D, GLIEDERUNG, istTeil, ohneTon, ladeDaten, abschnittName, bereichText, zahl, prozent, esc, sureName, sureArabisch, juzVonSeite, juzVonVers, juzStart, ayaWoerter, schriftSeiten } from './daten.js';
import * as Z from './zustand.js';
import * as Lk from './lichtkarte.js';
import { hintergrundSperren, hintergrundFreigeben, ueberlagerung, eigenerRueckschritt } from './sperre.js';
import * as Forschung from './forschung.js';
import * as Fehler from './fehler.js';
import { abzeichen } from './abzeichen.js';
import { navFest } from './navfest.js';
import { SPENDE, spendeMoeglich, freitagFaellig, tagKey, SPENDE_MERKER, ruheRoute } from './unterstuetzen.js';
import { Stapel, paarVon, einheitVon, doppelEntscheid, istGezoomt, wischSperre, seitenDavor, startEinheit, istLang, stapelSeiten, fortLaeufe } from './blaettern.js';
import { seiteHTML, schriftenLaden, schrift, wortHTML, schriftAbgleichen, zeilenEinpassen, grenzenZeichnen, seitenText, wortText, textFuerLeser } from './mushaf.js';
import { ornamentSVG, groesse, KLASSEN_TEXT, ornamentInfo } from './ornamente.js';
import { VERSION, NEUIGKEITEN, RUECKMELDUNG_AN, UEBERGANG, andereVersion } from './version.js';
import * as Ab from './abgleich.js';
import { fuehrung, gesehen as tourGesehen, merken as tourMerken, zuruecksetzen as tourZuruecksetzen } from './fuehrung.js';
import * as S from './suche.js';
import * as NL from './aehnlich.js';
import * as AF from './abfragen.js';
import { wahlZeichnen, ausAbschnitten, ausBereiche, zuBereichen, zuAbschnitten, istAlles, istLeer, seitenZahl, alles, einheitenZahl } from './auswahl.js';
import * as RB from './rueckblick.js';
import { UEBERSETZUNGEN, uebersetzungLaden } from './uebersetzung.js';
import { fragen, glossar, tasten as hilfeTasten } from './hilfe.js';
import { tx, alsHtml, gebiet, SPRACHEN, spracheMerken, spracheVergessen, durchlaufSetzen, spracheGewaehlt, geraeteSprache } from './sprache.js';
import { NATIV, mitteilungMoeglich, mitteilungAn, mitteilungSchalten, mitteilungPlanen, mitteilungPruefen, kalenderDatei, profilSpiegeln, profilSpiegelHolen, statusleiste } from './nativ.js';
const komma = () => gebiet('komma') ?? ', ';

const app = document.getElementById('app');
const nav = document.getElementById('nav');
let letzteEreignisse = [];
// Zurück-Knöpfe und Sprünge in den Vorlagen tragen ihr Ziel als data-Attribut (keine Inline-Behandler, die Policy der Seite verbietet sie):
// data-ziel="#profil" wechselt dorthin, data-zurueck="#mushaf" geht im Verlauf zurück und nimmt das Ziel nur, wenn es keinen Verlauf gibt
document.addEventListener('click', ev => {
  const b = ev.target.closest?.('[data-ziel], [data-zurueck]'); if (!b) return;
  if (b.dataset.ziel) location.hash = b.dataset.ziel;
  else if (history.length > 1) history.back();
  else location.hash = b.dataset.zurueck || '#heute';
});

// ---------- Erscheinungsbild ----------
const dunkelMQ = matchMedia('(prefers-color-scheme: dark)');
// Farbe der Stoppzeichen: Standard und die frühere Auswahl „1“ sind jetzt „Gold und Türkis“ (Schlüssel 6)
const stoppWahl = () => { const s = Z.P?.einst.stopp; return !s || s === '1' ? '6' : s; };
function themaAnwenden() {
  let wahl = Z.P?.einst.thema; if (!wahl) { try { wahl = localStorage.getItem('itqan-thema') || 'auto'; } catch (e) { wahl = 'auto'; } }
  const modus = wahl === 'auto' ? (dunkelMQ.matches ? 'dunkel' : 'hell') : wahl;
  document.documentElement.dataset.modus = modus;
  document.querySelector('meta[name=theme-color]').content = modus === 'dunkel' ? '#0d2230' : '#f3e8d2';
  // Lesbarkeit: Seitengröße (--sm) und Schriftgröße (--tm) aus den Einstellungen; data-gross nur über 100 %
  if (Z.P) {
    const h = document.documentElement, sm = Z.P.einst.seitenGroesse || 100, tm = Z.P.einst.textGroesse || 100;
    h.style.setProperty('--sm', sm / 100); h.style.setProperty('--tm', tm / 100);
    if (sm > 100) h.dataset.gross = '1'; else delete h.dataset.gross;
    const sk = stoppWahl(); if (sk === 'aus') delete h.dataset.stopp; else h.dataset.stopp = sk;   // Farbe der Stoppzeichen
    if (Z.P.einst.vzZu) h.dataset.vz = 'zu'; else delete h.dataset.vz;   // Verszeichen beim Üben mit verdecken (Einstellung, Standard: sichtbar)
  }
}
dunkelMQ.addEventListener('change', themaAnwenden);
// Zoomen mit zwei Fingern bleibt erlaubt (Barrierefreiheit); die Seitengröße lässt sich zusätzlich fest einstellen

// ---------- Hilfen ----------
function toast(text, ms = 2600) {
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); t.textContent = text;
  // In der Übung steht der Toast über der Steuerleiste, nicht über ihren Knöpfen
  const st = document.querySelector('.steuerung'), oben = st?.getBoundingClientRect().top;
  if (oben > 80 && oben < innerHeight) t.style.bottom = (innerHeight - oben + 10) + 'px';
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('an')); setTimeout(() => { t.classList.remove('an'); setTimeout(() => t.remove(), 400); }, ms);
}
const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// „Āyāt sicher“ überall nach derselben Formel (Heute, Wochenkarte, Profil, Lehreransicht): richtig zählt ganz, mit Hilfe oder gezögert halb
const sicherAnteil = s => { const r = +s?.r || 0, f = +s?.f || 0, h = +s?.h || 0; return r + f + h ? Math.round(100 * (r + h * .5) / (r + f + h)) : 0; };
// Itqān-Punkte steigen kurz über der bewerteten Āya auf
function punktePop(text, el) {
  const r = el?.getBoundingClientRect(), p = document.createElement('div');
  p.className = 'punkt-pop'; p.textContent = text;
  p.style.left = (r ? Math.min(innerWidth - 36, Math.max(36, r.left + r.width / 2)) : innerWidth / 2) + 'px';
  p.style.top = (r && r.top > 50 && r.top < innerHeight - 200 ? r.top : innerHeight - 230) + 'px';
  document.body.appendChild(p); setTimeout(() => p.remove(), 1500);
}
// Zahlen auf der Abschlussseite zählen kurz hoch
function hochzaehlen(wurzel) {
  for (const b of wurzel.querySelectorAll('[data-hoch]')) {
    const ziel = +b.dataset.hoch, vor = b.dataset.vor || '', t0 = performance.now(), dauer = 900;
    if (ruhig() || !ziel) continue;
    const schritt = t => { const x = Math.min(1, (t - t0) / dauer); b.textContent = vor + zahl(ziel * (1 - Math.pow(1 - x, 3))); if (x < 1 && b.isConnected) requestAnimationFrame(schritt); };
    b.textContent = vor + '0'; requestAnimationFrame(schritt);
    // falls der Browser Animationen anhält (App im Hintergrund): Endwert trotzdem setzen
    setTimeout(() => { if (b.isConnected) b.textContent = vor + zahl(ziel); }, dauer + 200);
  }
}
// Abschluss des Wird: feine Goldfunken, die langsam fallen. Stärke 3 = fehlerfrei, 2 = mit Hilfe, 1 = mit Fehlern (schwächer)
function funkeln(staerke) {
  if (ruhig()) return;
  const n = [0, 9, 20, 34][staerke], f = document.createElement('div');
  f.className = 'funken s' + staerke;
  const FORM = ['stern', 'raute', 'punkt'];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'), gr = (staerke === 1 ? 4 : 5) + Math.random() * (staerke === 1 ? 4 : 8);
    s.className = FORM[i % 3];
    s.style.cssText = `left:${(3 + Math.random() * 94).toFixed(1)}%;width:${gr.toFixed(1)}px;height:${gr.toFixed(1)}px;--dx:${(Math.random() * 60 - 30).toFixed(0)}px;--dr:${(Math.random() * 300 - 150).toFixed(0)}deg;--ziel:${(55 + Math.random() * 40).toFixed(0)}vh;animation-delay:${(Math.random() * (staerke === 1 ? 1.4 : 1.1)).toFixed(2)}s;animation-duration:${((staerke === 1 ? 3.6 : 3) + Math.random() * 1.8).toFixed(2)}s`;
    f.appendChild(s);
  }
  document.body.appendChild(f); setTimeout(() => f.remove(), 7500);
}
function datumText(d = new Date()) {
  const g = d.toLocaleDateString(gebiet('datum'), { weekday: 'long', day: 'numeric', month: 'long' });
  // Die Zeitrechnung (AH, هـ, Hicri …) schreibt jeder Browser anders: Sie wird aus den Teilen genommen, das Kürzel der Sprache setzt datumtext.n_h
  let h = ''; try { h = tx('datumtext.n_h', { a: new Intl.DateTimeFormat(gebiet('hidschri'), { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(d).filter(x => x.type !== 'era').map(x => x.value).join('').replace(/^[\s,،]+|[\s,،]+$/g, '') }); } catch (e) {}
  return g + (h ? '<br>' + h : '');
}
const stufePunkte = st => `<div class="stufe" role="img" aria-label="${tx('stufepunkte.stufe', { a: Z.STUFEN[st] })}" title="${Z.STUFEN[st]}">${[1, 2, 3, 4].map(i => `<i class="${st >= i ? 'an' : ''}"></i>`).join('')}</div>`;
// Die Laterne (App-Symbol), freigestellt: hell = Bronze für die Lesestube, dunkel = Gold für Tezhip
// Das Itqān-Zeichen (Nische mit Flamme, nach Sūra an-Nūr 24:35): hell in Bronze, dunkel in Gold, Farben aus --z1/--z2
const NISCHE = 'M272 820 V470 C272 330 392 230 512 176 C632 230 752 330 752 470 V820 H672 V488 C672 384 592 314 512 270 C432 314 352 384 352 488 V820 Z', FLAMME = 'M512 452 C576 532 600 596 578 652 C566 684 540 706 512 712 C484 706 458 684 446 652 C424 596 448 532 512 452 Z';
const laterne = klasse => `<span class="${klasse} zeichen" aria-hidden="true"><svg viewBox="232 156 560 684"><defs><linearGradient id="zv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--z1)"/><stop offset="1" style="stop-color:var(--z2)"/></linearGradient></defs><path d="${NISCHE}" fill="url(#zv)"/><path d="${FLAMME}" fill="url(#zv)"/></svg></span>`;
const qandil = () => laterne('qandil');
// Kalligrafie des Namens (helle Darstellung dunkelblau, dunkle golden); die Datei der jeweils anderen Darstellung wird per CSS ausgeblendet
const kalli = () => ['tinte', 'gold'].map(f => `<img class="kalli kalli-${f === 'tinte' ? 'hell' : 'dunkel'}" src="icons/kalligraphie-${f}.webp" alt="إِتْقَان" lang="ar" width="700" height="456" decoding="async">`).join('');
const lampeKlein = laterne('lampe-k');
// Liefert 'geteilt', 'geladen' oder false (Teilen abgebrochen).
// Installierte App auf iPhone und iPad: Ein Verweis mit download öffnet dort je nach Version nur eine Vorschau ohne Rückweg, deshalb zuerst das Teilen-Menü.
async function herunterladen(name, inhalt, typ) {
  if (istInstalliert() && !NATIV && ['iphone', 'ipad'].includes(geraet()) && navigator.canShare) {
    try { const datei = new File([inhalt], name, { type: typ }); if (navigator.canShare({ files: [datei] })) { await navigator.share({ files: [datei], title: name }); return 'geteilt'; } }
    catch (e) { if (e.name === 'AbortError') return false; }   // sonst (nicht erlaubt, nicht möglich): der Weg über den Verweis
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([inhalt], { type: typ })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000);
  return 'geladen';
}
function dateiWaehlen(mehrere = false) {
  return new Promise(res => {
    // ohne accept: das iPhone graut unbekannte Endungen wie .itqan sonst aus
    document.querySelectorAll('input[data-dateiwahl]').forEach(x => x.remove());   // Rest einer abgebrochenen Auswahl
    const i = document.createElement('input'); i.type = 'file'; i.multiple = mehrere; i.style.display = 'none'; i.dataset.dateiwahl = '1';
    i.onchange = async () => { const dateien = [...i.files]; i.remove(); res(await Promise.all(dateien.map(f => f.text()))); };
    i.addEventListener('cancel', () => { i.remove(); res([]); });   // Auswahl abgebrochen: nichts bleibt im Dokument, das Versprechen endet leer
    document.body.appendChild(i); i.click();
  });
}
let navSoll = false;
function navSetzen(aktiv) {
  navSoll = !!aktiv;
  if (!aktiv) { nav.classList.add('verdeckt'); return; }
  // Einblenden erst im nächsten Bild, wenn Inhalt und Scrolllage der neuen Ansicht stehen (iPhone: die Leiste hängt sonst am alten Rechteck)
  if (nav.classList.contains('verdeckt')) requestAnimationFrame(() => { if (navSoll) nav.classList.remove('verdeckt'); });
  nav.querySelectorAll('a').forEach(a => { const an = a.dataset.r === aktiv; a.classList.toggle('an', an); if (an) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}

// Freischaltung eines neuen Ranges (js/rangfeier.js, beim ersten Gebrauch geladen): erscheint nach dem Hochzählen der Zahlen, je Rang genau einmal
// (Merker rangGesehen im Profil, gesetzt bevor sie erscheint). Das Band mit dem Rang bleibt danach auf der Seite stehen.
let rfModul = null;
const rfLaden = () => rfModul ??= import('./rangfeier.js').catch(e => { rfModul = null; throw e; });
async function rangFeier(ereignisse) {
  if (!Array.isArray(ereignisse) || !ereignisse.some(x => x.typ === 'rang')) return;
  try {
    const RF = await rfLaden();
    await new Promise(r => setTimeout(r, ruhig() ? 350 : 1150));
    if (!app.querySelector('.rang-band')) return;   // die Seite ist inzwischen eine andere
    await RF.feiern(ereignisse, { P: Z.P, speichern: () => Z.speichern(), zeigen: r => RF.zeigen(r) });
  } catch (e) { console.warn('Rangfeier', e); }   // ohne die Überlagerung bleibt das Band, nichts geht verloren
}
// Arabischer Name als eigene Zeile; in der arabischen und urdu Oberfläche steht der Name schon arabisch da, dann entfällt die Zeile
const arabischZeile = R => /[؀-ۿ]/.test(R.n) ? '' : `<span class="arz" lang="ar">${R.ar}</span>`;
const rangBand = r => `<div class="band rang-band"><span class="abz">${abzeichen(r)}</span><span>${tx('rangband.neuer_rang_was_das_bedeutet', { n: Z.RAENGE[r].n, de: Z.RAENGE[r].de })}</span></div>`;

// ---------- Dialog (statt confirm): Titel, Inhalt, zwei Knöpfe; liefert true oder false ----------
// mehr: optionaler dritter Knopf (Text); wer ihn wählt, bekommt 'mehr' als Ergebnis
function dialog({ titel, html = '', ja = tx('dialog.ok'), nein = tx('dialog.abbrechen'), gefahr = false, jaLeise = false, mehr = '' }) {
  return new Promise(fertig => {
    const d = document.createElement('div'); d.className = 'dialog';
    d.innerHTML = `<div class="dialog-karte" role="dialog" aria-modal="true" aria-label="${esc(titel)}"><h3>${esc(titel)}</h3><div class="dialog-text">${html}</div>
      <div class="reihe">${nein ? `<button class="knopf leise klein" data-a="0">${esc(nein)}</button>` : ''}${mehr ? `<button class="knopf ${gefahr ? 'schlecht' : 'leise'} klein" data-a="2">${esc(mehr)}</button>` : ''}<button class="knopf ${gefahr ? 'schlecht' : jaLeise ? 'leise' : 'haupt'} klein" data-a="1">${esc(ja)}</button></div></div>`;
    const vorher = document.activeElement;   // nach dem Schließen kehrt der Fokus dorthin zurück
    hintergrundSperren(true);
    // Wechselt die Ansicht (auch über die Zurück-Taste), schließt der Dialog wie mit „Abbrechen“; das Ergebnis ist dann null statt false
    let offen = true; const weg = () => zu(null);
    const zu = wert => { if (!offen) return; offen = false; removeEventListener('hashchange', weg); hintergrundSperren(false); d.classList.add('weg'); setTimeout(() => d.remove(), 200); removeEventListener('keydown', taste, true); if (vorher?.isConnected) vorher.focus({ preventScroll: true }); fertig(wert); };
    const taste = ev => {
      if (ev.key === 'Escape') { ev.stopPropagation(); zu(false); return; }
      if (ev.key !== 'Tab') return;
      // der Fokus bleibt im Dialog
      const f = [...d.querySelectorAll('button, a[href], input, select, textarea')].filter(x => !x.disabled); if (!f.length) return;
      const drin = d.contains(document.activeElement);
      if (ev.shiftKey && (!drin || document.activeElement === f[0])) { ev.preventDefault(); f[f.length - 1].focus(); }
      else if (!ev.shiftKey && (!drin || document.activeElement === f[f.length - 1])) { ev.preventDefault(); f[0].focus(); }
    };
    d.onclick = ev => { const a = ev.target.closest('[data-a]'); if (a) zu(a.dataset.a === '1' ? true : a.dataset.a === '2' ? 'mehr' : false); else if (ev.target === d) zu(false); };
    addEventListener('keydown', taste, true); addEventListener('hashchange', weg);
    document.body.appendChild(d); d.querySelector('[data-a="1"]').focus();
  });
}
// ---------- Projekt unterstützen (nur Android-App, Schalter SPENDE.an in js/unterstuetzen.js, derzeit aus) ----------
const SPENDE_HERZ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.7a4.2 4.2 0 0 1 7.5 2.5c0 5.7-7.5 10.3-7.5 10.3z"/></svg>';
const spendeKnopf = () => `<div class="sp-knopf"><a class="knopf haupt" href="${esc(SPENDE.url)}" target="_blank" rel="noopener">${SPENDE_HERZ}${tx('spende.knopf')}</a></div>`;
// Info-Fenster (Profil › Mehr › Projekt unterstützen) und Freitagsfenster; beide führen nur mit einem Tipp auf den Knopf zu PayPal
function spendeFenster(freitag) {
  return dialog({ titel: freitag ? tx('spende.freitag_titel') : tx('spende.titel'), ja: tx('spende.schliessen'), nein: '', jaLeise: true,
    html: freitag ? `<p>${tx('spende.freitag_1')}</p><p>${tx('spende.freitag_2')}</p>${spendeKnopf()}<p class="unter sp-dua">${tx('spende.freitag_dua')}</p>` : `<p>${tx('spende.text_1')}</p><p>${tx('spende.text_2')}</p>${spendeKnopf()}` });
}
// Jeden Freitag beim ersten Start einmal: erst, wenn kein anderes Fenster offen ist und niemand mitten im Üben steht; gemerkt wird erst beim Zeigen
function freitagPruefen(versuch = 0) {
  if (!spendeMoeglich() || !Z.P) return;
  let gemerkt = ''; try { gemerkt = localStorage.getItem(SPENDE_MERKER) || ''; } catch (e) { /* ohne Speicher: dann bei jedem Start */ }
  const jetzt = new Date(); if (!freitagFaellig(jetzt, gemerkt)) return;
  if (document.querySelector('.dialog, .rf') || !ruheRoute(location.hash)) { if (versuch < 40) setTimeout(() => freitagPruefen(versuch + 1), 3000); return; }
  try { localStorage.setItem(SPENDE_MERKER, tagKey(jetzt)); } catch (e) { /* siehe oben */ }
  spendeFenster(true);
}
// ---------- Ausdrückliche Einwilligung (Art. 9 DSGVO): Konto und Lernstand können mittelbar die religiöse Überzeugung zeigen ----------
// Gemerkt wird nur auf diesem Gerät; ohne Speicher fragt die App beim nächsten Mal erneut. Rückgabe: true (erteilt), false (abgelehnt), null (Dialog durch Wechsel der Ansicht geschlossen)
const ART9_SCHLUESSEL = 'itqan-art9-einwilligung';
const art9Erteilt = () => { try { return !!localStorage.getItem(ART9_SCHLUESSEL); } catch (e) { return false; } };
const art9Vergessen = () => { try { localStorage.removeItem(ART9_SCHLUESSEL); } catch (e) { /* nichts zu tun */ } };
async function art9Einholen({ bestehend = false } = {}) {
  if (art9Erteilt()) return true;
  const ja = await dialog({ titel: tx('konto.art9_titel'), html: tx('konto.art9_text') + (bestehend ? `<p class="unter">${tx('konto.art9_alt')}</p>` : ''), ja: tx('konto.art9_ja'), nein: bestehend ? tx('konto.abmelden') : tx('dialog.abbrechen') });
  if (ja === true) { try { localStorage.setItem(ART9_SCHLUESSEL, Z.heute()); } catch (e) { /* ohne Speicher wird erneut gefragt */ } }
  return ja;
}
// Bestehende Konten, die vor dieser Einwilligung angelegt wurden: einmal fragen; wer ablehnt, wird abgemeldet (der Lernstand auf dem Gerät bleibt)
async function art9Bestand() {
  if (art9Erteilt() || !sicher('art9', () => Ab.status().angemeldet, false)) return;
  const ja = await art9Einholen({ bestehend: true });
  if (ja !== false) return;
  try { await Ab.abmelden(); toast(tx('konto.abgemeldet_ok')); } catch (e) { fehlerMerken(e, 'art9'); }
  if (location.hash === '#konto') zeige();
}
// ---------- Bleibender Hinweis am oberen Rand (Speicherfehler, neue Version): steht, bis er geschlossen wird ----------
function leiste(id, text, knoepfe = []) {
  let l = document.getElementById(id);
  if (!l) { l = document.createElement('div'); l.id = id; l.setAttribute('role', 'alert'); l.style.cssText = 'position:fixed;z-index:90;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);margin:0 auto;max-width:560px;background:var(--bg);border-radius:16px;box-shadow:0 6px 24px rgba(0,0,0,.28)'; document.body.appendChild(l); }
  l.innerHTML = `<div class="hinweisbox" style="margin:0"><p>${esc(text)}</p><div class="reihe" style="margin-top:10px">${knoepfe.map((k, i) => `<button type="button" class="knopf ${i ? 'leise' : 'haupt'} klein" data-k="${i}">${esc(k.text)}</button>`).join('')}</div></div>`;
  l.onclick = ev => { const b = ev.target.closest('[data-k]'); if (!b) return; const k = knoepfe[+b.dataset.k]; if (!k.bleibt) l.remove(); k.tun?.(); };
}
// Speichern ist gescheitert (Speicher voll oder gesperrt): einmal deutlich sagen und die Sicherung als Datei anbieten
let speicherGemeldet = false;
function speicherFehlerZeigen() {
  if (speicherGemeldet) return; speicherGemeldet = true;
  leiste('speicher-fehler', tx('app.speicher_fehler'), [...(Z.P ? [{ text: tx('profil.profil_sichern'), tun: () => profilSichern(), bleibt: true }] : []), { text: tx('hilfe.schliessen'), tun: () => { speicherGemeldet = false; } }]);
}
// Das Profil verlässt das Gerät: Lernprotokoll endet, die geplante Mitteilung der Store-App entfällt, Reste werden aufgeräumt
function profilEntfernen() {
  try { Forschung.zuruecksetzen()?.catch?.(() => {}); } catch (e) { fehlerMerken(e, 'reset-forschung'); }
  if (mitteilungMoeglich) mitteilungSchalten(false).catch(() => {});
  Z.loeschen(); geraetAufraeumen(); erststartZuruecksetzen();
}
// Ohne Profil beginnt die App wieder von vorn: Sprachwahl, Einführung und beim Üben die Erklärungen
function erststartZuruecksetzen() {
  spracheVergessen(); tourZuruecksetzen();
  try { localStorage.removeItem(EINF_KEY); } catch (e) { /* ohne Speicher ist nichts gemerkt */ }
}
// Reste, die zu einem Profil gehören und beim Löschen oder beim Laden eines anderen Profils nicht liegen bleiben dürfen
function geraetAufraeumen() {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('itqan.ganz.') || ['itqan-sicherung-spaeter', 'itqan-uhr-ok'].includes(k)) localStorage.removeItem(k); } catch (e) { /* ohne Speicher gibt es nichts aufzuräumen */ }
  try { Z.zwischenstandLoeschen(); } catch (e) { /* egal */ }
}

// ---------- Gerät und Installation ----------
const istInstalliert = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true || !!globalThis.Capacitor?.isNativePlatform?.();
const istTouch = () => matchMedia('(pointer: coarse)').matches;
const istApple = () => globalThis.Capacitor?.getPlatform?.() === 'ios' || /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);   // iPadOS meldet sich als Mac
function geraet() {
  const ua = navigator.userAgent;
  if (/iPhone|iPod/.test(ua)) return 'iphone';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ipad';
  if (/Android/.test(ua)) return 'android';
  return 'pc';
}
let installHinweis = null;   // Chrome und Edge bieten Installieren mit einem Tipp an
addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); installHinweis = ev; });

// ---------- Profil sichern und laden ----------
// Am Handy öffnet „Profil sichern“ das Teilen-Menü (Dateien, iCloud Drive, WhatsApp), am PC wird die Datei heruntergeladen.
async function profilSichern() {
  const P = Z.P, name = `Itqan-${(P.name || tx('allg.profil')).replace(/[^\p{L}\p{N}]+/gu, '_')}-${Z.heute()}.itqan`;
  const text = await Z.exportDatei();
  let geteilt = false;
  if (istTouch() && navigator.canShare) {
    const datei = new File([text], name, { type: 'application/octet-stream' });
    if (navigator.canShare({ files: [datei] })) {
      try { await navigator.share({ files: [datei], title: tx('profilsichern.itqan_profil') }); geteilt = true; }
      catch (e) { if (e.name === 'AbortError') return false; }
    }
  }
  if (!geteilt) herunterladen(name, text, 'application/octet-stream');
  P.einst.letzteSicherung = new Date().toISOString(); Z.speichern();
  toast(tx('profilsichern.profil_gesichert'));
  return true;
}
const datumKurz = d => d ? new Date(d.length === 10 ? d + 'T12:00' : d).toLocaleDateString(gebiet('datum'), { day: 'numeric', month: 'long', year: 'numeric' }) : tx('datumkurz.noch_nie');
async function profilLaden() {
  const dateien = await dateiWaehlen(); if (!dateien.length) return;   // Auswahl abgebrochen
  const text = dateien[0];   // eine leere Datei ist keine Profildatei: dieselbe Meldung wie bei jeder anderen fremden Datei
  let r;
  try { r = await Z.importDatei(text); } catch (e) { toast(tx('profilladen.das_ist_keine_gueltige_itqan_profildatei')); return; }
  const u = Z.profilUeberblick(r.profil);
  const ok = await dialog({ titel: tx('profilladen.dieses_profil_laden'), ja: tx('profilladen.laden'), html: `<div class="ueberblick">
      <div><span>${tx('profilladen.name')}</span><b>${esc(u.name || tx('profilladen.ohne_namen'))}</b></div>
      <div><span>${tx('profilladen.gesichert_am')}</span><b>${datumKurz(r.exportiert)}</b></div>
      <div><span>${tx('profilladen.zuletzt_geuebt')}</span><b>${datumKurz(u.letzterTag)}</b></div>
      <div><span>${tx('profilladen.abschnitte_geuebt')}</span><b>${zahl(u.abschnitte)}</b></div>
      <div><span>${tx('allg.itqan_punkte')}</span><b>${zahl(u.punkte)}</b></div>
      <div><span>${tx('allg.kette')}</span><b>${tx('profilladen.tage', { kette: u.kette })}</b></div></div>
    ${r.echt ? '' : `<p class="warnung">${tx('profilladen.achtung_die_datei_wurde_nach_dem_sichern')}</p>`}
    ${Z.P ? `<p class="unter">${tx('profilladen.dein_jetziger_stand_auf_diesem_geraet')}</p>` : ''}` });
  if (!ok) return;
  if (Z.P && !Z.schnappschuss('vor dem Laden einer Sicherung')) { toast(tx('app.speicher_fehler'), 5000); return; }   // ohne Schnappschuss wird nichts ersetzt
  if (!Z.P || Z.P.erstellt !== r.profil.erstellt) { Forschung.zuruecksetzen(); geraetAufraeumen(); }   // ein anderes Profil: Lernprotokoll und Zwischenstände enden
  Z.ersetzeProfil(r.profil, r.exportiert);
  try { localStorage.setItem(EINF_KEY, '1'); } catch (e) {}
  location.hash = '#heute'; location.reload();
}

// ---------- Installieren ----------
const teilenSymbol = '<svg class="sym" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>';
const plusSymbol = '<svg class="sym" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
const punkteSymbol = '<svg class="sym" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>';
function installieren() {
  if (!UEBERGANG.installieren || NATIV) { location.replace(Z.P ? '#profil' : '#start'); return; }
  navSetzen(Z.P ? 'profil' : null);
  const g = geraet();
  const schritte = {
    iphone: [tx('installieren.oeffne_itqan_in_safari'), tx('installieren.tippe_unten_auf_teilen', { teilenSymbol: alsHtml(teilenSymbol) }), tx('installieren.waehle_zum_home_bildschirm_dann', { plusSymbol: alsHtml(plusSymbol) })],
    ipad: [tx('installieren.oeffne_itqan_in_safari'), tx('installieren.tippe_oben_auf_teilen', { teilenSymbol: alsHtml(teilenSymbol) }), tx('installieren.waehle_zum_home_bildschirm_dann', { plusSymbol: alsHtml(plusSymbol) })],
    android: [tx('installieren.oeffne_itqan_in_chrome'), tx('installieren.tippe_oben_rechts_auf_das_menue', { punkteSymbol: alsHtml(punkteSymbol) }), tx('installieren.waehle_app_installieren_oder_zum')],
    pc: [tx('installieren.oeffne_itqan_in_chrome_oder_edge'), tx('installieren.klicke_rechts_in_der_adressleiste_auf'), tx('installieren.bestaetige_mit_installieren_itqan')]
  }[g];
  app.innerHTML = `${Z.P ? `<button class="zurueck" data-ziel="#profil">${zurueckPfeil}${tx('allg.profil')}</button>` : `<button class="zurueck" data-zurueck="#heute">${zurueckPfeil}${tx('allg.zurueck')}</button>`}
    <div class="marke">${tx('installieren.itqan_installieren')}<small>${tx('installieren.als_app_auf_dem_home_bildschirm_startet')}</small></div>
    ${istInstalliert() ? `<div class="hinweisbox"><b>${tx('installieren.itqan_ist_auf_diesem_geraet_bereits')}</b></div>` : ''}
    ${installHinweis ? `<button class="knopf haupt" id="jetzt-installieren" style="margin-top:16px">${tx('installieren.jetzt_installieren')}</button>` : ''}
    <ol class="install-schritte">${schritte.map(s => `<li><span>${s}</span></li>`).join('')}</ol>
    <div class="hinweisbox">${tx('installieren.wichtig_wenn_du_schon_im_browser_geuebt', { a: alsHtml(g === 'iphone' || g === 'ipad' ? tx('installieren.auf_dem_iphone_und_ipad_hat_die_app_auf') : tx('installieren.die_installierte_app_und_der_browser')) })}</div>
    ${Z.P ? `<button class="knopf leise" id="inst-sichern">${tx('installieren.profil_jetzt_sichern')}</button>` : ''}`;
  const j = app.querySelector('#jetzt-installieren');
  if (j) j.onclick = async () => { installHinweis.prompt(); const w = await installHinweis.userChoice.catch(() => null); installHinweis = null; if (w?.outcome === 'accepted') toast(tx('installieren.itqan_wird_installiert')); installieren(); };
  const s = app.querySelector('#inst-sichern'); if (s) s.onclick = profilSichern;
}

// ---------- Was ist neu ----------
// Datenschutzerklärung und Impressum stehen auf itqan.at (Deutsch und Englisch). In der Hülle öffnet der Link im Browser des Geräts.
function rechtsLinks() {
  const de = (document.documentElement.lang || 'de').startsWith('de'), basis = de ? 'https://itqan.at/' : 'https://itqan.at/en/';
  const a = (seite, text) => `<a href="${basis}${seite}" target="_blank" rel="noopener">${esc(text)}</a>`;
  return a(de ? 'datenschutz.html' : 'privacy.html', tx('recht.datenschutz')) + ' · ' + a(de ? 'impressum.html' : 'legal-notice.html', tx('recht.impressum'));
}
const VERSION_KEY = 'itqan-version-gesehen';
function neuigkeitenHTML(liste) {
  return liste.map(n => `<div class="neu-eintrag"><div class="neu-kopf"><b>${tx('neuigkeitenhtml.version', { v: n.v })}</b><span>${datumKurz(n.datum)}</span></div><h4>${esc(n.titel)}</h4><ul>${n.punkte.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`).join('');
}
function neuigkeitenSeite() {
  navSetzen('profil');
  app.innerHTML = `<button class="zurueck" data-ziel="#profil">${zurueckPfeil}${tx('allg.profil')}</button>
    <div class="marke">${tx('allg.was_ist_neu')}<small>${tx('neuigkeitenseite.itqan_jede_veroeffentlichung_mit_ihren', { VERSION })}</small></div>
    <div style="margin-top:16px">${neuigkeitenHTML(NEUIGKEITEN)}</div>`;
}
async function neuigkeitenPruefen() {
  let gesehen = null; try { gesehen = localStorage.getItem(VERSION_KEY); } catch (e) {}
  const merken = () => { try { localStorage.setItem(VERSION_KEY, VERSION); } catch (e) {} };
  if (!Z.P) { merken(); return; }
  if (gesehen === VERSION) return;
  const vgl = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x.at(i) || 0) - (y.at(i) || 0); if (d) return d; } return 0; };
  const neu = gesehen ? NEUIGKEITEN.filter(n => vgl(n.v, gesehen) > 0).slice(0, 3) : NEUIGKEITEN.slice(0, 1);
  merken();
  if (neu.length) await dialog({ titel: tx('neuigkeitenpruefen.neu_in_itqan', { VERSION }), html: neuigkeitenHTML(neu), ja: tx('neuigkeitenpruefen.schoen'), nein: '' });
}

// ---------- Rückmeldung ----------
let vorherigeAnsicht = '';
function rueckmeldung() {
  navSetzen('profil');
  const P = Z.P;
  const info = [tx('rueckmeldung.itqan', { VERSION }), tx('rueckmeldung.geraet', { geraet: geraet(), a: alsHtml(istTouch() ? tx('rueckmeldung.touch') : ''), b: alsHtml(istInstalliert() ? tx('rueckmeldung.installiert') : tx('rueckmeldung.im_browser')) }),
    tx('rueckmeldung.bildschirm_fenster', { width: screen.width, height: screen.height, innerWidth, innerHeight }), tx('rueckmeldung.browser', { userAgent: alsHtml(navigator.userAgent) }), tx('rueckmeldung.anzeige', { a: alsHtml(sicher('anzeige', () => `s${navigator.standalone === true ? 1 : 0} d${matchMedia('(display-mode: standalone)').matches ? 1 : 0} v${(window.visualViewport?.scale ?? 1).toFixed(2)}/${Math.round(window.visualViewport?.offsetTop ?? 0)} ${location.host}`)) }),
    P ? tx('rueckmeldung.druck_abschnitte_geuebt', { a: P.einst.ausgabe === 'v1' ? '1405' : '1421', b: alsHtml(P.einst.modus === 'anf' ? tx('rueckmeldung.anfaenger') : P.einst.modus === 'seite' ? tx('rueckmeldung.ganze_seiten') : istTeil(P.einst.modus) ? teilName(P.einst.modus) : tx('rueckmeldung.fortgeschritten')), abschnitte: P.summe.abschnitte }) : tx('rueckmeldung.noch_kein_profil'),
    vorherigeAnsicht ? tx('rueckmeldung.zuletzt_geoeffnet', { vorherigeAnsicht: alsHtml(vorherigeAnsicht) }) : '', letzterFehler() ? tx('rueckmeldung.letzter_fehler', { fehler: alsHtml(letzterFehler()) }) : ''].filter(Boolean);
  let art = tx('allg.fehler');
  app.innerHTML = `<button class="zurueck" data-ziel="#profil">${zurueckPfeil}${tx('allg.profil')}</button>
    <div class="marke">${tx('rueckmeldung.rueckmeldung')}<small>${tx('rueckmeldung.was_ist_dir_aufgefallen_jede')}</small></div>
    <div class="abschnitt"><h3>${tx('rueckmeldung.worum_geht_es')}</h3><div class="wahl" id="rm-art">${[tx('allg.fehler'), tx('rueckmeldung.wunsch'), tx('rueckmeldung.frage'), tx('rueckmeldung.lob')].map(a => `<button data-w="${a}" class="${a === art ? 'an' : ''}">${a}</button>`).join('')}</div>
      <textarea id="rm-text" rows="6" aria-label="${tx('rueckmeldung.rueckmeldung')}" placeholder="${tx('rueckmeldung.beschreibe_kurz_was_passiert_ist_oder')}"></textarea>
      <label class="haken"><input type="checkbox" id="rm-info" checked> ${tx('rueckmeldung.angaben_zum_geraet_mitschicken')}</label>
      <p class="unter rm-info">${info.map(esc).join('<br>')}</p></div>
    <button class="knopf haupt" id="rm-senden">${tx('rueckmeldung.senden')}</button>
    <p class="unter" style="margin-top:8px;text-align:center">${RUECKMELDUNG_AN ? tx('rueckmeldung.oeffnet_eine_e_mail_an_das_itqan_team') : istTouch() ? tx('rueckmeldung.oeffnet_das_teilen_menue_z_b_fuer') : tx('rueckmeldung.oeffnet_dein_e_mail_programm_der_text')}</p>`;
  app.querySelector('#rm-art').onclick = ev => { const w = ev.target.dataset.w; if (!w) return; art = w; app.querySelectorAll('#rm-art button').forEach(b => b.classList.toggle('an', b.dataset.w === w)); };
  app.querySelector('#rm-senden').onclick = async () => {
    const text = app.querySelector('#rm-text').value.trim();
    if (!text) { toast(tx('rueckmeldung.schreib_bitte_kurz_worum_es_geht')); return; }
    const voll = `${tx('allg.itqan')} · ${art}\n\n${text}${app.querySelector('#rm-info').checked ? '\n\n---\n' + info.join('\n') : ''}`;
    const betreff = `${tx('rueckmeldung.itqan', { VERSION })} · ${art}`;
    try { await navigator.clipboard?.writeText(voll); } catch (e) {}
    if (!RUECKMELDUNG_AN && istTouch() && navigator.share) {
      try { await navigator.share({ title: betreff, text: voll }); toast(tx('rueckmeldung.danke_fuer_deine_rueckmeldung')); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    location.href = `mailto:${RUECKMELDUNG_AN}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(voll)}`;
    toast(tx('rueckmeldung.danke_der_text_ist_auch_kopiert'));
  };
}

// ---------- Schnappschüsse (Einstellungen und Start) ----------
// Der Grund steht als festes Kennzeichen im Speicher, angezeigt wird der Text der Sprache
const GRUND_TEXT = { 'täglich': tx('grund_text.taeglich'), 'vor dem Gliederungswechsel': tx('grund_text.vor_dem_wechsel_der_abschnittslaenge'),
  'vor dem Laden einer Sicherung': tx('grund_text.vor_dem_laden_einer_sicherung'), 'vor dem Löschen': tx('grund_text.vor_dem_loeschen'), 'vor dem Zurückholen': tx('grund_text.vor_dem_zurueckholen'),
  'vor dem Konto': tx('grund_text.vor_dem_konto'), 'vor dem Abgleich': tx('grund_text.vor_dem_abgleich') };
function schnappschussListe() {
  const l = Z.schnappschuesse();
  if (!l.length) return `<p class="leer">${tx('schnappschussliste.noch_keine_schnappschuesse')}</p>`;
  return `<div class="schnapp-liste">${l.map(x => `<div class="schnapp"><div><b>${new Date(x.zeit).toLocaleString(gebiet('datum'), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</b><span>${esc(GRUND_TEXT[x.grund] || x.grund)} · ${tx('schnappschussliste.abschnitte_geuebt', { abschnitte: zahl(x.abschnitte), n: x.abschnitte })}</span></div><button class="knopf leise klein" data-zeit="${esc(x.zeit)}">${tx('schnappschussliste.zurueckholen')}</button></div>`).join('')}</div>`;
}
function schnappschussBinden(wurzel) {
  wurzel.querySelectorAll('[data-zeit]').forEach(b => b.onclick = async () => {
    const ok = await dialog({ titel: tx('schnappschussbinden.diesen_stand_zurueckholen'), html: `<p>${tx('schnappschussbinden.itqan_setzt_dein_profil_auf_den_stand', { a: new Date(b.dataset.zeit).toLocaleString(gebiet('datum')) })}</p>`, ja: tx('schnappschussbinden.zurueckholen') });
    if (!ok) return;
    const vorher = Z.P?.erstellt;
    Z.schnappschussZurueck(b.dataset.zeit);
    if (Z.P?.erstellt !== vorher) { Forschung.zuruecksetzen(); geraetAufraeumen(); }
    Z.defektVerwerfen();
    location.hash = '#heute'; location.reload();
  });
}

// Inhalt der täglichen Erinnerung (Store-App: echte Mitteilung; Browser: Kalendereintrag)
function erinnerungInhalt() {
  const E = Z.P?.einst || {}, A = { fajr: tx('einstellungen.anker_fajr'), zuhr: tx('einstellungen.anker_zuhr'), asr: tx('einstellungen.anker_asr'), maghrib: tx('einstellungen.anker_maghrib'), isha: tx('einstellungen.anker_isha'), schlaf: tx('einstellungen.anker_schlaf') };
  // Ruhetage bekommen keine Erinnerung. In einer Pause (auch einer, die morgen beginnt) ruht sie; die ersten Wird-Tage danach stehen einzeln im Plan
  const tage = Array.isArray(E.pensum) && E.pensum.length === 7 ? E.pensum.map(x => x > 0) : null, danach = [];
  const h = Z.P ? Z.heute() : '', p = Z.P ? (Z.P.pausen || []).find(x => x.bis >= h && x.von <= Z.plusTage(h, 1)) : null;
  if (p) for (let d = Z.plusTage(p.bis, 1), i = 0; danach.length < 14 && i < 60; d = Z.plusTage(d, 1), i++) if (!tage || tage[Z.wochentag(d)]) danach.push(d);
  return { zeit: E.erinnerung || '05:30', titel: tx('einstellungen.kalender_titel') + (A[E.anker] ? ' · ' + A[E.anker] : ''), text: tx('einstellungen.kalender_text'), tage, pause: !!p, danach };
}
// Store-App: nach jeder Änderung an Pensum, Pause oder Uhrzeit die Mitteilungen neu planen
const erinnerungNeuPlanen = () => { if (mitteilungMoeglich && Z.P && mitteilungAn()) mitteilungPlanen(erinnerungInhalt()).catch(() => {}); };
// ---------- Alle Seiten offline speichern ----------
const SEITEN_CACHE = 'itqan-seiten-v1';
const seitenUrl = x => `schriften/${D.ausgabe === 'v1' ? 'v1' : 'v2'}/p${x}.woff2`;
async function gespeicherteSeiten() {
  if (!('caches' in window)) return null;
  const c = await caches.open(SEITEN_CACHE), pfad = `/schriften/${D.ausgabe === 'v1' ? 'v1' : 'v2'}/p`;
  return new Set((await c.keys()).map(r => new URL(r.url).pathname).filter(p => p.includes(pfad)).map(p => +p.split(pfad)[1].replace('.woff2', '')));
}
// Die Seiten des heutigen Wird im Hintergrund speichern, damit es auch ohne Netz in Muṣḥaf-Schrift da ist
async function vorratSpeichern() {
  if (NATIV || !Z.P || !navigator.onLine || navigator.connection?.saveData) return;
  try {
    const da = await gespeicherteSeiten(); if (!da) return;
    const t = Z.tagesplan(), cache = await caches.open(SEITEN_CACHE);
    const fehlt = [...new Set(t.plan.filter(x => !t.fertig.includes(x)).flatMap(x => D.A[x]?.seiten || []).flatMap(schriftSeiten))].filter(x => !da.has(x));
    for (let i = 0; i < fehlt.length; i += 3) await Promise.all(fehlt.slice(i, i + 3).map(x => cache.add(seitenUrl(x)).catch(() => {})));
  } catch (e) {}
}

// ---------- Kurzübungen ----------
// ---------- Kette: Fenster mit Länge, Bonus und den nächsten Stufen ----------
function ketteFenster() {
  const n = Z.kettenTage(), kb = Z.kettenBonus(n), beste = Math.max(Z.P.kette.beste || 0, n);
  const stufen = Z.KETTEN_BONUS.map(([t, b]) => `<li class="${n >= t ? 'hat' : kb.naechst === t ? 'dran' : ''}"><span>${tx('heute.kette_stufe_tage', { n: t })}</span><b>+${prozent(b)}</b><em>${n >= t ? '✓' : kb.naechst === t ? tx('heute.kette_noch', { n: t - n }) : ''}</em></li>`).join('');
  dialog({ titel: tx('heute.kette_fenster_titel'), ja: tx('lichtkarte.zu'), nein: '', html: `<div class="kf-kopf">${lampeKlein}<b>${n}</b><span>${tx('heute.tage_kette', { n })}</span></div>
    <p class="kf-bonus">${kb.p ? tx('heute.kette_jetzt', { p: kb.p }) : tx('heute.kettenbonus_keiner')}</p>
    <ul class="kf-stufen">${stufen}</ul>
    <p class="unter" style="margin-top:10px">${tx('heute.kette_hinweis')} ${tx('heute.kette_beste', { n: beste })}</p>` });
}
// Letzte Muṣḥaf-Seite: bleibt auch nach dem Schließen der App erhalten
const seiteMerken = p => { try { localStorage.setItem('itqan.mushaf.seite', String(p)); } catch (e) { /* ohne Speicher geht es auch */ } };
const gemerkteSeite = () => { try { return Math.min(604, Math.max(1, +localStorage.getItem('itqan.mushaf.seite') || 1)); } catch (e) { return 1; } };

// ---------- Nachträglich abhaken: außerhalb der App geübt (Gebet, unterwegs) ----------
function abhakenSeite() {
  navSetzen('heute');
  const offen = Z.heuteAbhakbar();
  app.innerHTML = `<button class="zurueck" data-ziel="#heute">${zurueckPfeil}${tx('titel.heute')}</button>
    <div class="marke">${tx('abhaken.titel')}<small>${tx('abhaken.text')}</small></div>
    ${offen.length ? `<div class="abh-liste" role="group" aria-label="${tx('abhaken.titel')}">${offen.map(id => `<label class="karte abh-zeile"><input type="checkbox" value="${id}"><div class="t"><b>${esc(abschnittName(D.A[id]))}</b><span>${esc(D.A[id].titel)}</span></div></label>`).join('')}</div>
      <div class="reihe" style="margin-top:14px"><button type="button" class="knopf leise" id="abh-alle">${tx('abhaken.alle')}</button><button type="button" class="knopf haupt" id="abh-ok" disabled>${tx('abhaken.knopf')}</button></div>`
    : `<p class="leer" style="margin-top:16px">${tx('abhaken.leer')}</p>`}`;
  if (!offen.length) return;
  const boxen = () => [...app.querySelectorAll('.abh-liste input')], ok = app.querySelector('#abh-ok');
  const pruefen = () => { ok.disabled = !boxen().some(b => b.checked); };
  app.querySelector('.abh-liste').onchange = pruefen;
  app.querySelector('#abh-alle').onclick = () => { const an = !boxen().every(b => b.checked); boxen().forEach(b => { b.checked = an; }); pruefen(); };
  ok.onclick = () => {
    const ev = []; let n = 0;
    for (const b of boxen()) if (b.checked) { const r = Z.abschnittAbhaken(+b.value); if (r) { n++; ev.push(...r.ereignisse); } }
    letzteEreignisse.push(...ev);
    toast(tx('abhaken.fertig', { n }));
    location.hash = ev.some(x => x.typ === 'wird') ? '#fertig' : '#heute';
  };
}

function kurzSeite(was) {
  const von = herkunft('kurz');
  navSetzen(von === 'uebungen' ? 'uebungen' : 'heute');
  if (was === 'zeile') return zeileSeite();
  const arten = [['seite', tx('kurz.seite'), tx('kurz.seite_t')], ['juz', tx('kurz.juz'), tx('kurz.juz_t')], ['uebergang', tx('kurz.uebergang'), tx('kurz.uebergang_t')], ['mitte', tx('kurz.mitte'), tx('kurz.mitte_t')], ...(ohneTon(D.modus) ? [] : [['titel', tx('kurz.titel_aufgabe'), tx('kurz.titel_aufgabe_t')]])];
  app.innerHTML = `<button class="zurueck" data-ziel="#${von}">${zurueckPfeil}${von === 'uebungen' ? tx('allg.ueben') : tx('titel.heute')}</button>
    <div class="marke">${tx('kurz.titel')}<small>${tx('kurz.untertitel')}</small></div>
    <div class="kurz-liste">${arten.map(([k, l, t]) => `<button type="button" class="kurz-karte" data-k="${k}"><b>${l}<em>${tx('kurz.punkte_n', { n: Z.KURZ_PUNKTE[k] })}</em></b><span>${t}</span></button>`).join('')}
      <a class="kurz-karte" href="#kurz/zeile"><b>${tx('kurz.zeile')}<em>${tx('kurz.punkte_n', { n: Z.KURZ_PUNKTE.zeile })}</em></b><span>${tx('kurz.zeile_t')}</span></a>
      <button type="button" class="kurz-karte" data-k="zwillinge"><b>${tx('kurz.zwillinge')}<em>${tx('kurz.punkte_n', { n: Z.KURZ_PUNKTE.zwillinge })}</em></b><span>${tx('kurz.zwillinge_t')}</span></button></div>
    <p class="leer verdeckt" id="kurz-leer" role="status">${tx('kurz.nichts')}</p>`;
  app.querySelector('.kurz-liste').onclick = async ev => {
    const b = ev.target.closest('[data-k]'); if (!b) return;
    const h = b.dataset.k === 'zwillinge' ? await AF.zwillingsZiel() : AF.naechste(b.dataset.k);
    if (h) location.hash = h; else app.querySelector('#kurz-leer').classList.remove('verdeckt');
  };
  window.scrollTo(0, 0);
}
// Zeile auf der Seite: Seite und Āya sind genannt, gefragt ist die Zeile, in der die Āya beginnt
function zeileSeite() {
  const a = AF.zeilenAufgabe();
  app.innerHTML = `<button class="zurueck" data-ziel="#kurz">${zurueckPfeil}${tx('kurz.titel')}</button>
    <div class="marke">${tx('kurz.zeile')}<small>${a ? tx('kurz.zeile_frage', { p: a.p, name: alsHtml(esc(sureName(a.s))), aya: a.a }) : ''}</small></div>
    ${a ? `<div class="kontext verdeckt" id="zeile-aya"></div>
      <div class="zeilenwahl" role="group">${Array.from({ length: a.zeilenZahl }, (_, i) => `<button type="button" data-z="${i + 1}" aria-label="${tx('kurz.zeile_nr', { n: i + 1 })}"><span>${i + 1}</span></button>`).join('')}</div>
      <p class="unter" id="zeile-ergebnis" role="status" style="margin-top:10px"></p>
      <div class="reihe" style="margin-top:12px"><button class="knopf haupt klein verdeckt" id="zeile-weiter">${tx('kurz.nochmal')}</button></div>` : `<p class="leer">${tx('kurz.nichts')}</p>`}`;
  if (!a) return;
  // Die Āya selbst steht oben (die ersten Wörter genügen): niemand weiß aus dem Kopf, welche Āya „al-Faǧr 20“ ist
  const ws = ayaWoerter(a.vi).slice(0, 14), lang = ayaWoerter(a.vi).length > 14;
  Promise.all(ws.map(x => schrift(x[4]))).then(() => {
    const box = app.querySelector('#zeile-aya'); if (!box) return;
    box.innerHTML = `<span>${esc(sureName(a.s))} ${a.a}</span><div class="kz">${ws.map(([, vi, , i]) => wortHTML(vi, i)).join('')}${lang ? ' …' : ''}</div>`;
    box.classList.remove('verdeckt');
  });
  const w = app.querySelector('.zeilenwahl');
  w.onclick = ev => {
    const b = ev.target.closest('button'); if (!b || w.dataset.fertig) return; w.dataset.fertig = '1';
    const d = Math.abs(+b.dataset.z - a.zeile); b.classList.add('gewaehlt'); w.querySelector(`[data-z="${a.zeile}"]`).classList.add('richtig');
    const kb = Z.kurzBuchen('zeile', d === 0 ? 1 : d === 1 ? 0.5 : 0);
    app.querySelector('#zeile-ergebnis').textContent = (d === 0 ? tx('kurz.zeile_genau') : d === 1 ? tx('kurz.zeile_nah') : tx('kurz.zeile_fern', { n: d })) + (kb.punkte ? ` +${kb.punkte} ${tx('allg.itqan_punkte')}` : '') + (kb.gedeckelt ? ` ${tx('kurz.limit', { n: Z.KURZ_TAGESLIMIT })}` : '');
    app.querySelector('#zeile-weiter').classList.remove('verdeckt');
  };
  app.querySelector('#zeile-weiter').onclick = zeileSeite;
  window.scrollTo(0, 0);
}
// ---------- Router ----------
const ROUTEN = { sprachwahl, heute, abhaken: abhakenSeite, kurz: kurzSeite, lernen: lernenSeite, ueben, amstueck: amstueckWahl, fertig, karte: lichtkarte, mushaf, profil, mehr: () => { location.replace('#profil'); }, uebungen: uebungsMenue, konto: kontoSeite, einstellungen, lehrer, start, raenge, einfuehrung, fortschritt: fortschrittSeite, auswertung: auswertungSeite, suche: sucheSeite, aehnlich: aehnlichSeite, vergleich: vergleichSeite, fehlerstellen: fehlerstellenSeite, ornamente: ornamenteSeite, installieren, neu: neuigkeitenSeite, rueckmeldung, rueckblick: rueckblickSeite, hilfe: hilfeSeite, evidenz: evidenzSeite };
// Seitentitel je Ansicht: Bildschirmleser sagen ihn beim Wechsel an
const TITEL = { mehr: tx('allg.profil'), uebungen: tx('allg.ueben'), abhaken: tx('abhaken.titel'), kurz: tx('kurz.titel'), sprachwahl: tx('sprachwahl.titel'), heute: tx('titel.heute'), ueben: tx('allg.ueben'), amstueck: tx('amstueck.titel'), fertig: tx('titel.abschluss'), karte: tx('allg.lichtkarte'), mushaf: tx('allg.mushaf'), profil: tx('allg.profil'), konto: tx('konto.titel'), einstellungen: tx('allg.einstellungen'), lehrer: tx('titel.lehrer'), start: tx('titel.profil_anlegen'), raenge: tx('titel.raenge'), einfuehrung: tx('titel.einfuehrung'),
  lernen: tx('lernen.neu_lernen'), fortschritt: tx('allg.fortschritt'), auswertung: tx('allg.auswertung'), suche: tx('titel.suche'), aehnlich: tx('titel.mutasabihat'), vergleich: tx('titel.vergleich'), fehlerstellen: tx('allg.fehlerstellen'), ornamente: tx('allg.ornamente'), installieren: tx('titel.installieren'), neu: tx('allg.was_ist_neu'), rueckmeldung: tx('titel.rueckmeldung'), rueckblick: tx('allg.rueckblick'), hilfe: tx('titel.hilfe_und_glossar'), evidenz: tx('evidenz.titel') };
// Was gewählt ist, erfährt auch der Bildschirmleser: aria-pressed folgt der Klasse "an"
const GEDRUECKT = '.wahl button, .juzwahl button, .arten button';
new MutationObserver(() => {
  for (const b of app.querySelectorAll(GEDRUECKT)) { const an = b.classList.contains('teil') ? 'mixed' : String(b.classList.contains('an')); if (b.getAttribute('aria-pressed') !== an) b.setAttribute('aria-pressed', an); }   // teil: Ǧuzʾ nur teilweise gewählt }
  // eine Auswahl heißt wie die Überschrift ihres Abschnitts
  for (const g of app.querySelectorAll('.abschnitt .wahl:not([role]), .abschnitt .juzwahl:not([role])')) { const h = g.closest('.abschnitt').querySelector('h3'); if (h) { g.setAttribute('role', 'group'); g.setAttribute('aria-label', h.textContent); } }
}).observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
let scrollBehalten = null;   // beim Blättern im Muṣḥaf bleibt die Scrollhöhe
// Fehler festhalten: eine Ansicht bleibt nie stumm leer, und die Rückmeldung nennt den letzten Fehler
const FEHLER_KEY = 'itqan-letzter-fehler';
function fehlerMerken(e, wo) {
  const z = `${new Date().toISOString().slice(0, 19)} ${wo}: ${e?.name}: ${e?.message} | ${String(e?.stack || '').split('\n').slice(0, 4).join(' / ')}`.slice(0, 700);
  try { localStorage.setItem(FEHLER_KEY, z); } catch (x) {}
  console.error(wo, e);
  Fehler.erfassen(e, wo);   // ruhiges Band mit „Fehler melden“ (js/fehler.js)
  return z;
}
const letzterFehler = () => { try { return localStorage.getItem(FEHLER_KEY) || ''; } catch (e) { return ''; } };
// Teil einer Ansicht, dessen Ausfall nicht die ganze Ansicht kosten darf
const sicher = (wo, f, ersatz = '') => { try { return f(); } catch (e) { fehlerMerken(e, wo); return ersatz; } };
// „Neu laden“ nach einem Fehler: den Worker nach einer neuen Fassung sehen lassen (höchstens drei Sekunden) und die Seite neu laden.
// Kein Vorrat wird gelöscht: Mit Netz fragt der Worker ohnehin bei jeder Programmdatei zuerst das Netz, ohne Netz ist der Vorrat das Einzige,
// womit die App startet. Ein geleerter Vorrat würde erst mit der nächsten Veröffentlichung wieder gefüllt (Nach-Audit 2.00, Plattform N1).
async function neuLadenFrisch() {
  try { await Promise.race([Promise.resolve(navigator.serviceWorker?.getRegistration?.()).then(r => r?.update?.()), new Promise(f => setTimeout(f, 3000))]); } catch (x) { /* dann eben nur neu laden */ }
  location.reload();
}
function fehlerAnsicht(e, name) {
  const z = fehlerMerken(e, name);
  navSetzen(['heute', 'karte', 'mushaf', 'uebungen', 'profil'].includes(name) ? name : 'heute');
  app.innerHTML = `<div class="abschnitt"><h3>${tx('app.fehler_titel')}</h3><p class="unter">${tx('app.fehler_text')}</p>
    <p class="unter" style="word-break:break-word;user-select:text;-webkit-user-select:text;font-size:.8em">${esc(z)}</p>
    <div class="reihe" style="margin-top:12px"><button class="knopf haupt klein" id="fe-neu">${tx('app.fehler_neu_laden')}</button><button class="knopf leise klein" id="fe-melden">${tx('app.fehler_melden')}</button>${sicher('fe-schnapp', () => Z.schnappschuesse().length, 0) ? `<button class="knopf leise klein" id="fe-schnapp">${tx('start.schnappschuss_zurueckholen')}</button>` : ''}</div>
    <div id="fe-schnapp-liste" class="verdeckt" style="margin-top:12px"></div></div>`;
  app.querySelector('#fe-neu').onclick = neuLadenFrisch;
  const fs = app.querySelector('#fe-schnapp');   // auch bei einem kaputten Stand bleibt der Weg zu den Schnappschüssen offen
  if (fs) fs.onclick = () => { const l = app.querySelector('#fe-schnapp-liste'); l.innerHTML = sicher('fe-liste', schnappschussListe); schnappschussBinden(l); l.classList.remove('verdeckt'); };
  app.querySelector('#fe-melden').onclick = () => { Fehler.melden(); };
}
// Menüseiten: das Zeichen des Reiters steht vor der Überschrift (wie das Itqān-Zeichen auf Heute)
function menueZeichen(name) {
  const m = app.querySelector(':scope > .marke, :scope > .kopfzeile > .marke'), sv = nav.querySelector(`a[data-r="${name}"] svg`);
  if (!m || !sv || m.classList.contains('mit-zeichen')) return;
  m.classList.add('mit-zeichen');
  m.innerHTML = `<span class="marke-zeichen" aria-hidden="true">${sv.outerHTML}</span><div class="marke-text">${m.innerHTML}</div>`;
}
// ---------- Übersetzung in einer kleinen Blase (Tanzil.net, unverändert, nur nicht kommerziell) ----------
const kreuzSvg = '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
// Sprache der Übersetzung: gewählt in den Einstellungen, sonst die Sprache der App (wenn es dazu eine Übersetzung gibt)
function uebersetzungSprache() {
  const w = Z.P?.einst.uebersetzung;
  if (w === 'aus') return null;
  if (UEBERSETZUNGEN.includes(w)) return w;
  return UEBERSETZUNGEN.includes(gebiet('code')) ? gebiet('code') : null;
}
function blaseSchliessen() { document.querySelector('.uebs-blase')?.remove(); document.querySelectorAll('.w.uebs').forEach(x => x.classList.remove('uebs')); }
// liefert true, wenn die Übersetzung eingeschaltet ist (auch wenn sie sich nicht laden ließ)
async function uebersetzungZeigen(vi) {
  const code = uebersetzungSprache(); if (!code) return false;
  const d = await uebersetzungLaden(code);
  if (!d) { toast(tx('uebers.laedt_nicht')); return true; }
  blaseSchliessen();
  const [s, ay] = D.V[vi];
  document.querySelectorAll(`.w[data-v="${vi}"]`).forEach(x => x.classList.add('uebs'));
  const el = document.createElement('div'); el.className = 'uebs-blase'; el.setAttribute('role', 'region'); el.setAttribute('aria-live', 'polite'); el.setAttribute('aria-label', tx('uebers.link'));
  el.innerHTML = `<button type="button" class="uebs-zu" aria-label="${tx('hilfe.schliessen')}">${kreuzSvg}</button><div class="uebs-kopf">${sureName(s)} ${s}:${ay}</div><p class="uebs-text" lang="${code}"${code === 'ur' ? ' dir="rtl"' : ''}>${esc(d.t[vi])}</p><div class="uebs-quelle">${esc(d.n)}</div>`;
  document.body.appendChild(el);
  const unten = document.querySelector('.steuerung, .vb-regler') || (nav.classList.contains('verdeckt') ? null : nav);
  el.style.bottom = unten ? `${Math.round(innerHeight - unten.getBoundingClientRect().top + 10)}px` : '16px';
  el.querySelector('.uebs-zu').onclick = blaseSchliessen;
  return true;
}
document.addEventListener('click', ev => { if (document.querySelector('.uebs-blase') && !ev.target.closest('.uebs-blase, .w, #uebers')) blaseSchliessen(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') blaseSchliessen(); });
// Woher kommt man auf Kurzübungen und Neu lernen: vom Heute-Reiter oder aus dem Reiter Üben (für Reiter und Zurückknopf)
let aktuelleRoute = '', vorigeRoute = '';
const herkunftMerk = {};
function herkunft(platz) { if (vorigeRoute === 'uebungen') herkunftMerk[platz] = 'uebungen'; else if (vorigeRoute === 'heute') herkunftMerk[platz] = 'heute'; return herkunftMerk[platz] || 'heute'; }
// Laufnummer der Ansicht: wer nach einem await weiterzeichnet, fragt mit ansichtGilt, ob inzwischen eine andere Ansicht geöffnet wurde
let zeigeNr = 0, uebenAufraeumen = null, tagStand = '';
const ansichtGilt = nr => nr === zeigeNr;
const ansichtName = () => (location.hash.slice(1) || 'heute').split('/')[0];
// Solange die Übung oder ihre Abschlussseite steht, wird nichts unter ihr neu gebaut (die Adresse zeigt nach dem Abschluss schon auf Heute)
const inUebung = () => document.body.dataset.ansicht === 'ueben';
const eingabeOffen = () => !!document.querySelector('.dialog, .lk-blatt-wrap, .vollbild, .fh-box, .orn-detail') || !!document.activeElement?.matches?.('input:not([type=checkbox]):not([type=radio]), textarea, select');
const RUHIG = ['heute', 'karte', 'mushaf', 'uebungen', 'profil', 'konto', 'einstellungen'];
const ansichtRuhig = () => RUHIG.includes(ansichtName()) && !inUebung() && !eingabeOffen();
// Dieselbe Ansicht mit neuem Stand: Scrolllage und aufgeklappte Gruppen bleiben
async function neuZeichnen() {
  const offen = [...app.querySelectorAll('details')].map(d => d.open);
  scrollBehalten = scrollY; await zeige();
  app.querySelectorAll('details').forEach((d, i) => { if (offen[i]) d.open = true; });
}
// Falsch gestellte Uhr: liegt das Datum weit nach dem letzten Übungstag, wird einmal gefragt, bevor ein Tagesplan entsteht
const UHR_KEY = 'itqan-uhr-ok';
const uhrFrage = name => !['konto', 'rueckmeldung', 'hilfe', 'evidenz', 'neu', 'einstellungen', 'sprachwahl', 'einfuehrung', 'start'].includes(name) && sicher('uhr', () => Z.uhrSprung(), 0) > 60 && sicher('uhr-ok', () => localStorage.getItem(UHR_KEY), null) !== new Date().toDateString();
function uhrAnsicht() {
  navSetzen(null);
  app.innerHTML = `<div class="abschnitt" style="margin-top:28px"><h3>${tx('app.uhr_titel')}</h3><p class="unter">${tx('app.uhr_text', { datum: new Date().toLocaleDateString(gebiet('datum'), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) })}</p>
    <div class="reihe" style="margin-top:12px"><button class="knopf haupt klein" id="uhr-ja">${tx('app.uhr_stimmt')}</button></div><p class="unter" style="margin-top:12px">${tx('app.uhr_falsch')}</p></div>`;
  app.querySelector('#uhr-ja').onclick = () => { try { localStorage.setItem(UHR_KEY, new Date().toDateString()); } catch (e) { /* dann fragt die App beim nächsten Start noch einmal */ } zeige(); };
}
// Was warten musste, solange geübt wurde: Hinweis auf eine neue Version, Einbau fremder Einträge vom Konto
let neueVersionGezeigt = false, neueVersionPruefung = null, nachholZeit = 0;
// Der Worker hat gewechselt (start.js vermerkt das am Wurzelelement). Hingewiesen wird nur, wenn wirklich eine andere Fassung bereitliegt,
// als diese Seite ausführt: Nach einem gewöhnlichen Update hat die Seite die neue Fassung schon aus dem Netz geladen, dann gibt es nichts neu zu laden.
const neueVersionWartet = () => neueVersionPruefung ??= fetch('js/version.js', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(andereVersion).catch(() => false);
function hinweiseNachholen() {
  if (inUebung()) return;
  if (document.documentElement.dataset.neueVersion && !neueVersionGezeigt) {
    neueVersionGezeigt = true;
    neueVersionWartet().then(ja => {
      if (!ja) { delete document.documentElement.dataset.neueVersion; neueVersionGezeigt = false; neueVersionPruefung = null; return; }
      if (inUebung()) { neueVersionGezeigt = false; return; }   // inzwischen wird geübt: der Hinweis folgt nach der Übung
      leiste('neue-version', tx('app.neue_version'), [{ text: tx('app.fehler_neu_laden'), tun: () => location.reload() }, { text: tx('app.spaeter') }]);
    });
  }
  if (Z.P && Date.now() - nachholZeit > 5000 && sicher('wartet', () => Ab.status().wartet, false) && ansichtRuhig()) { nachholZeit = Date.now(); setTimeout(() => abgleichStill(true), 400); }
}
addEventListener('itqan-neue-version', () => hinweiseNachholen());
async function zeige() {
  const nr = ++zeigeNr;
  blaseSchliessen();
  uebenAufraeumen?.(); uebenAufraeumen = null;   // Aufnahme, Mikrofon und Tasten einer verlassenen Übung enden sicher
  if (!document.querySelector('.dialog, .lk-blatt-wrap')) hintergrundFreigeben();   // keine hängende Scroll-Sperre

  const [name, ...arg] = (location.hash.slice(1) || 'heute').split('/');
  // Erstes Öffnen: zuerst die Einführung, dann das Profil
  if (!Z.P && name !== 'sprachwahl' && !spracheGewaehlt()) { location.replace('#sprachwahl'); return; }   // allererster Start: zuerst die Sprache
  if (!Z.P && name !== 'start' && name !== 'einfuehrung' && name !== 'sprachwahl' && name !== 'konto') { location.replace(einfuehrungGesehen() ? '#start' : '#einfuehrung'); return; }
  if (Z.P && name === 'start') { location.replace('#heute'); return; }   // die Startseite legt nie über ein vorhandenes Profil ein neues
  durchlaufSetzen(!!Z.P?.einst.bereich);   // ohne alle 30 Aǧzāʾ keine Ḫatma, sondern ein Durchlauf
  if (name !== aktuelleRoute) { vorigeRoute = aktuelleRoute; aktuelleRoute = name; }
  const f = ROUTEN[name] || heute;
  if (name !== 'rueckmeldung') vorherigeAnsicht = location.hash || '#heute';
  document.body.dataset.ansicht = ROUTEN[name] ? name : 'heute';
  if (!(name === 'mushaf' && blaetterNahtlos)) document.body.classList.remove('doppelt');
  if (name !== 'mushaf') { mStapel?.zerstoeren(); mStapel = null; }
  if (name !== 'ueben') wachHalten(false);
  tagStand = Z.P ? Z.heute() : '';
  const y = scrollBehalten; scrollBehalten = null;
  if (y == null) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });   // sofort: beendet auch eine noch laufende weiche Scrollbewegung der alten Ansicht
  try { if (Z.P && uhrFrage(name)) uhrAnsicht(); else await f(...arg); }
  catch (e) { if (nr !== zeigeNr) { fehlerMerken(e, name); return; } fehlerAnsicht(e, name); }
  if (nr !== zeigeNr) return;   // inzwischen ist eine andere Ansicht dran
  if (y != null) window.scrollTo(0, y);
  const ansicht = ROUTEN[name] ? name : 'heute';
  document.title = ansicht === 'heute' ? tx('allg.itqan') : `${TITEL[ansicht]} · ${tx('allg.itqan')}`;
  // Tastatur und Bildschirmleser beginnen in der neuen Ansicht, nicht in der alten Navigation
  if (!app.contains(document.activeElement)) app.focus({ preventScroll: true });
  hinweiseNachholen();
}
addEventListener('hashchange', zeige);
// Zurück von der Abschlussseite: ihre Adresse zeigt schon auf Heute, ein Schritt zurück zu „Heute“ löst deshalb keinen hashchange aus
addEventListener('popstate', () => { if (eigenerRueckschritt()) return; const nr = zeigeNr; setTimeout(() => { if (nr === zeigeNr && inUebung() && ansichtName() !== 'ueben') zeige(); }, 60); });

// ---------- Einführung (beim ersten Öffnen, später über Profil oder Start erneut) ----------
const EINF_KEY = 'itqan-einfuehrung';
const einfuehrungGesehen = () => { try { return localStorage.getItem(EINF_KEY) === '1'; } catch (e) { return true; } };
// ---------- Sprachwahl beim ersten Start ----------
// Die Sprache gilt für das Gerät und wird beim Start geladen. Antippen wählt nur aus, erst der Knopf darunter bestätigt
// (in der gewählten Sprache beschriftet). Danach lädt die App neu und beginnt mit der Einführung.
function sprachwahl() {
  navSetzen(null);
  const frei = SPRACHEN.filter(s => s.frei);
  let wahl = spracheGewaehlt() ? gebiet('code') : geraeteSprache();
  if (!frei.some(s => s.code === wahl)) wahl = 'de';
  app.innerHTML = `<div class="start">${qandil()}<h1>${tx('allg.itqan')}</h1><div class="start-kalli">${kalli()}</div>
    <p class="unter" style="margin-top:8px">${tx('sprachwahl.titel')}</p></div>
    <div class="sprachwahl" id="sprachwahl" role="radiogroup" aria-label="${esc(tx('sprachwahl.titel'))}">${frei.map(s => `<button class="knopf leise sw-wahl" role="radio" data-w="${s.code}" lang="${s.code}" dir="${s.rtl ? 'rtl' : 'ltr'}">${esc(s.name)}</button>`).join('')}</div>
    <div class="sprachwahl sw-los"><button class="knopf haupt" id="sw-los">${esc(frei.find(s => s.code === wahl).los)}</button></div>`;
  const los = app.querySelector('#sw-los');
  const zeigen = () => {
    for (const b of app.querySelectorAll('.sw-wahl')) { const an = b.dataset.w === wahl; b.classList.toggle('an', an); b.setAttribute('aria-checked', an ? 'true' : 'false'); }
    const s = frei.find(x => x.code === wahl);
    los.textContent = s.los; los.lang = s.code; los.dir = s.rtl ? 'rtl' : 'ltr';
  };
  zeigen();
  app.querySelector('#sprachwahl').onclick = ev => { const w = ev.target.closest('button')?.dataset.w; if (w) { wahl = w; zeigen(); } };
  los.onclick = () => {
    spracheMerken(wahl);
    const u = new URL(location.href); u.searchParams.delete('sprache'); u.hash = Z.P ? '#heute' : '#einfuehrung';
    history.replaceState(null, '', u); location.reload();
  };
}
function einfuehrung() {
  navSetzen(null);
  const linien = (n, klasse = '') => Array.from({ length: n }, (_, i) => `<i class="${klasse}" style="--i:${i}"></i>`).join('');
  const SCHRITTE = [
    { bild: `<div class="tb-laterne">${qandil()}</div><div class="tb-ar">${kalli()}</div>`,
      titel: tx('einfuehrung.assalamu_alaikum'),
      text: tx('einfuehrung.itqan_begleitet_dich_bei_der_muragaa_des') },
    { bild: `<div class="tb-seite">${[3, 4, 5, 3].map((n, g) => linien(n, 'g' + g)).join('')}</div>`,
      titel: tx('einfuehrung.sinnabschnitte_statt_seiten'),
      text: tx('einfuehrung.der_quran_ist_in_kleine_sinnabschnitte') },
    { bild: `<div class="tb-ayat">${Array.from({ length: 4 }, (_, i) => `<div class="tb-aya" style="--i:${i}"><span class="tb-schleier"></span><span class="tb-schrift"></span><b class="${i === 2 ? 'nein' : 'ja'}">${i === 2 ? '✗' : '✓'}</b></div>`).join('')}</div>`,
      titel: tx('einfuehrung.aufdecken_und_ehrlich_pruefen'),
      text: tx('einfuehrung.die_ayat_sind_verdeckt_du_rezitierst_aus') },
    { bild: `<div class="tb-stufen">${[tx('allg.neu'), tx('einfuehrung.aufbau'), tx('allg.gefestigt'), tx('allg.sicher'), tx('allg.mutqan')].map((s, i) => `<span style="--i:${i}">${s}</span>`).join('')}<div class="tb-zurueck"><span>${tx('einfuehrung.bild_morgen')}</span><span>${tx('einfuehrung.bild_bald')}</span><span>${tx('einfuehrung.bild_seltener')}</span></div></div>`,
      titel: tx('einfuehrung.was_nicht_sitzt_kommt_wieder'),
      text: tx('einfuehrung.jeder_fehlerfreie_durchgang_hebt_einen') },
    { bild: `<div class="tb-licht">${Array.from({ length: 40 }, (_, i) => `<i style="--i:${i};--o:${[.15, .35, .55, .8, 1][(i * 7) % 5]}"></i>`).join('')}</div>`,
      titel: tx('einfuehrung.deine_lichtkarte'),
      text: tx('einfuehrung.je_sicherer_eine_seite_sitzt_desto') },
    { bild: `<div class="tb-kette">${Array.from({ length: 7 }, (_, i) => `<span style="--i:${i}">${lampeKlein}<small>${i + 1}</small></span>`).join('')}</div>`,
      titel: tx('einfuehrung.bestaendigkeit_vor_menge'),
      text: tx('einfuehrung.jeder_tag_mit_erfuelltem_wird_zuendet') },
    { bild: `<div class="tb-liste">${[tx('einfuehrung.abschnittslaenge_waehlen'), tx('einfuehrung.nur_sichere_agza'), tx('einfuehrung.wenig_aber_jeden_tag'), tx('einfuehrung.profil_sichern')].map((t, i) => `<div style="--i:${i}"><b>✓</b>${t}</div>`).join('')}</div>`,
      titel: tx('einfuehrung.bevor_du_dein_profil_anlegst'),
      text: `<ul class="tb-punkte">
        <li>${tx('einfuehrung.abschnittslaenge_wer_erst_seit_kurzem')}</li>
        <li>${tx('einfuehrung.agza_waehle_nur_die_agza_die_du_schon')}</li>
        <li>${tx('einfuehrung.abschnitte_am_tag_lieber_wenig_und_jeden')}</li>
        <li>${tx('einfuehrung.sichern_solange_die_app_in_der_testphase')}</li></ul>` }
  ];
  let i = 0;
  app.innerHTML = `<div class="tutorial">
    <button class="textlink tut-weg" id="tut-weg">${tx('einfuehrung.ueberspringen')}</button>
    <div class="tut-buehne" id="tut-buehne"></div>
    <div class="tut-punkte" id="tut-punkte" role="group">${SCHRITTE.map((_, k) => `<button type="button" data-k="${k}" aria-label="${tx('fuehrung.von', { a: k + 1, n: SCHRITTE.length })}"></button>`).join('')}</div>
    <div class="reihe tut-knoepfe"><button class="knopf leise" id="tut-zurueck">${tx('allg.zurueck')}</button><button class="knopf haupt" id="tut-weiter">${tx('allg.weiter')}</button></div></div>`;
  const buehne = app.querySelector('#tut-buehne'), weiter = app.querySelector('#tut-weiter'), zurueck = app.querySelector('#tut-zurueck');
  const fertig = () => { try { localStorage.setItem(EINF_KEY, '1'); } catch (e) {} location.hash = Z.P ? '#profil' : '#start'; };
  function zeigeSchritt(neu, richtung = 1) {
    i = Math.max(0, Math.min(SCHRITTE.length - 1, neu));
    const s = SCHRITTE[i];
    buehne.innerHTML = `<div class="tut-schritt ${richtung < 0 ? 'rueckwaerts' : ''}"><div class="tut-bild">${s.bild}</div><h2>${s.titel}</h2><div class="tut-text">${s.text}</div></div>`;
    app.querySelectorAll('#tut-punkte button').forEach((p, k) => { p.classList.toggle('an', k === i); if (k === i) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current'); });
    const zurSprache = !i && !Z.P;
    zurueck.style.visibility = i || zurSprache ? 'visible' : 'hidden';
    // Pfeil als eigenes Flex-Element: steht so in jeder Schreibrichtung außen und zeigt zurück
    zurueck.classList.toggle('mit-pfeil', zurSprache);
    zurueck.innerHTML = zurSprache ? `<span aria-hidden="true">${gebiet('richtung') === 'rtl' ? '→' : '←'}</span><span>${esc(tx('einstellungen.sprache'))}</span>` : esc(tx('allg.zurueck'));
    weiter.textContent = i === SCHRITTE.length - 1 ? (Z.P ? tx('einfuehrung.fertig') : tx('einfuehrung.profil_erstellen')) : tx('allg.weiter');
    window.scrollTo(0, 0);
  }
  function hoeheFestlegen() {
    const mess = document.createElement('div'); mess.className = 'tut-mess';
    mess.style.width = buehne.clientWidth + 'px';
    mess.innerHTML = SCHRITTE.slice(0, -1).map(s => `<div class="tut-schritt"><div class="tut-bild">${s.bild}</div><h2>${s.titel}</h2><div class="tut-text">${s.text}</div></div>`).join('');
    document.body.appendChild(mess);
    buehne.style.minHeight = Math.ceil(Math.max(...[...mess.children].map(x => x.offsetHeight))) + 'px';
    mess.remove();
  }
  hoeheFestlegen(); addEventListener('resize', function r() { if (!buehne.isConnected) return removeEventListener('resize', r); hoeheFestlegen(); });
  weiter.onclick = () => i === SCHRITTE.length - 1 ? fertig() : zeigeSchritt(i + 1, 1);
  zurueck.onclick = () => (!i && !Z.P ? (location.hash = '#sprachwahl') : zeigeSchritt(i - 1, -1));
  app.querySelector('#tut-weg').onclick = fertig;
  app.querySelector('#tut-punkte').onclick = ev => { const k = ev.target.dataset.k; if (k != null) zeigeSchritt(+k, +k > i ? 1 : -1); };
  // Wischen: nach links weiter, nach rechts zurück (Arabisch und Urdu umgekehrt)
  let sx = null, sy = null;
  buehne.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  buehne.addEventListener('touchend', e => {
    if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    const vor = gebiet('richtung') === 'rtl' ? dx > 0 : dx < 0;   // in der Leserichtung der Sprache
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) vor ? weiter.click() : (i && zurueck.click());
  });
  zeigeSchritt(0);
}

// ---------- Start ----------
function start() {
  navSetzen(null);
  const s = { name: '', pensum: 3, reihenfolge: 'vorwaerts', zufall: 'einzeln', sel: alles(), thema: 'auto', modus: 'fort', hasanat: '1' };
  const defekt = sicher('defekt', () => Z.defektLesen(), null);   // ein beschädigter Stand wurde beim Laden beiseitegelegt: sagen, was war, und die Wege zurück zeigen
  const tageText = () => {
    const ganz = s.modus === 'seite';
    const ids = einheitenZahl(s.sel, s.modus, anfA);
    // Dauer nach dem Lernmodell als Spanne, wie später in den Einstellungen: von fehlerfrei bis zu dem Fall, dass viel Fälliges dazwischenkommt
    const sp = sicher('spanne', () => Z.khatmaSpanneFuer(ids, s.pensum), null) || { von: Math.ceil(ids / s.pensum), bis: 0 }, weit = sp.bis > sp.von;
    const dauer = istAlles(s.sel) ? (weit ? tx('start.hatma_spanne', { von: sp.von, bis: sp.bis }) : tx('start.eine_hatma_dauert_damit_etwa_tage', { a: sp.von }))
      : (weit ? tx('start.durchlauf_spanne', { von: sp.von, bis: sp.bis }) : tx('start.ein_durchlauf_dauert_damit_etwa_tage', { a: sp.von }));
    return `${ganz ? tx('start.seiten_zahl', { ids }) : tx('start.abschnitte', { ids })} · ${dauer}<br>${(em => tx('start.empfehlung', { min: em.minimal, gold: em.ideal }))(Z.pensumEmpfehlung(ids))}`;
  };
  app.innerHTML = `<div class="start">${qandil()}<h1>${tx('allg.itqan')}</h1><div class="start-kalli">${kalli()}</div>
    <p class="unter" style="margin-top:8px">${tx('start.die_muragaa_des_ganzen_qurans_abschnitt')}</p>
    <a class="textlink" href="#einfuehrung">${tx('start.einfuehrung_noch_einmal_ansehen')}</a></div>
    ${defekt ? `<div class="abschnitt"><h3>${tx('start.defekt_titel')}</h3><p class="unter">${tx('start.defekt_text')}</p>
      <div class="reihe" style="margin-top:10px"><button class="knopf leise klein" id="defekt-sichern">${tx('start.defekt_sichern')}</button><button class="knopf leise klein" id="defekt-weg">${tx('start.defekt_weg')}</button></div></div>` : ''}
    <div class="abschnitt start-laden"><h3>${tx('start.schon_ein_profil')}</h3><p class="unter">${tx('start.wenn_du_itqan_auf_einem_anderen_geraet')}</p>
      <div class="reihe" style="margin-top:10px"><button class="knopf haupt klein" id="start-konto">${tx('konto.mit_konto')}</button><button class="knopf leise klein" id="start-laden">${tx('start.gesichertes_profil_laden')}</button>${Z.schnappschuesse().length ? `<button class="knopf leise klein" id="start-schnapp">${tx('start.schnappschuss_zurueckholen')}</button>` : ''}</div>
      <div id="start-schnapp-liste" class="verdeckt" style="margin-top:12px">${schnappschussListe()}</div></div>
    <div class="abschnitt"><h3>${tx('start.wie_heisst_du')}</h3><div class="feld"><input type="text" id="name" aria-label="${tx('start.wie_heisst_du')}" placeholder="${tx('start.dein_name_fuer_deine_profildatei')}" autocomplete="given-name"></div></div>
    <div class="abschnitt"><h3>${tx('start.was_wiederholst_du')}</h3><p class="unter">${tx('start.waehle_die_agza_die_du_auswendig_kannst')}</p>
      <div id="auswahl"></div></div>
    <div class="abschnitt"><h3 id="pensum-titel">${tx('start.wie_viele_abschnitte_am_tag')}</h3><p class="unter">${tx('start.pro_wochentag_kannst_du_es_spaeter')}</p>
      <div class="zaehler"><button id="minus" aria-label="${tx('start.weniger')}">−</button><b id="pensum">3</b><button id="plus" aria-label="${tx('start.mehr')}">+</button></div>
      <p class="unter" style="text-align:center" id="dauer"></p></div>
    <div class="abschnitt"><h3>${tx('einstellungen.hasanat_titel')}</h3><p class="unter">${tx('einstellungen.hasanat_text')}</p>
      <div class="wahl" id="hasanat" style="margin-top:10px"><button data-w="1" class="an">${tx('einstellungen.hasanat_zeigen')}</button><button data-w="0">${tx('einstellungen.hasanat_ausblenden')}</button></div></div>
    <div class="start-mehr"><h3 class="start-mehr-titel">${tx('start.weitere_einstellungen')}</h3><p class="unter" style="margin:8px 0">${tx('start.weitere_text')}</p>
    <div class="abschnitt"><h3>${tx('start.wie_lang_sollen_die_abschnitte_sein')}</h3>${modusWahl('fort', false)}</div>
    <div class="abschnitt"><h3>${tx('start.in_welcher_reihenfolge')}</h3><div class="wahl reihenfolge-wahl" id="reihenfolge"><button data-w="vorwaerts" class="an">${tx('start.vorwaerts')}<small>${tx('start.bsp_vorwaerts')}</small></button><button data-w="rueckwaerts">${tx('start.rueckwaerts')}<small>${tx('start.bsp_rueckwaerts')}</small></button><button data-w="zufall">${tx('start.zufaellig')}</button></div>
      <div id="zufallwahl" class="verdeckt" style="margin-top:12px"><p class="unter">${tx('start.bei_mehreren_abschnitten_am_tag')}</p><div class="wahl" id="zufall" style="margin-top:8px"><button data-w="einzeln" class="an">${tx('start.verstreute_stellen')}</button><button data-w="block">${tx('start.eine_stelle_am_stueck')}</button></div></div></div>
    <div class="abschnitt"><h3>${tx('start.erscheinungsbild')}</h3><div class="wahl" id="thema"><button data-w="hell">${tx('start.hell')}</button><button data-w="dunkel">${tx('start.dunkel')}</button><button data-w="auto" class="an">${tx('start.wie_geraet')}</button></div></div>
    </div>
    <button class="knopf haupt" id="los" style="margin-top:18px">${tx('start.bismillah_beginnen')}</button>`;
  app.querySelector('#start-laden').onclick = profilLaden;
  if (defekt) {
    app.querySelector('#defekt-sichern').onclick = () => herunterladen(`Itqan-Rohdaten-${String(defekt.zeit || '').slice(0, 10) || Z.heute()}.txt`, defekt.roh, 'text/plain');
    app.querySelector('#defekt-weg').onclick = () => { Z.defektVerwerfen(); start(); };
  }
  app.querySelector('#start-konto').onclick = () => { location.hash = '#konto'; };
  const ssb = app.querySelector('#start-schnapp'); if (ssb) ssb.onclick = () => app.querySelector('#start-schnapp-liste').classList.toggle('verdeckt');
  schnappschussBinden(app);
  const dauerZeigen = () => { const el = app.querySelector('#dauer'); if (el) el.innerHTML = tageText(); };
  // Bei „Anfänger“ rechnet die Empfehlung mit der Anfänger-Gliederung (geladen ist hier die von Fortgeschritten)
  let anfA = null;
  fetch(GLIEDERUNG.anf.datei).then(r => r.ok ? r.json() : null).then(a => { if (!a) return; anfA = a; if (s.modus === 'anf') dauerZeigen(); }).catch(() => {});
  wahlZeichnen(app.querySelector('#auswahl'), s.sel, dauerZeigen, { leer: tx('auswahl.leer_start') });
  const p = d => { s.pensum = Math.min(30, Math.max(1, s.pensum + d)); app.querySelector('#pensum').textContent = s.pensum; app.querySelector('#dauer').innerHTML = tageText(); };
  app.querySelector('#minus').onclick = () => p(-1); app.querySelector('#plus').onclick = () => p(1);
  for (const id of ['reihenfolge', 'zufall', 'thema', 'modus', 'hasanat']) app.querySelector('#' + id).onclick = e => {
    const w = e.target.closest('button')?.dataset.w; if (!w) return; s[id] = w;
    app.querySelectorAll(`#${id} button`).forEach(b => b.classList.toggle('an', b.dataset.w === w));
    if (id === 'reihenfolge') app.querySelector('#zufallwahl').classList.toggle('verdeckt', w !== 'zufall');
    if (id === 'thema') { try { localStorage.setItem('itqan-thema', w); } catch (x) {} themaAnwenden(); }
    if (id === 'modus') { app.querySelector('#pensum-titel').textContent = w === 'seite' ? tx('start.wie_viele_seiten_am_tag') : tx('start.wie_viele_abschnitte_am_tag'); app.querySelector('#dauer').innerHTML = tageText(); }
  };
  app.querySelector('#los').onclick = async () => {
    if (Z.P) { location.replace('#heute'); return; }   // inzwischen gibt es ein Profil (anderes Fenster, Konto): nichts überschreiben
    // Wer noch nichts auswendig kann, beginnt ohne Bestand und lernt nur neu
    const leer = istLeer(s.sel);
    if (leer && !await dialog({ titel: tx('start.ohne_bestand_titel'), html: `<p>${tx('start.ohne_bestand_text')}</p>`, ja: tx('start.ohne_bestand_ja') })) return;
    if (Z.P) { location.replace('#heute'); return; }
    const bereich = leer ? [] : zuAbschnitten(s.sel);
    Z.neuesProfil({ name: app.querySelector('#name').value.trim(), pensum: s.pensum, reihenfolge: s.reihenfolge, bereich: null, thema: s.thema, modus: s.modus });
    tourZuruecksetzen();   // neues Profil: die Erklärungen beim Üben kommen wieder, auch wenn das Gerät sie schon kennt
    Z.P.einst.zufall = s.zufall; Z.P.einst.hasanat = s.hasanat !== '0';
    // Auswahl als Āya-Bereiche merken; die Abschnitte dazu bestimmt die gewählte Gliederung beim Start
    if (bereich) Z.P.einst.auswahl = leer ? [] : zuBereichen(s.sel);
    Z.speichern();
    try { navigator.storage?.persist?.()?.catch?.(() => {}); } catch (e) { /* nicht überall vorhanden */ }
    if (s.modus !== D.modus) { history.replaceState(null, '', '#heute'); location.reload(); return; }   // ohne hashchange: sonst baut Heute den Plan noch in der alten Gliederung
    if (bereich) { Z.P.einst.bereich = bereich; Z.speichern(); }
    location.replace('#heute');   // die Startseite bleibt nicht im Verlauf
  };
  dauerZeigen();
}

// Name mit hervorgehobener Abschnittsnummer für Fließtext (Bonus-Vorschlag und Ähnliches)
const abschnittFett = e => e.nr ? `<strong class="ab-fett">${esc(sureName(e.von[0]))} <span class="ab-nr">${e.nr}</span></strong>` : `<strong class="ab-fett">${esc(abschnittName(e))}</strong>`;
// Sūrenname und Abschnittsnummer fett; die Nummer zeigt farbig, wie gut der Abschnitt sitzt
const STAND_TEXT = { nie: tx('stand_text.noch_nie_wiederholt'), neu: tx('allg.neu'), aufbau: tx('stand_text.im_aufbau'), gefestigt: tx('allg.gefestigt'), sicher: tx('allg.sicher'), mutqan: tx('allg.mutqan'), fehler: tx('stand_text.fehler_im_letzten_durchgang') };
function abschnittMarke(e) {
  const st = Z.abschnittStand(e.id);
  // Ganze Seiten: zwei Seiten derselben Sūra sind sonst nicht zu unterscheiden, darum steht die Seitenzahl dabei
  if (!e.nr) return `<strong class="ab-name" title="${STAND_TEXT[st]}">${abschnittName(e)}${D.modus === 'seite' && e.seiten?.length === 1 ? ` <span class="ab-seite">${tx('sucheseite.s', { vi: e.seiten[0] })}</span>` : e.teil ? ` <span class="ab-seite">${teilName(e.teil)}</span> <span class="ab-nr st-${st}">${e.tnr}</span>` : ''}</strong>`;
  return `<strong class="ab-name">${sureName(e.von[0])} <span class="ab-nr st-${st}" title="${STAND_TEXT[st]}">${e.nr}</span><span class="nur-leser">${komma()}${STAND_TEXT[st]}</span></strong>`;
}

// Wahl zwischen Anfänger, Fortgeschritten und ganzen Seiten; empfohlen bleiben die Sinnabschnitte
// Erklärung mehrerer Wahlmöglichkeiten: jede für sich, mit hervorgehobenem Namen; ein Absatz ohne Namen bleibt ein schlichter Hinweis.
// Jeder Text darf mehrere Möglichkeiten mit <br> trennen; der Name steht als <b>Name:</b> am Anfang.
function optionsListe(texte) {
  const teile = texte.flatMap(t => String(t).split(/<br\s*\/?>/));
  return `<div class="opt-liste unter">${teile.map(t => { const m = t.match(/^\s*<b>(.*?)<\/b>\s*([\s\S]*)$/); return m ? `<div class="opt"><span class="opt-name">${m[1].replace(/\s*[:：]\s*$/, '')}</span>${m[2]}</div>` : `<p class="opt-notiz">${t}</p>`; }).join('')}</div>`;
}
// Name der längeren Teile (Feineinstellung „Rubʿ/Ḥizb/Ǧuzʾ“)
const teilName = m => m === 'rub' ? tx('moduswahl.rub') : m === 'hizb' ? tx('moduswahl.hizb') : tx('moduswahl.juz');
// mitTeilen: nur in den Einstellungen, als kleines Untermenü unter den drei Modi (beim Anlegen des Profils nicht angeboten)
function modusWahl(jetzt, mitHinweis = true, mitTeilen = false) {
  return `<div class="wahl" id="modus" style="margin-top:4px">${[['anf', tx('moduswahl.anfaenger')], ['fort', tx('moduswahl.fortgeschritten')], ['seite', tx('moduswahl.ganze_seiten')]].map(([w, l]) => `<button data-w="${w}" class="${jetzt === w ? 'an' : ''}">${l}</button>`).join('')}</div>
    ${optionsListe([tx('moduswahl.anfaenger_jeder_abschnitt_ist_hoechstens'), tx('moduswahl.ganze_seiten_text'), ...(mitHinweis ? [tx('moduswahl.beim_wechsel_bleibt_dein_fortschritt')] : [])])}
    ${mitTeilen ? `<details class="teil-wahl"${istTeil(jetzt) ? ' open' : ''}><summary>${tx('moduswahl.teile_menue')}</summary>
      <p class="unter">${tx('moduswahl.teile_hinweis')}</p>
      <div class="wahl" id="modus-teil">${['rub', 'hizb', 'juz'].map(w => `<button data-w="${w}" class="${jetzt === w ? 'an' : ''}">${teilName(w)}</button>`).join('')}</div>
      <p class="unter" style="margin-top:8px">${tx('moduswahl.teile_text')}</p></details>` : ''}`;
}

// ---------- Heute ----------
function heute() {
  navSetzen('heute');
  const t = Z.tagesplan(), P = Z.P;
  const pflicht = t.plan.filter(id => t.art[id] !== 'bonus');
  const erledigt = pflicht.filter(id => t.fertig.includes(id)).length;
  const bonusFertig = t.plan.filter(id => t.art[id] === 'bonus' && t.fertig.includes(id)).length;   // jeder geübte Bonusabschnitt zählt im Ring über das Wird hinaus: 4/3, 5/3 ...
  const nurLernen = Array.isArray(P.einst.bereich) && !P.einst.bereich.length;   // kein Bestand: es gibt keinen Wird, nur Neu lernen
  const kz = sicher('konto-zustand', () => Ab.status().zustand, '');
  const kontoHinweis = kz === 'konflikt' ? `<div class="hinweisbox"><b>${tx('konto.braucht_entscheidung')}</b><div class="reihe" style="margin-top:10px"><a class="knopf haupt klein" href="#konto" style="text-decoration:none">${tx('konto.jetzt_entscheiden')}</a></div></div>` : kz === 'fehler' ? `<div class="hinweisbox">${tx('konto.stockt')}</div>` : '';
  // Art des Platzes nach dem Lernmodell (t.ma): neu gelernt, Erstprüfung, fällig; sonst die Runde
  const MARKE = { lektion: tx('heute.marke_lektion'), erst: tx('heute.marke_erst'), faellig: tx('heute.faellig') };
  const offen = t.plan.filter(id => !t.fertig.includes(id));
  const anteil = pflicht.length ? erledigt / pflicht.length : 0;
  const U = 2 * Math.PI * 88;
  const aktiv = Z.ketteAktiv();
  const quote = t.r + t.f + t.h ? sicherAnteil(t) : null;
  const kf = Z.khatmaFortschritt();
  const istFreitag = Z.wochentag(Z.heute()) === 4 && new Date().getDay() === 5 && new Date().getHours() < 22;   // Freitag nach der Uhr, bis 22 Uhr
  // Ruhetag oder Pause: kein Wird, die Kette wartet
  const ps = t.ruhe === 'pause' ? Z.pauseJetzt() : null;
  const ruheHTML = t.ruhe ? `<div class="ruhe-karte">${ps ? `<b>${tx('heute.pause_bis', { bis: tagLang(ps.bis) })}</b><p>${tx('heute.kein_wird_keine_fehlerwiederholung', { a: alsHtml(P.kette.n ? tx('heute.deine_kette_von_tagen_wartet_und_laeuft', { n: P.kette.n }) : tx('heute.danach_geht_es_dort_weiter_wo_du')) })}</p>`
      : t.voll ? `<b>${tx('heute.ruhetag_geuebt')}</b>` : `<b>${tx('heute.heute_ist_ruhetag')}</b><p>${tx('heute.dein_wird_ruht_heute', { a: alsHtml(P.kette.n ? tx('heute.deine_kette_laeuft_am_naechsten_wird_tag') : '') })}</p>`}
    <div class="reihe" style="margin-top:12px"><button class="knopf haupt klein" id="trotzdem">${tx('heute.trotzdem_ueben')}</button>${ps ? `<button class="knopf leise klein" id="pause-ende">${tx('heute.pause_beenden')}</button>` : ''}</div></div>` : '';
  let unter = nurLernen ? tx('heute.nur_neu_lernen') : t.ruhe ? (ps ? tx('heute.du_machst_gerade_eine_pause') : t.voll ? tx('heute.dein_wird_fuer_heute_ist_vollbracht') : tx('heute.heute_ist_dein_ruhetag')) : t.voll ? tx('heute.dein_wird_fuer_heute_ist_vollbracht') : tx('heute.dein_wird_fuer_heute_noch_abschnitte', { a: pflicht.length - erledigt });
  // Die nächste Runde groß mit Starten-Knopf, die weiteren kompakt, Erledigtes zuletzt
  const markeVon = (id, e, fertig) => {
    const art = t.art[id];
    const zwh = Z.zwischenstandLaden(id, art === 'bonus' ? 'bonus' : ''), angefangen = !fertig && zwh?.erg?.length ? `<span class="marke-art angefangen">${tx('heute.angefangen')} · ${zwh.erg.length}/${e.ayat}</span>` : '';
    return angefangen + (art === 'fehler' ? `<span class="marke-art fehler">${tx('allg.wiederholung_nach_fehler')}</span>` : art === 'qadaa' ? `<span class="marke-art qadaa">${tx('heute.qada')}</span>` : art === 'festigen' ? `<span class="marke-art festigen">${tx('allg.festigen')}</span>` : art === 'bonus' ? `<span class="marke-art bonus">${tx('allg.bonus')}</span>` : art === 'zyklus' ? `<span class="marke-art umlauf">${MARKE[Z.platzMarke(t, id)] || tx('heute.runde')}</span>` : '');
  };
  const karteVoll = (id, i) => { const e = D.A[id], fertig = t.fertig.includes(id); return `<a class="karte jetzt${fertig ? ' fertig' : ''}" href="#ueben/${id}" data-id="${id}" style="text-decoration:none;color:inherit">
      <div class="nr">${fertig ? '✓' : i + 1}</div><div class="t"><b>${esc(e.titel)}</b><span>${abschnittMarke(e)} · ${bereichText(e)} · ${tx('allg.zeilen', { zeilen: e.zeilen })} ${markeVon(id, e, fertig)}</span></div>${stufePunkte(Z.karte(id).st)}</a>
      <a class="knopf ${fertig ? 'leise' : 'haupt'} start-knopf" href="#ueben/${id}">${fertig ? tx('heute.erneut_ueben') : tx('heute.starten')}</a>`; };
  const karteKlein = (id, i) => { const e = D.A[id], fertig = t.fertig.includes(id); return `<a class="karte kompakt ${fertig ? 'fertig' : ''}" href="#ueben/${id}" data-id="${id}" style="text-decoration:none;color:inherit">
      <div class="nr">${fertig ? '✓' : i + 1}</div><div class="t"><span>${abschnittMarke(e)} ${markeVon(id, e, fertig)}</span></div>${stufePunkte(Z.karte(id).st)}</a>`; };
  const planReihe = t.plan.filter(id => D.A[id]).map((id, i) => ({ id, i, fertig: t.fertig.includes(id) }));
  const offenIds = planReihe.filter(x => !x.fertig).map(x => x.id);
  let heuteAktiv = offenIds[0] ?? null;   // die aufgeklappte Runde (Titel und Knopf), zuerst die erste offene; antippen klappt eine andere auf, auch eine abgeschlossene
  const planListe = () => planReihe.filter(x => !x.fertig).map(x => x.id === heuteAktiv ? karteVoll(x.id, x.i) : karteKlein(x.id, x.i)).join('')
    + planReihe.filter(x => x.fertig).map(x => x.id === heuteAktiv ? karteVoll(x.id, x.i) : karteKlein(x.id, x.i)).join('');
  const karten = planListe();
  const bonusId = t.voll ? Z.bonusVorschlag() : null;
  const woche = Z.letzteTage(7).map(x => x.t).filter(Boolean);
  const wSum = woche.reduce((s, x) => ({ r: s.r + x.r, f: s.f + x.f, h: s.h + x.h, p: s.p + x.punkte, v: s.v + (x.voll ? 1 : 0) }), { r: 0, f: 0, h: 0, p: 0, v: 0 });
  // ÜBERGANG bis zum Launch mit eigenem Server und App-Store: Erinnerung an die Sicherung und die Karte zum Installieren
  // entfallen dann (Daten liegen auf dem Server, die App kommt aus dem Store). „Profil sichern“ bleibt als freiwillige Funktion.
  // Erinnerung an die Sicherung: 7 Tage nach der letzten (oder nach dem Anlegen), höchstens einmal am Tag wegklickbar
  const seitSicherung = Z.tageZwischen((P.einst.letzteSicherung || P.erstellt).slice(0, 10), Z.heute());
  let spaeter = null; try { spaeter = localStorage.getItem('itqan-sicherung-spaeter'); } catch (e) {}
  let umzugWeg = null; try { umzugWeg = localStorage.getItem('itqan-umzug-weg'); } catch (e) {}
  const umzugKarte = (location.hostname === 'ali-seckin.github.io' || /[?&]umzug\b/.test(location.search)) && umzugWeg !== Z.heute();
  const sicherungFaellig = UEBERGANG.sicherungErinnern && seitSicherung >= 7 && P.summe.abschnitte > 0 && spaeter !== Z.heute() && !Ab.status().verbunden;   // wer mit einem Konto abgleicht, braucht die Erinnerung nicht
  let installWeg = null; try { installWeg = localStorage.getItem('itqan-install-weg'); } catch (e) {}
  const installKarte = UEBERGANG.installieren && !NATIV && sicher('install', () => !istInstalliert() && istTouch(), false) && !installWeg;
  const comebackHTML = t.cb && t.plan.length < Z.pensumAm(Z.heute()) ? `<div class="hinweisbox"><b>${tx('heute.comeback_titel')}</b><p style="margin-top:4px">${tx('heute.comeback_text')}</p><div class="reihe" style="margin-top:8px"><button class="knopf leise klein" id="comeback-voll">${tx('heute.comeback_voll')}</button></div></div>` : '';
  // Neu lernen: offene Lektionen (Ḥifẓ, Ḍabṭ) stehen unter dem Wird; ohne Lektion und ohne freien Abschnitt entfällt der Block
  const lekt = sicher('lektionen', () => Z.lernHeute().filter(l => D.A[l.id]), []), wartend = sicher('lektionen-warten', () => Z.lektionen().length - lekt.length, 0);
  const lernHTML = lekt.length || sicher('lernvorschlag', () => Z.lernVorschlag(), null) != null ? `<div class="titel-klein"><a href="#lernen" style="color:inherit">${tx('lernen.neu_lernen')}</a></div>${lekt.map(lektionKarte).join('')}
    ${!lekt.length && !sicher('lernerlaubt', () => Z.lernErlaubt().ok, true) ? `<p class="unter" style="text-align:center">${tx('lernen.tempo_wartet')}</p>` : ''}
    <div class="klein-zeile" style="justify-content:center"><a class="textlink" href="#lernen">${lekt.length ? (wartend > 0 ? tx('lernen.weitere_warten', { n: wartend }) : tx('lernen.alle_lektionen')) : tx('lernen.erste_lektion')}</a></div>` : '';
  const ring = t.ruhe || nurLernen ? '' : `<div class="ring"><svg width="78" height="78" viewBox="0 0 210 210" aria-hidden="true">
      <defs><linearGradient id="verlauf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--akzent)"/><stop offset="1" stop-color="var(--akzent2)"/></linearGradient></defs>
      <circle cx="105" cy="105" r="88" fill="none" stroke="var(--rand)" stroke-width="12"/>
      <circle class="fort" cx="105" cy="105" r="88" fill="none" stroke="url(#verlauf)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${U}" stroke-dashoffset="${U}"/></svg>
      <div class="mitte"><span class="gross${bonusFertig ? ' ueber' : ''}" aria-label="${tx('heute.von', { erledigt: erledigt + bonusFertig, n: pflicht.length })}">${erledigt + bonusFertig}<span>/${pflicht.length}</span></span></div></div>`;
  const stand = t.ruhe ? '' : `<div class="stand-zahlen"><div><b>${aktiv ? P.kette.n : 0}</b><span>${tx('heute.tage_kette', { n: aktiv ? P.kette.n : 0 })}</span></div>${Z.P.einst.hasanat === false ? '' : `<div><b>${zahl(t.hasanat)}</b><span>${tx('heute.hasanat_heute')}</span></div>`}<div><b>${quote == null ? '·' : prozent(quote)}</b><span>${tx('allg.ayat_sicher')}</span></div></div>`;
  app.innerHTML = `
    <div class="kopfzeile"><div class="marke">${tx('titel.heute')}<small>${sicher('datum', datumText)}</small></div>
      <button type="button" class="pille kette-pille" id="kette-info" title="${tx('heute.tage_in_folge')}" aria-label="${tx('heute.kette_tage_in_folge_zum_profil', { a: aktiv ? P.kette.n : 0 })}">${lampeKlein}${aktiv ? P.kette.n : 0}</button></div>
    <div class="stand-karte"><div class="stand-oben">${ring}<div class="stand-text"><h2 class="gruss">${tx('heute.assalamu_alaikum', { a: alsHtml(P.name ? komma() + esc(P.name) : '') })}</h2><p class="unter">${unter}</p></div></div>${stand}</div>
    ${t.voll && bonusId != null ? `<div class="angebot"><b>${tx('heute.allahumma_barik_noch_kraft_fuer_mehr')}</b><p>${tx('heute.ein_bonusabschnitt_bringt_dir_50_mehr', { abschnittName: alsHtml(abschnittFett(D.A[bonusId])), titel: alsHtml(esc(D.A[bonusId].titel)) })}</p><button id="bonus">${tx('heute.bonusabschnitt_beginnen')}</button></div>` : ''}
    ${kontoHinweis}
    ${nurLernen ? '' : t.ruhe ? ruheHTML : `<div class="titel-klein">${tx('heute.heute_dran')}</div><div id="plan-liste">${karten}</div>`}
    ${sicher('kettenbonus', () => { const kb = Z.kettenBonus(aktiv ? P.kette.n : 0); return `<p class="kette-bonus">${!kb.p ? tx('heute.kettenbonus_keiner') : kb.naechst ? tx('heute.kettenbonus', { p: kb.p, n: kb.naechst }) : tx('heute.kettenbonus_max', { p: kb.p })}</p>`; })}
    ${!t.ruhe && Z.heuteAbhakbar().length ? `<div class="klein-zeile" style="justify-content:center"><a class="textlink" href="#abhaken">${tx('heute.abhaken_link')}</a></div>` : ''}
    ${lernHTML}
    ${comebackHTML}
    ${t.qadaa && !t.voll ? `<div class="hinweisbox">${tx('heute.qada_ist_dein_wird_ausgefallen_holst_du', { qadaaTag: qadaaTag(), n: P.kette.n })}</div>` : ''}
    ${umzugKarte ? `<div class="hinweisbox umzug-hinweis"><button type="button" class="hinweis-x" id="umzug-weg" aria-label="${tx('hilfe.schliessen')}"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><b>${tx('umzug.titel')}</b><br>${tx('umzug.text')}
      <div class="reihe" style="margin-top:10px">${Ab.status().angemeldet ? `<span class="unter">${tx('umzug.bereit')}</span>` : `<a class="knopf haupt klein" href="#konto" style="text-decoration:none">${tx('konto.karte_titel')}</a><button class="knopf leise klein" id="umzug-sichern">${tx('heute.jetzt_sichern')}</button>`}</div></div>` : ''}
    ${sicherungFaellig ? `<div class="hinweisbox sicherung-hinweis">${tx('heute.sichere_dein_profil_deine_fortschritte', { a: alsHtml(P.einst.letzteSicherung ? tx('heute.die_letzte_sicherung_ist_tage_her', { seitSicherung }) : tx('heute.du_hast_dein_profil_noch_nie_gesichert')) })}
      <div class="reihe" style="margin-top:10px"><button class="knopf haupt klein" id="jetzt-sichern">${tx('heute.jetzt_sichern')}</button><button class="knopf leise klein" id="sichern-spaeter">${tx('heute.morgen_erinnern')}</button></div></div>` : ''}
    ${installKarte ? `<div class="hinweisbox install-hinweis">${tx('heute.itqan_als_app_nutzen_auf_dem_home')}
      <div class="reihe" style="margin-top:10px"><a class="knopf haupt klein" href="#installieren" style="text-decoration:none">${tx('heute.so_gehts')}</a><button class="knopf leise klein" id="install-weg">${tx('heute.nicht_mehr_zeigen')}</button></div></div>` : ''}
    ${istFreitag ? sicher('freitag', () => `<div class="titel-klein">${tx('heute.gumua_mubaraka')} · ${tx('heute.deine_woche')}</div><div class="abschnitt" style="margin-top:0">
      <p>${tx('heute.der_ayat_sicher', { a: sicherAnteil(wSum) })} · ${tx('heute.von_7_tagen_erfuellt', { v: wSum.v })} · ${tx('heute.itqan_punkte', { p: zahl(wSum.p) })}</p>
      ${(() => { const bq = Z.behaltensquote(30); return bq.quote == null ? '' : `<p class="unter">${tx('heute.behaltensquote', { a: prozent(Math.round(bq.quote)) })}</p>`; })()}
      <p class="unter" style="margin-top:6px">${tx('heute.eine_neue_woche_ist_ein_guter_neuanfang', { a: alsHtml(Z.schwaechste(1)[0] ? tx('heute.schwaechster_abschnitt_gerade', { abschnittName: abschnittName(D.A[Z.schwaechste(1)[0].id]), titel: alsHtml(esc(D.A[Z.schwaechste(1)[0].id].titel)) }) : '') })}</p></div>`) : ''}
    ${nurLernen ? '' : `<div class="titel-klein">${tx('heute.hatma', { a: P.zyklus.khatma + 1 })}</div>
    <div class="balken"><div style="width:${(kf.anteil * 100).toFixed(1)}%"></div></div>
    <div class="klein-zeile"><span>${tx('heute.von_abschnitten', { fertig: kf.fertig, gesamt: kf.gesamt })}</span><span>${prozent(Math.floor(kf.anteil * 100))}</span></div>`}
`;
  requestAnimationFrame(() => setTimeout(() => app.querySelector('circle.fort')?.setAttribute('stroke-dashoffset', U * (1 - anteil)), 60));
  app.querySelector('#kette-info').onclick = ketteFenster;
  menueZeichen('heute');
  const planEl = app.querySelector('#plan-liste');
  if (planEl) planEl.onclick = ev => {   // offene Runde antippen: sie klappt auf, die bisherige wird wieder klein; gestartet wird mit dem Knopf
    const k = ev.target.closest('a.karte'); if (!k) return;   // der Knopf Starten oder Erneut üben ist ein eigener Link und startet
    ev.preventDefault();
    const zu = k.classList.contains('jetzt');   // die aufgeklappte Karte antippen klappt sie wieder zu, nur der Knopf darunter startet
    heuteAktiv = zu ? null : +k.dataset.id; planEl.innerHTML = planListe();
    if (!zu) planEl.querySelector('.karte.jetzt')?.scrollIntoView({ block: 'nearest' });
  };
  const tz = app.querySelector('#trotzdem'); if (tz) tz.onclick = () => { Z.trotzdemUeben(); heute(); };
  const cbv = app.querySelector('#comeback-voll'); if (cbv) cbv.onclick = () => { Z.comebackBeenden(); heute(); };
  const pe = app.querySelector('#pause-ende'); if (pe) pe.onclick = () => { Z.pauseBeenden(); toast(tx('heute.die_pause_ist_beendet_willkommen_zurueck')); heute(); };
  const b = app.querySelector('#bonus'); if (b) b.onclick = () => location.hash = `#ueben/${bonusId}/bonus`;
  const js = app.querySelector('#jetzt-sichern'); if (js) js.onclick = async () => { if (await profilSichern()) heute(); };
  const uw = app.querySelector('#umzug-weg'); if (uw) uw.onclick = () => { try { localStorage.setItem('itqan-umzug-weg', Z.heute()); } catch (e) {} heute(); };
  const us = app.querySelector('#umzug-sichern'); if (us) us.onclick = async () => { if (await profilSichern()) heute(); };
  const sp = app.querySelector('#sichern-spaeter'); if (sp) sp.onclick = () => { try { localStorage.setItem('itqan-sicherung-spaeter', Z.heute()); } catch (e) {} heute(); };
  const iw = app.querySelector('#install-weg'); if (iw) iw.onclick = () => { try { localStorage.setItem('itqan-install-weg', '1'); } catch (e) {} heute(); };
}

// Datum ausgeschrieben, z. B. „Freitag, 20. November“
const tagLang = d => new Date(d + 'T12:00').toLocaleDateString(gebiet('datum'), { weekday: 'long', day: 'numeric', month: 'long' });
// welcher Wird-Tag für das Qaḍāʾ ausgefallen ist
function qadaaTag() {
  const w = Z.vorigerWirdTag(Z.heute());
  return w === Z.plusTage(Z.heute(), -1) ? tx('qadaatag.gestern') : tx('qadaatag.am', { a: TAGE[Z.wochentag(w)] });
}

// ---------- Doppelseite auf PC und Tablet ----------
// Überall, wo der Muṣḥaf erscheint, zeigen PC und Tablet die aufgeschlagene Doppelseite (ungerade Seite rechts, gerade links).
// Als Handy gilt ein Gerät, dessen kürzere Bildschirmseite unter 600 px liegt; es bleibt einseitig.
// Doppelseite wie im Buch: auf Tablet und PC breit genug, am Handy im Querformat
// (Entscheidung und Paarbildung stehen in js/blaettern.js)
let doppelMerk = null;
const doppelseitig = () => doppelMerk = doppelEntscheid({ breite: innerWidth, hoehe: innerHeight, schirmKurz: Math.min(screen.width, screen.height) }, doppelMerk);
// Seiten zu ganzen Doppelseiten ergänzen und paarweise gruppieren
function doppelseiten(seiten) {
  const paare = new Map();
  for (const x of [...new Set(seiten.flatMap(paarVon))].sort((a, b) => a - b)) { const r = x % 2 ? x : x - 1; if (!paare.has(r)) paare.set(r, []); paare.get(r).push(x); }
  return [...paare.values()];
}
// Vergrößerte Seite (125 oder 150 %): Der Ausschnitt beginnt am rechten Rand. Die gemeinte Seite schiebt sich ganz in den Blick,
// wenn sie in den Ausschnitt passt. Ist sie breiter, entscheidet das einzelne Wort (sichtbar beim Üben).
function seiteHolen(roller, el) {
  const s = el?.closest?.('.seite');
  if (!roller || !s || roller.scrollWidth <= roller.clientWidth + 1) return;
  const R = roller.getBoundingClientRect(), r = s.getBoundingClientRect();
  if (r.width > R.width) return;
  const dx = r.left < R.left ? r.left - R.left - 4 : r.right > R.right ? r.right - R.right + 4 : 0;
  if (dx) roller.scrollBy({ left: dx, behavior: 'auto' });
}
const paarHTML = (seiten, opt) => `<div class="paar">${seiten.map(x => seiteHTML(x, typeof opt === 'function' ? opt(x) : opt)).join('')}</div>`;
// Bildschirm wachhalten (Wake Lock), solange geübt wird. Nicht jedes Gerät erlaubt es, dann bleibt alles beim Alten.
let wachSperre = null, wachWunsch = false;
async function wachHalten(an) {
  wachWunsch = an;
  try {
    if (an) {
      if (!wachSperre && navigator.wakeLock) {
        const sperre = await navigator.wakeLock.request('screen');
        if (!wachWunsch || wachSperre) { await sperre.release(); return; }   // inzwischen nicht mehr gewünscht (Übung verlassen) oder schon eine Sperre da: nicht bis zum Sankt Nimmerleinstag wachhalten
        wachSperre = sperre; sperre.addEventListener('release', () => { if (wachSperre === sperre) wachSperre = null; });
      }
    }
    else if (wachSperre) { const s = wachSperre; wachSperre = null; await s.release(); }
  } catch (e) { /* nicht erlaubt oder Akku sparen */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && wachWunsch && !wachSperre) wachHalten(true); });
// Drehen, Fenstergröße, Zoom: Einzel- oder Doppelseite wird bei jedem Anlass neu bewertet, auch bei der allerersten Drehung und ohne Zoom.
// Entscheidend ist nur, ob sich die Betriebsart ändert; dann wird die Ansicht in einem Zug neu gesetzt (die alte bleibt bis dahin stehen).
// Mehrere Prüfungen kurz nach dem Anlass fangen Geräte ab, die ihre Maße erst nach dem Ereignis melden (iPhone beim Drehen).
function ansichtPruefen() {
  const w = document.documentElement.clientWidth + 'px'; if (document.documentElement.style.getPropertyValue('--vw') !== w) document.documentElement.style.setProperty('--vw', w);   // Breite ohne Bildlaufleiste
  if (document.body.dataset.ansicht !== 'mushaf' || document.body.classList.contains('im-vollbild') || !document.querySelector('.blatt-feld')) return;
  if (doppelseitig() === document.body.classList.contains('doppelt')) return;
  blaetterNahtlos = true; scrollBehalten = scrollY; zeige();
}
let pruefZeiten = [];
const ansichtAnlass = () => { ansichtPruefen(); pruefZeiten.forEach(clearTimeout); pruefZeiten = [150, 500].map(ms => setTimeout(ansichtPruefen, ms)); };
addEventListener('resize', ansichtAnlass); addEventListener('orientationchange', ansichtAnlass);
matchMedia('(orientation: landscape)').addEventListener?.('change', ansichtAnlass); visualViewport?.addEventListener?.('resize', ansichtAnlass);
ansichtPruefen();

// Kleine Doppelseite für die Einblendung: Zeilen des Abschnitts markiert, ungerade Seite rechts
function doppelseiteSkizze(e) {
  const erste = Math.min(...e.seiten), letzte = Math.max(...e.seiten);
  const von = erste % 2 ? erste : erste - 1, bis = Math.min(604, letzte % 2 ? letzte + 1 : letzte);
  const seiten = []; for (let x = von; x <= bis; x++) if (x >= 1) seiten.push(x);
  const seite = x => `<div class="sk-seite ${x % 2 ? 'r' : 'l'}${e.seiten.includes(x) ? ' hier' : ''}">${D.L[x - 1].map(z => {
      if (!z) return '<i class="leer"></i>';
      if (z.kopf) return '<i class="kopf"></i>';
      if (z.basmala) return '<i class="bas"></i>';
      return `<i class="${z.w.some(w => w[1] >= e.v[0] && w[1] <= e.v[1]) ? 'an' : ''}"></i>`;
    }).join('')}<span>${x}</span></div>`;
  // Ḥizb und Ǧuzʾ (Ali, 2.13): nur erste und letzte Seite mit Markierung, dazwischen ein Kartenstapel der vollen Seiten. Die erste Seite liegt wie im Muṣḥaf rechts.
  if (istLang(e)) {
    const st = stapelSeiten(e.seiten);
    if (!st) return '';
    const name = st.mitte && (st.anzahl === 1 ? tx('ueben.stapel_eine', { a: st.mitte[0] }) : tx('ueben.stapel_seiten', { a: st.mitte[0], b: st.mitte[1] }));
    const stapel = st.mitte ? `<div class="sk-stapel" data-karten="${Math.min(3, st.anzahl)}" role="img" aria-label="${esc(name)}"><div class="sk-seite sk-voll" aria-hidden="true">${'<i class="an"></i>'.repeat(15)}<span>${esc(name)}</span></div></div>` : '';
    return `<div class="skizze sk-lang">${seite(st.erste)}${stapel}${st.letzte ? seite(st.letzte) : ''}</div>`;
  }
  // je Doppelseite ein Paar, rechts die ungerade Seite
  const paare = []; for (let x = von; x <= bis; x += 2) paare.push(`<div class="sk-paar">${seite(x)}${x + 1 <= 604 ? seite(x + 1) : ''}</div>`);
  return `<div class="skizze">${paare.join('')}</div>`;
}

// Fester Übungskopf: seine Höhe steht in --uebkopf, damit Scroll-Ziele (scroll-padding-top) und das Nachführen des Textes unter ihm bleiben
function kopfFest(kopf, beiWechsel) {
  if (!kopf) return;
  const setzen = () => { if (kopf.isConnected) document.documentElement.style.setProperty('--uebkopf', kopf.offsetHeight + 'px'); };
  setzen();
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(setzen) : null;
  ro?.observe(kopf);
  // Klebt der Kopf oben (gerollt), bekommt er Hintergrund über die ganze Fensterbreite und den weichen Übergang darunter (2.15, PC-Test).
  // In Ruhe bleibt er durchsichtig und ohne Übergang, damit nichts über den Rahmen der Muṣḥaf-Seite ragt.
  let bild = 0;
  const klebt = () => { bild = 0; if (!kopf.isConnected) return; const oben = parseFloat(getComputedStyle(kopf).top) || 0;
    kopf.classList.toggle('klebt', window.scrollY > 0.5 && kopf.getBoundingClientRect().top <= oben + 1); };
  const pruefen = () => { if (!bild) bild = requestAnimationFrame(klebt); };
  klebt();
  window.addEventListener('scroll', pruefen, { passive: true }); window.addEventListener('resize', pruefen);
  beiWechsel(() => { ro?.disconnect(); window.removeEventListener('scroll', pruefen); window.removeEventListener('resize', pruefen); if (bild) cancelAnimationFrame(bild); document.documentElement.style.removeProperty('--uebkopf'); });
}
// Unterkante des festen Kopfes im Fenster (0 ohne Kopf): darunter beginnt der sichtbare Text
const kopfUnten = () => Math.max(0, document.querySelector('.ueb-kopf')?.getBoundingClientRect().bottom || 0);

// Fortschritt langer Abschnitte als schmaler Balken: gleiche Bewertungen fließen zu einem Lauf zusammen, die aktuelle Āya leuchtet als Marke
const balkenHTML = (n, pos, stand) => fortLaeufe(n, pos, stand).map(([k, m]) => `<i${k ? ` class="${k}"` : ''} style="flex-grow:${m}"></i>`).join('');

// ---------- Üben ----------
// Buchstabentaste unabhängig von Feststelltaste und Tastaturbelegung: lateinische Belegungen liefern den Buchstaben selbst (auch AZERTY, QWERTZ),
// bei arabischer, urdischer oder anderer Schrift gilt die Lage der Taste (R, F, S, W, Z wie auf einer englischen Tastatur)
const buchstabe = ev => { const k = ev.key || ''; if (/^[a-z]$/i.test(k)) return k.toLowerCase(); const m = /^Key([A-Z])$/.exec(ev.code || ''); return k.length === 1 && m ? m[1].toLowerCase() : ''; };
const zurueckPfeil = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
// Am Stück üben und die gemeinsame Mikrofon-Verwaltung stehen in js/amstueck.js, das erst beim ersten Gebrauch geladen wird (steht im Offline-Vorrat)
let asModul = null;
const asLaden = () => asModul ??= import('./amstueck.js').catch(e => { asModul = null; throw e; });
async function amstueckWahl() { const nr = zeigeNr, AS = await asLaden(); if (ansichtGilt(nr)) AS.wahl(asHelfer()); }
// Was die Ansicht „Am Stück üben“ von hier braucht
const asHelfer = () => ({ app, zurueckPfeil, balkenHTML, kopfFest, kopfUnten, zeigeNr: () => zeigeNr, ansichtGilt, navSetzen, toast, ruhig, wachHalten, dialog, doppelseitig, doppelseiten, paarHTML, seiteHolen, punktePop, hochzaehlen, qandil, ornBand, rangBand, rangFeier,
  stellenWahl, abschnittOptionen, buchstabe, uebersetzungSprache, uebersetzungZeigen, blaseSchliessen, zeige, aufraeumen: f => { uebenAufraeumen = f; }, ereignisseSetzen: l => { letzteEreignisse = l; } });
// Symbole der runden Knöpfe der Übungsleiste (Aufnahme, Stopp, Wiedergabe, Pause): gezeichnet statt als Schriftzeichen, damit sie in jeder Schrift gleich groß sind und die Leiste sich beim Wechsel nicht verschiebt
const IKONEN = { auf: '<circle cx="12" cy="12" r="6.5"/>', stopp: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.2"/>', play: '<path d="M8.5 5.5v13l10.5-6.5z"/>', pause: '<rect x="6.8" y="5.5" width="3.7" height="13" rx="1"/><rect x="13.5" y="5.5" width="3.7" height="13" rx="1"/>' };
const ikon = n => `<svg class="ikon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">${IKONEN[n]}</svg>`;
async function ueben(idText, quelle, fokusText) {
  uebenAufraeumen?.(); uebenAufraeumen = null;   // „Noch einmal üben“ baut die Übung ohne Wechsel der Adresse neu auf
  const lauf = zeigeNr;
  const AS = await asLaden();
  if (!ansichtGilt(lauf)) return;
  if (idText === 'amstueck') return AS.lauf(asHelfer(), quelle, fokusText);   // Am Stück üben: eigene Ansicht (#ueben/amstueck/<Abschnitt>[/weiter])
  AS.Mikro.alleFrei();   // nichts, was eine frühere Übung am Mikrofon offen ließ, stört die neue
  navSetzen(null);
  const id = +idText; let e = D.A[id]; if (!e) { location.hash = '#heute'; return; }
  // Fehlerstelle üben: nur diese eine Āya, mit der Āya davor als Orientierung
  if (quelle === 'stelle') {
    const fv = +fokusText; if (!(fv >= e.v[0] && fv <= e.v[1])) { location.hash = '#fehlerstellen'; return; }
    e = { ...e, v: [fv, fv], von: [D.V[fv][0], D.V[fv][1]], bis: [D.V[fv][0], D.V[fv][1]], ayat: 1, seiten: [...new Set(ayaWoerter(fv).map(x => x[5]))].sort((a, b) => a - b) };
  }
  // Kurzübung (siehe abfragen.js): eine oder wenige Āyāt aus dem Abschnitt mit eigenem Hinweis, ohne Wirkung auf Stufe und Karte
  const ABF = quelle === 'abfrage' ? (([av, ab, ac, ak, an]) => ({ von: +av, bis: +ab, ctx: ac === '1', art: ak, n: +an }))(String(fokusText).split('_')) : null;
  if (ABF) {
    if (!(ABF.von >= 0 && ABF.bis >= ABF.von && ABF.bis < D.V.length)) { location.hash = '#kurz'; return; }
    e = { ...e, v: [ABF.von, ABF.bis], von: [D.V[ABF.von][0], D.V[ABF.von][1]], bis: [D.V[ABF.bis][0], D.V[ABF.bis][1]], ayat: ABF.bis - ABF.von + 1,
      seiten: [...new Set(Array.from({ length: ABF.bis - ABF.von + 1 }, (_, i) => ayaWoerter(ABF.von + i)).flat().map(x => x[5]))].sort((a, b) => a - b) };
  }
  const abfrageTitel = () => ABF.art === 'seite' ? tx('ueben.abfrage_seite', { n: ABF.n }) : ABF.art === 'juz' ? tx('ueben.abfrage_juz', { n: ABF.n }) : ABF.art === 'uebergang' ? tx('ueben.abfrage_uebergang') : ABF.art === 'mitte' ? tx('ueben.abfrage_mitte') : tx('ueben.abfrage_titel', { titel: alsHtml(esc(D.A[ABF.n]?.titel || '')) });
  app.innerHTML = `<div class="lade">${tx('ueben.seiten_werden_geladen')}</div>`;
  const E = Z.P.einst, t = Z.tagesplan(), art = ABF ? 'stelle' : quelle || t.art[id];
  // Neu lernen: die offene Lektion dieses Abschnitts (ph 0 Ḥifẓ, 1 Ḍabṭ)
  const L = quelle === 'lern' ? Z.lektionen().find(x => x.id === id) : null;
  if (quelle === 'lern' && !L) { location.replace('#lernen'); return; }
  const vorVi = e.v[0] - 1;
  // Beginnt der Abschnitt mitten in einer Sūra, steht die Āya davor über ihm und ist hell markiert (S10, Vereinbarung mit Ali): Beginnt er oben
  // auf einer Seite, liegt die vorige Seite darüber und erscheint beim Hochscrollen. Nicht am Sūrenanfang (Ali) und nicht bei Kurzübungen ohne Kontext.
  const vorZeigen = vorVi >= 0 && e.von[1] > 1 && (!ABF || ABF.ctx);
  const kWoerter = vorZeigen ? ayaWoerter(vorVi) : [];
  const davorSeiten = vorZeigen ? seitenDavor(kWoerter.map(x => x[5]), e.seiten) : [], zeigeS = [...davorSeiten, ...e.seiten];   // die Seite mit der Āya davor wird mitgezeigt
  let dop = doppelseitig(), gezeigt = dop ? doppelseiten(zeigeS) : zeigeS.map(x => [x]), alleSeiten = gezeigt.flat();
  document.body.classList.toggle('doppelt', dop);
  await Promise.all([schriftenLaden(alleSeiten), ...kWoerter.map(x => schrift(x[4]))]);
  if (!ansichtGilt(lauf)) return;   // während des Ladens verlassen: nichts zeichnen, nichts anmelden
  const k = Z.karte(id);
  const ayat = []; for (let v = e.v[0]; v <= e.v[1]; v++) ayat.push(v);
  const zu = new Set(ayat), alt = new Set(k.fa || []), status = new Map(), erg = [];
  if (ABF && ['seite', 'juz', 'titel'].includes(ABF.art)) for (const p of e.seiten) for (const z of D.L[p - 1]) if (z?.w) for (const w of z.w) zu.add(w[1]);   // ganze Seite verdeckt
  let pos = 0, offen = false, hilfe = false, ti = 0, teile = [], markieren = false, fArt = null, vorschau = false, hilfeFrei = false;
  let blockEnde = 0, blockAnz = 1, autoSchluessel = '', autoGesperrt = false;   // mehrere Āyāt auf einmal aufdecken (Einstellung) und automatische Aufnahme
  // liste: die Āyāt der laufenden Runde (Hauptrunde oder Sofortkorrektur); verlauf: bewertete Āyāt zum Zurücknehmen
  let liste = ayat, phase = 'haupt', korr = [], verlauf = [], fsVorher = null, abhoeren = false;
  let tippSperre = 0;   // nach „Abschnitt abschließen“ kurz kein Aufdecken: der zweite Tipp eines Doppeltipps träfe sonst den Knopf der Sofortkorrektur an derselben Stelle
  let ganz = E.ablauf === 'ganz' && art !== 'stelle' && !ABF && !L, zg = new Set();   // Ablauf „ganzer Abschnitt am Stück“ (Einstellungen)
  // Übungszeit für die Auswertung: zählt nur, solange die Seite sichtbar ist; fortgesetzte Übungen werden nicht gemessen
  let zeitAktiv = 0, zeitSeit = document.hidden ? null : Date.now(), zeitGanz = true;
  const zeitTick = () => { if (document.hidden) { if (zeitSeit) zeitAktiv += Date.now() - zeitSeit; zeitSeit = null; } else if (!zeitSeit) zeitSeit = Date.now(); };
  const zeitSekunden = () => { zeitTick(); return Math.min(3600, (zeitAktiv + (zeitSeit ? Date.now() - zeitSeit : 0)) / 1000); };
  // Behandler für den nächsten Adresswechsel: uebenAufraeumen nimmt die übrigen wieder weg, sonst blieben sie nach einer beendeten Übung hängen
  const beiWechsel = [], einmalBeiWechsel = f => { beiWechsel.push(f); addEventListener('hashchange', f, { once: true }); };
  document.addEventListener('visibilitychange', zeitTick);
  einmalBeiWechsel(() => document.removeEventListener('visibilitychange', zeitTick));
  // Aufnahme nur im Arbeitsspeicher: nach der Bewertung der Āya wird sie verworfen, nichts wird gespeichert
  const AUFNAHME = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
  // Jede Aufnahme hat ihren eigenen Rekorder und ihre eigenen Daten. Eine Aufnahme, deren Āya schon bewertet ist
  // oder die von einer neuen abgelöst wurde, wird verworfen (Nummer passt nicht mehr).
  let mikro = null, rec = null, aufnahme = null, spieler = null, aufnahmeNr = 0, startet = false, startZeit = 0, startNr = 0, verlassen = false;
  // Das Mikrofon holt jede Übung über die gemeinsame Verwaltung (AS.Mikro, js/amstueck.js): nie zwei Anfragen zugleich, eine Ruhezeit nach dem Freigeben,
  // ein zweiter Versuch bei NotReadableError und eine Frist, damit eine Anfrage ohne Antwort den Aufnahmeknopf nicht für immer sperrt
  const mikroBesitzer = AS.Mikro.besitzer();
  const wartetAus = () => app.querySelector('#mikro')?.classList.remove('wartet');
  async function aufnahmeStart(auto = false) {
    if (rec?.state === 'recording') return;
    if (startet && Date.now() - startZeit < 1500) return;   // gleich nach dem ersten Tippen: Doppeltipp. Hängt die Anfrage länger, beginnt ein neues Tippen von vorn
    aufnahmeVerwerfen();   // eine neue Aufnahme ersetzt die vorige und bricht eine hängende Anfrage ab
    startet = true; startZeit = Date.now(); const meinStart = ++startNr;
    app.querySelector('#mikro')?.classList.add('wartet');
    try { mikro = await AS.Mikro.holen(mikroBesitzer); }
    catch (e) {
      if (meinStart !== startNr) return;   // inzwischen abgelöst (neue Aufnahme, Āya bewertet, Übung verlassen): nichts mehr zu tun
      startet = false; mikro = null; wartetAus();
      if (verlassen || e?.name === 'Abgebrochen') return;
      const verweigert = e?.name === 'NotAllowedError' || e?.name === 'SecurityError';
      if (auto) { if (verweigert) { autoGesperrt = true; toast(tx('ueben.auto_aufnahme_aus')); } }   // eine vorübergehende Störung sperrt die Automatik nicht: bei der nächsten Āya versucht sie es wieder
      else toast(verweigert ? tx('ueben.ohne_zugriff_auf_das_mikrofon_geht_keine') : tx('ueben.die_aufnahme_liess_sich_nicht_starten'));
      return;
    }
    // inzwischen aufgedeckt, im Abhören oder die Übung verlassen (auch wenn die Erlaubnis erst jetzt kam): keine Aufnahme, Mikrofon sofort frei
    if (verlassen || offen || abhoeren || vorschau || pos >= ayat.length || !seitenEl.isConnected) { startet = false; wartetAus(); mikroFrei(); return; }
    const nr = ++aufnahmeNr, daten = [];
    let r;
    try { r = new MediaRecorder(mikro); } catch (e) { startet = false; wartetAus(); mikroFrei(); if (auto) { autoGesperrt = true; toast(tx('ueben.auto_aufnahme_aus')); } else toast(tx('ueben.die_aufnahme_liess_sich_nicht_starten')); return; }
    // Bricht der Rekorder von selbst ab (Mikrofon weg, Gerät sperrt), darf der Knopf nicht auf „läuft“ stehen bleiben
    r.onerror = () => { if (nr !== aufnahmeNr) return; if (rec === r) rec = null; mikroFrei(); zeichne(); };
    r.ondataavailable = ev => { if (ev.data?.size) daten.push(ev.data); };
    r.onstop = () => {
      if (nr !== aufnahmeNr) return;
      if (rec === r) rec = null;
      mikroFrei();
      if (daten.length) { aufnahmeWeg(); aufnahme = URL.createObjectURL(new Blob(daten, { type: r.mimeType || daten[0].type || 'audio/mp4' })); }
      else toast(tx('ueben.die_aufnahme_ist_leer_geblieben_bitte'));
      zeichne();
      if (doppelseitig() !== dop) seitenNeu();   // während der Aufnahme gedreht: die Seiten jetzt neu setzen
    };
    rec = r; startet = false; if (!auto) autoGesperrt = false;
    r.start(1000);   // Daten jede Sekunde abholen, damit beim Beenden nichts verloren geht
    zeichne();
  }
  const aufnahmeStopp = () => { if (rec?.state === 'recording') rec.stop(); };
  function autoAufnahme() {
    if (!E.autoAufnahme || !AUFNAHME || autoGesperrt || rec || startet) return;
    const schl = `${phase}:${pos}`;
    if (schl === autoSchluessel) return;
    autoSchluessel = schl; aufnahmeStart(true);
  }
  function aufnahmeWeg() { spieler?.pause(); spieler = null; if (aufnahme) URL.revokeObjectURL(aufnahme); aufnahme = null; }
  // laufende und fertige Aufnahme verwerfen (nach der Bewertung oder vor einer neuen Aufnahme)
  function aufnahmeVerwerfen() { aufnahmeNr++; startNr++; startet = false; if (rec?.state === 'recording') rec.stop(); rec = null; aufnahmeWeg(); mikroFrei(); wartetAus(); }
  // Immer nach dem tatsächlichen Stand, nicht nach dem beim Zeichnen des Knopfs: sonst bliebe ein Knopf tot, dessen Aufnahme von selbst endete
  const aufnahmeKnopf = () => { if (rec?.state === 'recording') aufnahmeStopp(); else aufnahmeStart(); };
  // Das Mikrofon ist nur während einer Aufnahme offen. Sonst zeigt das iPhone beim App-Wechsel eine laufende Aufnahme an.
  function mikroFrei() { mikro?.getTracks().forEach(t => t.stop()); mikro = null; AS.Mikro.abgeben(mikroBesitzer); }
  function mikroAus() { verlassen = true; aufnahmeVerwerfen(); AS.Mikro.beenden(mikroBesitzer); document.removeEventListener('visibilitychange', imHintergrund); }
  // App wechselt in den Hintergrund: laufende Aufnahme beenden (sie bleibt zum Anhören) und Mikrofon freigeben
  function imHintergrund() { if (!document.hidden) return; if (rec?.state === 'recording') aufnahmeStopp(); else mikroFrei(); }
  document.addEventListener('visibilitychange', imHintergrund);
  einmalBeiWechsel(mikroAus);
  wachHalten(true);   // Bildschirm bleibt beim Üben an, sonst bricht eine Aufnahme ab, wenn sich das Gerät sperrt
  einmalBeiWechsel(() => { if (!location.hash.startsWith('#ueben')) wachHalten(false); });
  // Ḥizb und Ǧuzʾ: oben eine schmale Seitenleiste, die mit der aktuellen Āya mitläuft, unten ein Fortschrittsbalken statt der Punkte
  const lang = istLang(e) && !ABF && art !== 'stelle';
  const ayaSeite = new Map(); if (lang) for (const p of e.seiten) for (const z of D.L[p - 1]) if (z?.w) for (const w of z.w) if (!ayaSeite.has(w[1])) ayaSeite.set(w[1], p);
  const lageKnopf = p => `<button class="seitenlage klein" data-lage="${p}" aria-label="${tx('ueben.seite_seite', { p, a: alsHtml(p % 2 ? tx('allg.rechte') : tx('allg.linke')) })}">${p % 2 ? tx('ueben.r') : tx('ueben.l')}</button>`;
  const zusatz = art === 'bonus' ? ` · ${tx('allg.bonus')}` : art === 'fehler' ? ` · ${tx('allg.wiederholung_nach_fehler')}` : art === 'festigen' ? ` · ${tx('allg.festigen')}` : '';
  // Kopf (2.13, iPhone-Test): Die Infozeile rollt mit weg, die Zeile mit Zurück-Pfeil und Seiten bleibt beim Üben oben stehen (sticky, wie eine iOS-Navigationsleiste)
  app.innerHTML = `<div class="ueb-zeile">${ABF ? `<b>${abfrageTitel()}</b>${['uebergang', 'mitte'].includes(ABF.art) ? ` · ${e.von[0]}:${e.von[1]}` : ''}` : art === 'stelle' ? `<b>${tx('ueben.fehlerstelle')}</b> · ${e.von[0]}:${e.von[1]}` : `${bereichText(e)}${e.nr ? ` · <span class="ab-nr" role="img" aria-label="${tx('allg.abschnitt')} ${e.nr}">${e.nr}</span>` : ''} · ${tx('ueben.ayat', { ayat: e.ayat })} · ${tx('allg.zeilen', { zeilen: e.zeilen })}`}${lang ? ` · ${tx('ueben.s_von_bis', { a: e.seiten[0], b: e.seiten[e.seiten.length - 1] })}` : ''}</div>
    <div class="ueb-kopf" id="ueb-kopf"><button class="zurueck" id="zurueck" aria-label="${tx('allg.zurueck')}">${zurueckPfeil}</button>
      <div class="info">${lang ? `<div class="s-leiste" id="s-leiste" role="group" aria-label="${tx('ueben.seiten_leiste')}">${e.seiten.map(p => `<span class="s-chip" data-p="${p}">${p}${lageKnopf(p)}</span>`).join('')}</div>` : `${tx('ueben.s')} ${e.seiten.map(p => `${p}${lageKnopf(p)}`).join('<i class="s-trenn"></i>')}`}</div></div>
    <div class="hinweisbox lageinfo verdeckt" id="lageinfo" style="margin:0 4px 10px"></div>
    <div class="seiten roller" id="seiten"></div><div class="nur-leser" id="ansage" aria-live="polite" lang="ar" dir="rtl"></div><div class="ab-platz"></div>
    <div class="steuerung"><div class="innen"><div class="fort-zeile${lang ? ' lang' : ''}"><div class="punkte${lang ? ' balken' : ''}" id="punkte"></div><span class="zaehler" id="zaehler"></span></div><div class="arten verdeckt" id="arten"></div><div class="reihe" id="knoepfe"></div>
    <div class="zeile2"><span class="unter" id="hinweis"></span></div></div></div>
    ${art === 'stelle' ? '' : `<div class="einblendung" id="einbl"><div><div class="ueber">${e.nr ? tx('ueben.von', { sureName: sureName(e.von[0]), nr: e.nr, von_n: e.von_n }) : abschnittName(e)}${zusatz}</div><h2>${esc(e.titel)}</h2>
      <div class="ar" lang="ar">${sureArabisch(e.von[0])}</div>${doppelseiteSkizze(e)}</div></div>`}`;
  const einbl = app.querySelector('#einbl');
  if (einbl) {
    const einblWeg = () => { if (!einbl.isConnected) return; einbl.classList.add('weg'); setTimeout(() => einbl.remove(), 350); };
    einbl.addEventListener('animationend', ev => { if (ev.target === einbl) einbl.remove(); });
    einbl.onclick = einblWeg;
  }
  const seitenEl = app.querySelector('#seiten');
  const sOpt = { von: e.v[0], bis: e.v[1], zu, alt, klar: vorZeigen ? new Set([vorVi]) : undefined, fst: Z.fehlerstellenSet(), wahl: true, get lage() { return !dop; } };
  seitenEl.classList.toggle('doppel', dop);
  seitenEl.innerHTML = dop ? gezeigt.map(g => paarHTML(g, sOpt)).join('') : zeigeS.map(p => seiteHTML(p, sOpt)).join('');
  zeilenEinpassen(seitenEl);
  // Start am Abschnitt: Steht die vorige Seite (oder Doppelseite) darüber, rollt die Ansicht bis zum Anfang des Abschnitts.
  // Die Kopfzeile der Übung rollt dabei mit weg; beim Hochscrollen kommen vorige Seite und Kopfzeile wieder.
  function anAbschnitt() {
    const i = startEinheit(gezeigt, e.seiten), el = seitenEl.children[i];
    if (!(i > 0) || !el) return;
    const oben = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - oben - 8), behavior: 'auto' });
  }
  // Handy drehen: Doppelseite im Querformat, einzelne Seiten im Hochformat. Die Seiten werden neu gesetzt, der Stand der Übung bleibt.
  async function seitenNeu() {
    const d = doppelseitig(); if (d === dop || !seitenEl.isConnected || rec?.state === 'recording') return;
    dop = d; gezeigt = dop ? doppelseiten(zeigeS) : zeigeS.map(x => [x]); alleSeiten = gezeigt.flat();
    const marken = [...seitenEl.querySelectorAll('.w.fmark')].map(s => [s.dataset.v, s.dataset.i, s.classList.contains('typ'), s.dataset.art]);
    await schriftenLaden(alleSeiten);
    if (!seitenEl.isConnected) return;
    document.body.classList.toggle('doppelt', dop); seitenEl.classList.toggle('doppel', dop);
    seitenEl.innerHTML = dop ? gezeigt.map(g => paarHTML(g, sOpt)).join('') : zeigeS.map(p => seiteHTML(p, sOpt)).join('');
    zeilenEinpassen(seitenEl);
    for (const [vi, x] of status) spans(vi).forEach(s => { s.classList.remove('alt'); s.classList.add(x); });
    for (const [wv, wi, typ, art2] of marken) { const w = seitenEl.querySelector(`.w[data-v="${wv}"][data-i="${wi}"]`); if (w) { w.classList.add('fmark'); if (typ) { w.classList.add('typ'); w.dataset.art = art2; } } }
    for (const vi of zg) spans(vi).forEach(s => s.classList.add('zmark'));
    ti = 0; hilfe = false; teile = [];   // ein halb aufgedeckter Teil beginnt von vorn
    zeichne();
    if (!pos && phase === 'haupt' && !offen && !vorschau) anAbschnitt();   // noch nichts aufgedeckt: nach dem Drehen wieder am Abschnitt
  }
  let drehWarte = null;
  const drehen = () => { if (!seitenEl.isConnected) { removeEventListener('resize', drehen); return; } clearTimeout(drehWarte); drehWarte = setTimeout(seitenNeu, 160); };
  addEventListener('resize', drehen);
  app.querySelector('#zurueck').onclick = () => history.length > 1 ? history.back() : (location.hash = '#heute');
  const lage = app.querySelector('#lageinfo');
  app.querySelector('.ueb-kopf .info').onclick = ev => {
    const b = ev.target.closest('[data-lage]'); if (!b) return;
    const zu = !lage.classList.contains('verdeckt') && lage.dataset.p === b.dataset.lage;
    lage.classList.toggle('verdeckt', zu);
    if (!zu) { lage.dataset.p = b.dataset.lage; lage.innerHTML = lageInfo(+b.dataset.lage); }
  };
  const spans = vi => [...seitenEl.querySelectorAll(`.w[data-v="${vi}"]`)];
  // Seitenleiste langer Abschnitte: die Seite der aktuellen Āya ist hervorgehoben und rollt sanft in die Mitte der Leiste (nur waagerecht, die Ansicht bleibt stehen)
  const sLeiste = app.querySelector('#s-leiste');
  kopfFest(app.querySelector('#ueb-kopf'), einmalBeiWechsel);
  function leisteFolgen(vi) {
    const p = ayaSeite.get(vi); if (!sLeiste?.isConnected || !p) return;
    const alt = sLeiste.querySelector('.s-chip.jetzt'), neu = sLeiste.querySelector(`.s-chip[data-p="${p}"]`);
    if (!neu) return;
    if (alt !== neu) { alt?.classList.remove('jetzt'); alt?.removeAttribute('aria-current'); neu.classList.add('jetzt'); neu.setAttribute('aria-current', 'page'); }
    const a = sLeiste.getBoundingClientRect(), b = neu.getBoundingClientRect(), d = (b.left + b.width / 2) - (a.left + a.width / 2);
    if (Math.abs(d) > 2) sLeiste.scrollBy({ left: d, behavior: alt && alt !== neu && !ruhig() ? 'smooth' : 'auto' });
  }
  const woerter = vi => spans(vi).filter(x => !x.classList.contains('ende'));   // die Wörter der Āya ohne ihr Verszeichen (das ist kein Wort)
  const K = app.querySelector('#knoepfe'), H = app.querySelector('#hinweis'), A = app.querySelector('#arten'), Zl = app.querySelector('#zaehler');
  // Āya in Teile bis zum jeweils nächsten Stoppzeichen zerlegen (Lā zählt nicht als Halt)
  function teileVon(vi) {
    const aus = [[]];
    for (const s of spans(vi)) { aus[aus.length - 1].push(s); if (s.querySelector('.wq:not(.la)')) aus.push([]); }
    while (aus.length > 1 && aus[aus.length - 1].length <= 1) { const rest = aus.pop(); aus[aus.length - 1].push(...rest); }
    return aus;
  }
  function sichtbar(el) {
    if (!el) return; seiteHolen(seitenEl, el); const r = el.getBoundingClientRect();
    if (r.top < kopfUnten() + 16 || r.bottom > innerHeight - 210) { el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: ruhig() ? 'auto' : 'smooth' }); return; }
    // vergrößerte Seite (125 oder 150 %): liegt das Wort seitlich außerhalb, schiebt sich die Seite dorthin
    if (seitenEl.scrollWidth > seitenEl.clientWidth + 1) {
      const sr = seitenEl.getBoundingClientRect(), dx = r.left < sr.left + 8 ? r.left - sr.left - 24 : r.right > sr.right - 8 ? r.right - sr.right + 24 : 0;
      if (dx) seitenEl.scrollBy({ left: dx, behavior: ruhig() ? 'auto' : 'smooth' });
    }
  }
  // Für Bildschirmleser: die aufgedeckte Āya wird als Text angesagt (die Seite selbst besteht aus Schriftzeichen ohne lesbaren Text)
  const ansage = app.querySelector('#ansage');
  const ansagen = vi => S.textLaden().then(T => { if (ansage.isConnected) ansage.textContent = `${D.V[vi][0]}:${D.V[vi][1]} ${T.u[vi].join(' ')}`; }).catch(() => {});
  // ---------- Erklärung beim ersten Üben: drei Etappen, jede beim ersten Mal, wenn sie gebraucht wird ----------
  // 1 vor dem ersten Aufdecken, 2 nach dem ersten Aufdecken (Bewerten), 3 nach dem ersten „Fehler“ (Stelle markieren)
  const imAbschnitt = () => [...([...seitenEl.querySelectorAll('.seite')].find(s => s.querySelector('.w.in')) || seitenEl).querySelectorAll('.w.in')];
  const jetzt = () => spans(liste[pos]);
  const TOUR = {
    'ueben-1': () => [
      { titel: tx('ueben.deine_erste_uebung'), text: tx('ueben.willkommen_so_laeuft_jede_uebung_ab_du') },
      { ziel: imAbschnitt, titel: tx('ueben.dein_abschnitt'), text: tx('ueben.die_ayat_deines_abschnitts_sind_verdeckt') },
      { ziel: () => [...seitenEl.querySelectorAll('.w.naechste')].slice(0, 12), titel: tx('ueben.diese_aya_ist_dran'), text: tx('ueben.die_aya_die_du_jetzt_rezitierst_ist') },
      { ziel: () => { const k = [...seitenEl.querySelectorAll('.w.klar')]; return k.length ? k : null; }, titel: tx('ueben.die_aya_davor'), text: tx('ueben.die_aya_vor_deinem_abschnitt_ist_hell') },
      { ziel: () => { const v = [...seitenEl.querySelectorAll('.w.vor, .w.nach')].slice(0, 30); return v.length ? v : null; }, titel: tx('ueben.der_rest_der_seite'), text: tx('ueben.text_vor_deinem_abschnitt_ist_blass_text') },
      { ziel: () => app.querySelector('.fort-zeile'), titel: tx('ueben.dein_fortschritt'), text: tx('ueben.jeder_punkt_ist_eine_aya_des_abschnitts') },
      { ziel: () => app.querySelector('#mikro'), titel: tx('ueben.dich_selbst_aufnehmen'), text: tx('ueben.freiwillig_tippe_auf_den_punkt_und') },
      { ziel: () => app.querySelector('#teil'), titel: tx('ueben.bis_zum_zeichen'), text: tx('ueben.deckt_die_aya_nur_bis_zum_naechsten') },
      { ziel: () => app.querySelector('#auf'), titel: tx('ueben.aufdecken'), text: tx('ueben.deckt_die_ganze_aya_auf_du_kannst_auch') },
      { ziel: () => app.querySelector('#hilfe'), titel: tx('ueben.erstes_wort'), text: tx('ueben.wenn_du_nicht_weisst_wie_die_aya_beginnt') },
      { ziel: () => app.querySelector('#ansehen'), titel: tx('ueben.erst_ansehen'), text: tx('ueben.du_kannst_den_abschnitt_auch_zuerst') },
      { ziel: () => app.querySelector('.ueb-kopf .info'), titel: tx('ueben.wo_du_bist'), text: tx('ueben.oben_stehen_bereich_zahl_der_ayat_und') },
      { titel: tx('ueben.jetzt_du'), text: tx('ueben.rezitiere_die_erste_aya_aus_dem'), los: tx('ueben.los_gehts') }
    ],
    'ueben-2': () => [
      { ziel: jetzt, titel: tx('ueben.vergleichen'), text: tx('ueben.jetzt_siehst_du_die_aya_vergleiche_wort') },
      { ziel: () => app.querySelector('#hoeren'), titel: tx('ueben.anhoeren'), text: tx('ueben.hier_hoerst_du_deine_aufnahme_danach') },
      { ziel: () => app.querySelector('#z'), titel: tx('ueben.gezoegert'), text: tx('ueben.gezoegert_hinweis') },
      { ziel: () => app.querySelector('#r'), titel: tx('ueben.richtig'), text: tx('ueben.die_aya_war_fehlerfrei_und_ohne_stocken') },
      { ziel: () => app.querySelector('#f'), titel: tx('allg.fehler'), text: tx('ueben.ein_wort_verwechselt_oder_ausgelassen'), los: tx('ueben.verstanden') }
    ],
    'ueben-3': () => [
      { ziel: jetzt, titel: tx('ueben.die_stelle_markieren'), text: tx('ueben.tippe_auf_das_wort_bei_dem_du_dich') },
      { ziel: () => app.querySelector('#arten'), titel: tx('ueben.was_ist_passiert'), text: tx('ueben.waehle_wenn_du_moechtest_die_art_des') },
      { ziel: () => app.querySelector('#weiter'), titel: tx('allg.weiter'), text: tx('ueben.speichert_die_markierten_woerter_und') },
      { titel: tx('ueben.deine_fehlerstellen'), text: tx('ueben.alle_markierten_woerter_sammelt_itqan') }
    ]
  };
  let tourAktiv = false;
  function tourPruefen() {
    if (tourAktiv || vorschau || abhoeren || ganz || phase !== 'haupt' || pos >= liste.length) return;
    const lage = () => markieren ? 'ueben-3' : offen ? 'ueben-2' : pos === 0 && ti === 0 ? 'ueben-1' : null;
    const name = lage(), start = pos;
    if (!name || tourGesehen(name)) return;
    tourAktiv = true;
    const los = () => {
      if (!seitenEl.isConnected) { tourAktiv = false; return; }
      if (lage() !== name || pos !== start) { tourAktiv = false; return; }   // schon weiter bewertet: nicht bei der nächsten, verdeckten Āya erklären und nicht als gesehen merken
      if (document.querySelector('#einbl')) return setTimeout(los, 250);   // erst wenn die Einblendung weg ist
      tourMerken(name);
      fuehrung(TOUR[name]()).then(() => { tourAktiv = false; });
    };
    setTimeout(los, name === 'ueben-1' ? 300 : 450);   // kurz warten, bis Knöpfe und Abspielknopf stehen
  }
  function zeichne() { zeichneInnen(); wahlSetzen(); seitenText(seitenEl, vorschau ? new Set() : zu); tourPruefen(); }
  // ---------- Fehlerwort mit Tastatur und Bildschirmleser ----------
  // Nach „Fehler“ sind die Wörter der Āya Knöpfe mit ihrem Wortlaut, beim Abhören alle Wörter des Abschnitts.
  // Ein Wort ist mit Tab erreichbar, die Pfeiltasten gehen von Wort zu Wort (links und unten = weiter im Text).
  const wahlWoerter = () => !seitenEl.isConnected ? [] : vorschau ? (uebersetzungSprache() ? ayat.map(vi => spans(vi)[0]).filter(Boolean) : []) : abhoeren ? [...seitenEl.querySelectorAll('.w.in:not(.ende)')] : markieren ? woerter(liste[pos]) : [];
  function wahlSetzen() {
    const ws = wahlWoerter(), drin = new Set(ws);
    let fokusWeg = false;
    for (const w of seitenEl.querySelectorAll('.w[role=button]')) if (!drin.has(w)) {
      if (w === document.activeElement) fokusWeg = true;
      for (const a of ['role', 'tabindex', 'aria-pressed', 'aria-expanded', 'aria-label', 'lang']) w.removeAttribute(a);
      w.setAttribute('aria-hidden', 'true'); delete w.dataset.wl;
    }
    for (const w of ws) {
      if (w.getAttribute('role') !== 'button') { w.setAttribute('role', 'button'); w.removeAttribute('aria-hidden'); w.tabIndex = -1; }
      if (w.dataset.wl && (w.dataset.wl === 'v') !== vorschau) { delete w.dataset.wl; w.removeAttribute('lang'); }   // Beschriftung der Āya (Erst ansehen) und des Wortes (Markieren) wechseln
      if (!w.dataset.wl && vorschau) { w.setAttribute('aria-label', tx('uebenleiste.aya_uebersetzung', { a: D.V[+w.dataset.v][1] })); w.dataset.wl = 'v'; }
      else if (!w.dataset.wl) {
        const vi = +w.dataset.v, t = wortText(vi, +w.dataset.i);
        if (t) { w.setAttribute('aria-label', t); w.lang = 'ar'; w.dataset.wl = '1'; }
        else w.setAttribute('aria-label', t === null ? tx('ueben.endzeichen_der_aya', { a: D.V[vi][1] }) : tx('ueben.wort_nr', { n: +w.dataset.i + 1 }));
        if (t === null) w.dataset.wl = '1';
      }
      if (vorschau) { w.removeAttribute('aria-pressed'); if (!w.hasAttribute('aria-expanded')) w.setAttribute('aria-expanded', 'false'); }
      else { w.removeAttribute('aria-expanded'); w.setAttribute('aria-pressed', w.classList.contains('fmark') ? 'true' : 'false'); }
    }
    vorschauSync();
    if (ws.length && !ws.some(w => w.tabIndex === 0)) ws[0].tabIndex = 0;
    if (fokusWeg) app.querySelector('#auf, #weiter, #r')?.focus();
  }
  function wortFokus(w) {
    if (!w) return;
    for (const x of seitenEl.querySelectorAll('.w[tabindex="0"]')) x.tabIndex = -1;
    w.tabIndex = 0; w.focus();
  }
  const wortEinstieg = () => wortFokus(seitenEl.querySelector('.w[role=button][tabindex="0"]') || wahlWoerter()[0]);
  seitenEl.addEventListener('keydown', ev => {
    const w = ev.target.closest?.('.w[role=button]'); if (!w || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const ws = wahlWoerter(), i = ws.indexOf(w); let z;
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') z = ws[Math.min(ws.length - 1, i + 1)];
    else if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') z = ws[Math.max(0, i - 1)];
    else if (ev.key === 'Home') z = ws[0];
    else if (ev.key === 'End') z = ws[ws.length - 1];
    else if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); w.click(); return; }
    else return;
    ev.preventDefault(); ev.stopPropagation(); wortFokus(z);
  });
  // Erst ansehen: Ein Tipp auf eine Āya zeigt ihre Übersetzung in der Karte über der Leiste (die Āya ist hervorgehoben), ein zweiter Tipp auf dieselbe Āya, das Kreuz, Esc oder ein Tipp daneben blendet sie aus
  let vorschauLaedt = false;
  function vorschauSync() {   // Ansage für den Bildschirmleser und aria-expanded der Āya-Knöpfe folgen dem Stand der Karte
    const an = !!document.querySelector('.uebs-blase');
    if (!an && ansage.dataset.t) { ansage.textContent = ''; delete ansage.dataset.t; ansage.lang = 'ar'; ansage.dir = 'rtl'; }
    for (const w of seitenEl.querySelectorAll('.w[role=button][aria-expanded]')) w.setAttribute('aria-expanded', an && w.classList.contains('uebs') ? 'true' : 'false');
  }
  async function vorschauTipp(vi, w) {
    if (document.querySelector('.uebs-blase') && document.querySelector('.w.uebs')?.dataset.v === String(vi)) { blaseSchliessen(); vorschauSync(); return; }
    if (vorschauLaedt) return;
    vorschauLaedt = true;
    try {
      if (!(await uebersetzungZeigen(vi))) return;
      const blase = document.querySelector('.uebs-blase'); if (!blase) return;
      if (!vorschau || !seitenEl.isConnected) { blaseSchliessen(); return; }   // inzwischen geprüft oder verlassen
      blase.setAttribute('aria-live', 'off'); blase.classList.add('uebs-vorschau');   // vorgelesen wird über die feste Ansage-Region: eine Region, die erst mit ihrem Inhalt erscheint, bleibt oft stumm
      const t = blase.querySelector('.uebs-text');
      ansage.lang = t.lang; ansage.dir = t.dir || 'ltr'; ansage.dataset.t = '1'; ansage.textContent = `${blase.querySelector('.uebs-kopf').textContent}. ${t.textContent}`;
      blase.querySelector('.uebs-zu').addEventListener('click', vorschauSync);
      vorschauSync();
      const r = w.getBoundingClientRect(), kt = blase.getBoundingClientRect().top;   // die angetippte Āya soll nicht unter der Karte liegen
      if (r.bottom > kt - 8) scrollBy({ top: r.bottom - kt + 16, behavior: ruhig() ? 'auto' : 'smooth' });
    } finally { vorschauLaedt = false; }
  }
  const vorschauNachklang = () => { if (!seitenEl.isConnected) { document.removeEventListener('click', vorschauNachklang); removeEventListener('keydown', vorschauNachklang); return; } vorschauSync(); };
  document.addEventListener('click', vorschauNachklang); addEventListener('keydown', vorschauNachklang);   // nach dem Schließen durch Tipp daneben oder Esc (die gemeinsamen Behandler laufen zuerst)
  seitenEl.addEventListener('focusin', ev => { if (!vorschau) return; const w = ev.target.closest?.('.w[role=button]'); if (w) spans(+w.dataset.v).forEach(x => x.classList.add('vfokus')); });
  seitenEl.addEventListener('focusout', () => seitenEl.querySelectorAll('.w.vfokus').forEach(x => x.classList.remove('vfokus')));
  seitenEl.addEventListener('click', ev => {   // aufgedeckte Āya antippen: Übersetzung (beim Üben nach dem Aufdecken, in „Erst ansehen“ jede Āya)
    const w = ev.target.closest('.w');
    if (vorschau) { if (w) vorschauTipp(+w.dataset.v, w); return; }
    if (!offen || markieren || abhoeren) return;
    if (w && !w.classList.contains('zu')) uebersetzungZeigen(+w.dataset.v);
  });
  // Wortlaute nachtragen, sobald der Text geladen ist
  textFuerLeser().then(() => { if (seitenEl.isConnected) wahlSetzen(); });
  // Wie viele Āyāt auf einmal verdeckt abgefragt werden (Einstellung); nur in der Hauptrunde und nicht bei Fehlerstellen, Kurzübungen und Lektionen
  const blockN = () => phase === 'haupt' && !ganz && art !== 'stelle' && !L ? Math.max(1, Math.min(5, +E.aufdeckZahl || 1)) : 1;
  function zeichneInnen() {
    app.querySelector('#punkte').innerHTML = lang ? balkenHTML(liste.length, pos, i => phase === 'haupt' ? erg[i] : korr[i]) : liste.map((a, i) => `<i class="${(phase === 'haupt' ? erg[i] : korr[i]) || (i === pos ? 'jetzt' : '')}"></i>`).join('');
    if (lang && pos < liste.length) leisteFolgen(liste[pos]);
    app.querySelector('.fort-zeile').classList.toggle('korrektur', phase === 'korrektur');
    seitenEl.querySelectorAll('.naechste').forEach(x => x.classList.remove('naechste'));
    seitenEl.querySelectorAll('.dran').forEach(x => x.classList.remove('dran'));
    seitenEl.querySelectorAll('.ziel').forEach(x => x.classList.remove('ziel'));
    A.classList.add('verdeckt');
    if (abhoeren) return abhoerenZeichnen();
    if (pos >= liste.length) return rundeFertig();
    const vi = liste[pos];
    Zl.textContent = phase === 'korrektur' ? tx('ueben.korrektur_von', { a: pos + 1, n: liste.length }) : tx('ueben.aya_von', { a: pos + 1, n: ayat.length });
    if (vorschau) {
      K.innerHTML = `<button class="knopf haupt" id="pruefen">${tx('ueben.jetzt_pruefen')}</button>`;
      const tippbar = !!uebersetzungSprache(); seitenEl.classList.toggle('tippbar', tippbar);
      H.textContent = tx('ueben.lies_den_abschnitt_in_ruhe_dann_pruefe') + (tippbar ? ' ' + tx('uebenleiste.tipp_hinweis') : '');
      app.querySelector('#pruefen').onclick = () => { blaseSchliessen(); vorschau = false; seitenEl.classList.remove('vorschau', 'tippbar'); zeichne(); sichtbar(spans(ayat[0])[0]); };
      return;
    }
    if (ganz && phase === 'haupt') return ganzSprechen();
    if (markieren) {
      A.classList.remove('verdeckt');
      A.innerHTML = Z.FEHLERARTEN.map(([w, l]) => `<button data-a="${w}">${l}</button>`).join('');
      K.innerHTML = `<button class="knopf haupt" id="weiter">${tx('allg.weiter')}</button>`;
      H.innerHTML = `${tx('ueben.tippe_auf_das_wort_bei_dem_du_dich_2')}<br><button class="textlink mini" id="doch-richtig">${tx('ueben.doch_kein_fehler')}</button>`;
      app.querySelector('#weiter').onclick = markierenFertig;
      app.querySelector('#doch-richtig').onclick = fehlerZurueck;
      return;
    }
    if (!offen) {
      if (ti === 0) teile = teileVon(vi);
      teile.slice(ti).flat().forEach(x => x.classList.add('naechste'));
      const nB = Math.min(blockN(), liste.length - pos);
      if (nB > 1 && !hilfe && ti === 0) for (let j = 1; j < nB; j++) spans(liste[pos + j]).forEach(x => x.classList.add('naechste'));
      const grenze = nB === 1 && ti < teile.length - 1 ? teile[ti][teile[ti].length - 1] : null;
      grenze?.querySelector('.wq:not(.la)')?.classList.add('ziel');
      const nimmt = rec?.state === 'recording';
      K.innerHTML = `${grenze ? `<button class="knopf leise" id="teil">${tx('ueben.bis_zum_zeichen')}</button>` : ''}<button class="knopf haupt" id="auf">${ti ? tx('ueben.rest_aufdecken') : nB > 1 && !hilfe ? tx('ueben.ayat_aufdecken', { a: D.V[vi][1], b: D.V[liste[pos + nB - 1]][1] }) : tx('ueben.aya_aufdecken', { a: D.V[vi][1] })}</button>${AUFNAHME ? `<button class="knopf leise rund ${nimmt ? 'nimmt' : ''}" id="mikro" aria-label="${nimmt ? tx('ueben.aufnahme_beenden') : tx('ueben.eigene_rezitation_aufnehmen')}">${ikon(nimmt ? 'stopp' : 'auf')}</button>` : ''}`;
      const mb = app.querySelector('#mikro'); if (mb) mb.onclick = aufnahmeKnopf;
      const links = [], start = phase === 'haupt' && pos === 0 && ti === 0 && !hilfe;
      const hilfeVersteckt = !L && k.st >= 3 && !hilfeFrei && !hilfe && !ti;   // ab „sicher“ erst nach „Hilfe?“ (Hilfen zurücknehmen, wenn das Können wächst)
      if (E.hilfe && !(L?.st >= 1) && hilfeVersteckt) links.push(`<button class="textlink mini leiser" id="hilfe-frage">${tx('ueben.hilfe_frage')}</button>`);
      else if (E.hilfe && !(L?.st >= 1)) links.push(`<button class="textlink mini" id="hilfe">${hilfe ? tx('ueben.noch_ein_wort') : ti ? tx('ueben.naechstes_wort') : tx('ueben.erstes_wort')}</button>`);
      if ((L ? L.st === 0 : E.vorueben && k.st <= 1) && start) links.push(`<button class="textlink mini" id="ansehen">${tx('ueben.erst_ansehen')}</button>`);
      if (phase === 'haupt' && verlauf.length && ti === 0 && !hilfe) links.push(`<button class="textlink mini" id="neu-bewerten">${tx('ueben.vorige_aya_neu_bewerten')}</button>`);
      if (E.abhoeren !== false && start && art !== 'stelle') links.push(`<button class="textlink mini leiser" id="abhoeren">${tx('ueben.jemand_hoert_ab')}</button>`);
      const satz = L?.st >= 1 && start ? tx('lernen.dabt_hinweis') : phase === 'korrektur' ? tx('ueben.sofortkorrektur_diese_aya_noch_einmal') : alt.has(vi) ? tx('ueben.hier_warst_du_zuletzt_unsicher') : ti ? tx('ueben.weiter_aus_dem_gedaechtnis') : tx('ueben.rezitiere_aus_dem_gedaechtnis');
      H.innerHTML = (nimmt ? tx('ueben.aufnahme_laeuft_beim_aufdecken_endet_sie') : satz) + (links.length ? '<br>' + links.join('') : '');
      app.querySelector('#auf').onclick = () => { if (Date.now() < tippSperre) return; aufdecken(); };
      const tb = app.querySelector('#teil'); if (tb) tb.onclick = teilAufdecken;
      // Hilfe Wort für Wort: jedes Tippen deckt das nächste verdeckte Wort auf, die Āya zählt dann als „mit Hilfe“
      const hf = app.querySelector('#hilfe-frage'); if (hf) hf.onclick = () => { hilfeFrei = true; zeichne(); };
      const hb = app.querySelector('#hilfe'); if (hb) hb.onclick = () => {
        hilfe = true; const s = woerter(vi).find(x => x.classList.contains('zu'));   // das Verszeichen zählt nicht als Wort: nach dem letzten Wort ist die Āya aufgedeckt
        if (s) { s.classList.remove('zu', 'naechste'); s.classList.add('erstes'); }
        if (!woerter(vi).some(x => x.classList.contains('zu'))) return aufdecken();
        zeichne();
      };
      const nb = app.querySelector('#neu-bewerten'); if (nb) nb.onclick = zuruecknehmen;
      const ah = app.querySelector('#abhoeren'); if (ah) ah.onclick = abhoerenStart;
      const ab = app.querySelector('#ansehen'); if (ab) ab.onclick = () => { vorschau = true; seitenEl.classList.add('vorschau'); zeichne(); };
      sichtbar(teile[ti]?.[0]);
      autoAufnahme();
    } else {
      K.innerHTML = `<button class="knopf schlecht" id="f">${tx('allg.fehler')}</button>${hilfe ? '' : `<button class="knopf leise" id="z">${tx('ueben.gezoegert')}</button>`}<button class="knopf gut" id="r">${tx('ueben.richtig')}</button>${aufnahme ? `<button class="knopf leise rund" id="hoeren" aria-label="${tx('ueben.aufnahme_anhoeren')}">${ikon('play')}</button>` : hoerenPlatz()}`;
      if (blockAnz > 1 && blockEnde > pos) spans(vi).forEach(x => x.classList.add('dran'));
      H.textContent = aufnahme ? tx('ueben.hoer_dir_deine_rezitation_an_und') : hilfe ? tx('ueben.mit_hilfe_zaehlt_als_halb_sicher') : blockAnz > 1 && blockEnde > pos ? tx('ueben.block_frage', { a: D.V[vi][1] }) : tx('ueben.warst_du_sicher_und_fehlerfrei');
      if (uebersetzungSprache() && !hilfe) { const ub = document.createElement('button'); ub.type = 'button'; ub.className = 'textlink mini'; ub.id = 'uebers'; ub.textContent = tx('uebers.link'); H.append(document.createElement('br'), ub); ub.onclick = () => uebersetzungZeigen(vi); }
      const hb2 = app.querySelector('#hoeren'); if (hb2) hb2.onclick = () => {
        if (spieler && !spieler.paused) { spieler.pause(); hoerenZeichen(hb2, false); return; }
        spieler ??= new Audio(aufnahme); spieler.currentTime = 0; spieler.play().catch(() => {}); hoerenZeichen(hb2, true);
        spieler.onended = () => { hoerenZeichen(hb2, false); };
      };
      app.querySelector('#r').onclick = () => bewerte(hilfe ? 'hilfe' : 'ok');
      app.querySelector('#f').onclick = () => bewerte('fehler');
      const zb = app.querySelector('#z'); if (zb) zb.onclick = () => bewerte('zoegern');
    }
  }
  // Solange der Rekorder nach dem Aufdecken noch ausläuft, steht ein unsichtbarer Platzhalter in der Größe des Play-Knopfs da: die Knöpfe daneben rutschen nicht
  const hoerenPlatz = () => rec ? '<button type="button" class="knopf leise rund" disabled tabindex="-1" aria-hidden="true" style="visibility:hidden"></button>' : '';
  // Wiedergabeknopf: Zeichen und Beschriftung wechseln zwischen Abspielen und Pause, die Größe bleibt gleich
  function hoerenZeichen(b, spielt) { b.innerHTML = ikon(spielt ? 'pause' : 'play'); b.setAttribute('aria-label', spielt ? tx('uebenleiste.pause') : tx('ueben.aufnahme_anhoeren')); b.dataset.spielt = spielt ? '1' : '0'; }
  function aufdecken() {
    aufnahmeStopp();
    const vi = liste[pos]; zu.delete(vi);
    spans(vi).forEach(x => x.classList.remove('zu', 'naechste', 'erstes'));
    blockEnde = pos + 1; blockAnz = 1;
    if (!hilfe && ti === 0) for (let j = 1; j < blockN() && pos + j < liste.length; j++) { const v2 = liste[pos + j]; zu.delete(v2); spans(v2).forEach(x => x.classList.remove('zu', 'naechste', 'erstes')); blockEnde = pos + j + 1; blockAnz = j + 1; }
    offen = true; zeichne(); ansagen(vi);
  }
  function teilAufdecken() {
    teile[ti].forEach(x => x.classList.remove('zu', 'naechste', 'erstes'));
    ti++;
    if (ti >= teile.length) return aufdecken();
    zeichne();
  }
  function bewerte(x) {
    const vi = liste[pos];
    const sp = spans(vi); sp.forEach(s => { s.classList.remove('alt', 'ok', 'hilfe', 'fehler', 'zoegern'); s.classList.add(x); });
    if (phase === 'korrektur') { korr[pos] = x; if (x !== 'fehler') punktePop('✓', sp[sp.length - 1]); return naechsteAya(); }
    erg[pos] = x; status.set(vi, x);
    if (x !== 'fehler' && art !== 'stelle') punktePop(x === 'ok' ? '+10' : '+5', sp[sp.length - 1]);
    if (x === 'fehler') { markieren = true; fArt = null; fsVorher = Z.fehlerstellenStand(); return zeichne(); }
    verlauf.push({ pos, fs: null }); zwischenSpeichern();
    naechsteAya();
  }
  // Fehltipp „Fehler“: zurück zu Richtig/Fehler, ohne etwas zu speichern
  function fehlerZurueck() {
    const vi = liste[pos]; markieren = false; erg.length = pos; status.delete(vi);
    markenWeg();
    spans(vi).forEach(s => { s.classList.remove('fehler'); if (alt.has(vi)) s.classList.add('alt'); });
    zeichne();
  }
  // Vorige Āya neu bewerten: Bewertung und markierte Fehlerstellen dieser Āya zurücknehmen
  function zuruecknehmen() {
    const v = verlauf.pop(); if (!v) return;
    aufnahmeVerwerfen();
    pos = v.pos; const vi = ayat[pos], war = erg[pos];
    erg.length = pos; status.delete(vi);
    if (v.fs) { Z.fehlerstellenSetzen(v.fs); const fst = Z.fehlerstellenSet(); spans(vi).forEach(s => s.classList.toggle('fs', fst.has(s.dataset.v + '.' + s.dataset.i))); }
    spans(vi).forEach(s => { s.classList.remove('ok', 'hilfe', 'fehler', 'zoegern'); if (alt.has(vi)) s.classList.add('alt'); });
    offen = true; hilfe = war === 'hilfe'; ti = 0; markieren = false; blockEnde = Math.max(blockEnde, pos + 1);
    zwischenSpeichern(); zeichne(); sichtbar(spans(vi)[0]);
  }
  const zwischenSpeichern = () => { if (art !== 'stelle') Z.zwischenstandSpeichern(id, quelle, erg.slice(0, erg.length)); };
  // Ende einer Runde: nach der Hauptrunde die Fehler-Āyāt sofort noch einmal (wenn eingeschaltet), dann Abschluss
  function rundeFertig() {
    if (phase === 'haupt' && art !== 'stelle' && E.sofort !== false) {
      const f = ayat.filter((vi, i) => erg[i] === 'fehler' || erg[i] === 'hilfe' || erg[i] === 'zoegern');   // auch Āyāt mit Hilfe sitzen noch nicht
      if (f.length) {
        phase = 'korrektur'; liste = f; pos = 0; offen = false; hilfe = false; ti = 0; korr = [];
        f.forEach(vi => { zu.add(vi); spans(vi).forEach(s => { s.classList.remove('fehler'); s.classList.add('zu'); }); });
        toast(f.length === 1 ? tx('ueben.sofortkorrektur_die_aya_mit_fehler_noch') : tx('ueben.sofortkorrektur_die_ayat_mit_fehler_noch', { n: f.length }), 2800);
        zeichne(); sichtbar(spans(f[0])[0]); return;
      }
    }
    abschluss();
  }
  // Abhören (Tasmīʿ): eine zweite Person sieht den Text offen und tippt Fehler aufs Wort; dezente Nebenfunktion
  // ---------- Ablauf „ganzer Abschnitt am Stück“: erst alles sprechen (und aufnehmen), dann aufdecken, anhören, Fehler und Zögerstellen markieren ----------
  const ganzAufnahmeTaste = () => {
    const nimmt = rec?.state === 'recording';
    return AUFNAHME ? `<button class="knopf leise rund ${nimmt ? 'nimmt' : ''}" id="mikro" aria-label="${nimmt ? tx('ueben.aufnahme_beenden') : tx('ueben.eigene_rezitation_aufnehmen')}">${ikon(nimmt ? 'stopp' : 'auf')}</button>` : '';
  };
  const ganzHoeren = hb => {
    if (spieler && !spieler.paused) { spieler.pause(); hoerenZeichen(hb, false); return; }
    spieler ??= new Audio(aufnahme); spieler.play().catch(() => {}); hoerenZeichen(hb, true);
    spieler.onended = () => { hoerenZeichen(hb, false); };
  };
  function ganzSprechen() {
    Zl.textContent = tx('ueben.ayat_2', { n: ayat.length });
    app.querySelector('#punkte').innerHTML = '';
    const nimmt = rec?.state === 'recording', ansehen = E.vorueben && k.st <= 1 && !hilfe;
    K.innerHTML = `<button class="knopf haupt" id="g-auf">${tx('ueben.ganz_aufdecken')}</button>${ganzAufnahmeTaste()}`;
    H.innerHTML = (nimmt ? tx('ueben.aufnahme_laeuft_beim_aufdecken_endet_sie') : tx('ueben.ganz_hinweis')) + (ansehen && !nimmt ? `<br><button class="textlink mini" id="ansehen">${tx('ueben.erst_ansehen')}</button>` : '');
    const mb = app.querySelector('#mikro'); if (mb) mb.onclick = aufnahmeKnopf;
    app.querySelector('#g-auf').onclick = ganzAufdecken;
    const ab = app.querySelector('#ansehen'); if (ab) ab.onclick = () => { vorschau = true; seitenEl.classList.add('vorschau'); zeichne(); };
    sichtbar(spans(ayat[0])[0]);
    autoAufnahme();
  }
  function ganzAufdecken() {
    aufnahmeStopp(); abhoeren = true; fArt = null; zg = new Set();
    ayat.forEach(vi => { zu.delete(vi); spans(vi).forEach(s => s.classList.remove('zu', 'naechste', 'erstes')); });
    zeichne(); sichtbar(spans(ayat[0])[0]);
  }
  const ganzSchluessel = `itqan.ganz.${id}`;
  const ganzMerken = () => {   // nur eingetragene Markierungen (mit Art) und gezögerte Āyāt; die Aufnahme bleibt im Arbeitsspeicher
    if (!(ganz && abhoeren)) return;
    const m = [...seitenEl.querySelectorAll('.w.fmark.typ')].map(s => [+s.dataset.v, +s.dataset.i, s.dataset.art]);
    try { if (m.length || zg.size) localStorage.setItem(ganzSchluessel, JSON.stringify({ d: Z.heute(), m, z: [...zg] })); else localStorage.removeItem(ganzSchluessel); } catch (e) { /* ohne Speicher geht es auch */ }
  };
  const ganzLoeschen = () => { try { localStorage.removeItem(ganzSchluessel); } catch (e) { /* egal */ } };
  function ganzAufraeumen() {
    markenWeg();
  }
  function ganzPruefenZeichnen() {
    Zl.textContent = tx('ueben.ayat_2', { n: ayat.length });
    app.querySelector('#punkte').innerHTML = '';
    A.classList.remove('verdeckt');
    A.innerHTML = Z.FEHLERARTEN.map(([w, l]) => `<button data-a="${w}">${l}</button>`).join('') + `<button data-a="zg">${tx('ueben.ganz_gezoegert')}</button>`;
    K.innerHTML = `<button class="knopf leise" id="g-neu">${tx('ueben.ganz_neu')}</button><button class="knopf haupt" id="g-fertig">${tx('ueben.ganz_abschliessen')}</button>${aufnahme ? `<button class="knopf leise rund" id="hoeren" aria-label="${tx('ueben.aufnahme_anhoeren')}">${ikon('play')}</button>` : hoerenPlatz()}`;
    H.innerHTML = aufnahme ? tx('ueben.ganz_pruef_ton') : tx('ueben.ganz_pruef');
    const hb = app.querySelector('#hoeren'); if (hb) hb.onclick = () => ganzHoeren(hb);
    app.querySelector('#g-neu').onclick = () => {
      aufnahmeVerwerfen(); abhoeren = false; zg = new Set(); ganzAufraeumen(); ganzLoeschen();
      ayat.forEach(vi => { zu.add(vi); spans(vi).forEach(s => s.classList.add('zu')); }); zeichne();
    };
    app.querySelector('#g-fertig').onclick = () => {
      if (artFehlt()) return;
      const marken = [...seitenEl.querySelectorAll('.w.fmark')];
      Z.ganzErgebnis(ayat, new Set(marken.map(s => +s.dataset.v)), zg).forEach((x, i) => { erg[i] = x; });
      merken(marken);
      ganzAufraeumen(); ganzLoeschen(); abhoeren = false; ganz = false; aufnahmeVerwerfen();
      tippSperre = Date.now() + 700;
      pos = ayat.length; rundeFertig();
    };
  }
  function abhoerenStart() {
    aufnahmeVerwerfen(); abhoeren = true; fArt = null;
    ayat.forEach(vi => { zu.delete(vi); spans(vi).forEach(s => s.classList.remove('zu', 'naechste', 'erstes')); });
    zeichne();
  }
  function abhoerenZeichnen() {
    if (ganz) return ganzPruefenZeichnen();
    Zl.textContent = tx('ueben.ayat_2', { n: ayat.length });
    app.querySelector('#punkte').innerHTML = '';
    A.classList.remove('verdeckt');
    A.innerHTML = Z.FEHLERARTEN.map(([w, l]) => `<button data-a="${w}">${l}</button>`).join('');
    K.innerHTML = `<button class="knopf leise" id="abh-ab">${tx('ueben.abbrechen')}</button><button class="knopf haupt" id="abh-fertig">${tx('ueben.fertig')}</button>`;
    H.innerHTML = tx('ueben.abhoeren_der_text_ist_offen_wer_zuhoert');
    app.querySelector('#abh-ab').onclick = () => {
      abhoeren = false; markenWeg();
      ayat.forEach(vi => { zu.add(vi); spans(vi).forEach(s => s.classList.add('zu')); }); zeichne();
    };
    app.querySelector('#abh-fertig').onclick = () => {
      if (artFehlt()) return;
      const marken = [...seitenEl.querySelectorAll('.w.fmark')];
      Z.abhoerErgebnis(ayat, new Set(marken.map(s => +s.dataset.v))).forEach((x, i) => { erg[i] = x; });
      merken(marken);
      pos = ayat.length; abschluss();
    };
  }
  function naechsteAya() {
    const weiter = phase === 'haupt' && pos + 1 < blockEnde && pos + 1 < liste.length;   // noch aufgedeckte Āyāt des Blocks zu bewerten
    if (!weiter) { aufnahmeVerwerfen(); blockEnde = 0; blockAnz = 1; }
    blaseSchliessen();
    pos++; offen = weiter; hilfe = false; hilfeFrei = false; ti = 0; markieren = false; zeichne(); if (pos < liste.length && phase === 'korrektur') sichtbar(spans(liste[pos])[0]); }
  function markierenFertig() {
    if (artFehlt()) return;
    const marken = [...seitenEl.querySelectorAll('.w.fmark')];
    merken(marken);
    marken.forEach(s => { s.classList.remove('fmark', 'typ'); delete s.dataset.art; s.classList.add('fs'); });
    if (marken.length) toast(marken.length === 1 ? tx('ueben.stelle_gemerkt') : tx('ueben.stellen_gemerkt', { n: marken.length }), 1600);
    verlauf.push({ pos, fs: fsVorher }); zwischenSpeichern();
    naechsteAya();
  }
  // Fehler markieren: erst die Stelle (Wort antippen), dann die Fehlerart. Die Art gilt für die eben markierten Wörter; ohne Art geht es nicht weiter.
  const ausstehend = () => [...seitenEl.querySelectorAll('.w.fmark:not(.typ)')];
  const markenWeg = () => { zg = new Set(); seitenEl.querySelectorAll('.w.fmark, .w.zmark').forEach(s => { s.classList.remove('fmark', 'typ', 'zmark'); delete s.dataset.art; }); };
  const artFehlt = () => { if (!ausstehend().length) return false; toast(tx('ueben.art_wahl_fehlt'), 2600); return true; };
  const merken = marken => {
    const gruppen = new Map();
    for (const s of marken) { const a = s.dataset.art || null; gruppen.set(a, [...(gruppen.get(a) || []), `${s.dataset.v}.${s.dataset.i}`]); }
    for (const [a, keys] of gruppen) Z.fehlerstellenMerken(keys, a);
  };
  function artSetzen(a) {
    const ws = ausstehend(); if (!ws.length) return 0;
    if (a === 'zg') {   // Gezögert (Vers): der ganze Vers, das einzelne Wort wird wieder abgewählt; schon eingetragene Fehlerarten im Vers bleiben
      for (const vi of new Set(ws.map(w => +w.dataset.v))) { if (zg.has(vi)) zg.delete(vi); else zg.add(vi); spans(vi).forEach(s => s.classList.toggle('zmark', zg.has(vi))); }
      ws.forEach(w => { w.classList.remove('fmark'); delete w.dataset.art; w.setAttribute('aria-pressed', 'false'); });
    } else ws.forEach(w => { w.dataset.art = a; w.classList.add('typ'); });
    return ws.length;
  }
  A.onclick = ev => {
    const a = ev.target.dataset.a; if (!a) return;
    const n = artSetzen(a); fArt = null; ganzMerken();
    H.innerHTML = !n ? tx('ueben.art_zuerst_wort') : a === 'zg' ? tx('ueben.ganz_gezoegert_text') : `<b>${Z.FEHLERARTEN.find(x => x[0] === a)[1]}:</b> ${Z.FEHLERARTEN_TEXT[a]}`;
  };
  const markeUmschalten = w => { if (w.classList.contains('typ')) { w.classList.remove('fmark', 'typ'); delete w.dataset.art; } else w.classList.toggle('fmark'); };
  seitenEl.onclick = ev => {
    const w = ev.target.closest('.w'); if (!w) return;
    const gedrueckt = () => { if (w.getAttribute('role') === 'button') w.setAttribute('aria-pressed', w.classList.contains('fmark') ? 'true' : 'false'); };
    if (abhoeren) {
      if (!w.classList.contains('in') || w.classList.contains('ende')) return;   // das Verszeichen ist keine Fehlerstelle
      markeUmschalten(w); gedrueckt(); ganzMerken(); return;
    }
    if (ganz && w.classList.contains('zu') && !vorschau) return ganzAufdecken();
    if (markieren) { if (+w.dataset.v === liste[pos] && !w.classList.contains('ende')) { markeUmschalten(w); gedrueckt(); } return; }
    if (w.classList.contains('zu') && +w.dataset.v === liste[pos] && !offen && !vorschau) aufdecken();
  };
  const tasten = ev => {
    if (!document.body.contains(seitenEl)) { removeEventListener('keydown', tasten); return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return;   // Strg+R, Cmd+F und gehaltene Tasten bewerten nichts
    // Solange die Einblendung steht, schließt die Taste nur sie (sonst deckte sie dahinter schon die erste Āya auf)
    const eb = app.querySelector('#einbl:not(.weg)');
    if (eb) { if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Escape') { ev.preventDefault(); eb.click(); } return; }
    const bst = buchstabe(ev);
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest?.('button,a,select,input,summary')) return;
    if (ev.target.closest?.('input,select,textarea') || document.querySelector('.dialog')) return;
    const pfeil = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(ev.key);
    if (abhoeren) { if (pfeil) { ev.preventDefault(); wortEinstieg(); } return; }
    if (ganz && phase === 'haupt') { if (!vorschau && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); app.querySelector('#g-auf')?.click(); } else if (vorschau && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); app.querySelector('#pruefen')?.click(); } return; }
    if (pos >= liste.length) return;
    if (vorschau) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); app.querySelector('#pruefen')?.click(); } return; }
    if (markieren) {
      if (ev.key === 'Enter' || bst === 'w') { ev.preventDefault(); markierenFertig(); }
      else if (pfeil || bst === 'f') { ev.preventDefault(); wortEinstieg(); }
      return;
    }
    if (!offen && (ev.key === ' ' || ev.key === 'Enter')) { ev.preventDefault(); aufdecken(); }
    else if (!offen && (bst === 's' || ev.key === 'ArrowDown')) { ev.preventDefault(); app.querySelector('#teil')?.click(); }
    else if (offen && (bst === 'r' || ev.key === 'ArrowRight')) bewerte(hilfe ? 'hilfe' : 'ok');
    else if (offen && (bst === 'f' || ev.key === 'ArrowLeft')) bewerte('fehler');
    else if (offen && !hilfe && bst === 'z') bewerte('zoegern');
  };
  addEventListener('keydown', tasten);
  uebenAufraeumen = () => { mikroAus(); beiWechsel.forEach(f => removeEventListener('hashchange', f)); document.removeEventListener('visibilitychange', zeitTick); removeEventListener('keydown', tasten); removeEventListener('resize', drehen); };
  function abfrageAbschluss() {
    mikroAus(); removeEventListener('keydown', tasten); wachHalten(false);
    document.querySelector('.steuerung')?.remove();
    const wieder = AF.naechste(ABF.art), gut = erg.every(x => x === 'ok');
    const kb = Z.kurzBuchen(ABF.art, erg.includes('fehler') ? 0 : gut ? 1 : 0.5);
    app.innerHTML = `<div class="feier">${qandil()}<h2>${gut ? tx('ueben.richtig') : tx('ueben.noch_nicht_sicher')}</h2>
      <p>${tx('kurz.fertig')}</p>
      ${kb.punkte ? `<p class="kurz-punkte"><b data-hoch="${kb.punkte}" data-vor="+">+${kb.punkte}</b> ${tx('allg.itqan_punkte')}</p>` : ''}${kb.gedeckelt ? `<p class="unter">${tx('kurz.limit', { n: Z.KURZ_TAGESLIMIT })}</p>` : ''}
      <div style="display:grid;gap:10px;margin-top:16px">${wieder ? `<a class="knopf haupt" href="${wieder}" style="text-decoration:none">${tx('kurz.nochmal')}</a>` : ''}<a class="knopf leise" href="#kurz" style="text-decoration:none">${tx('kurz.titel')}</a></div></div>`;
    window.scrollTo(0, 0); hochzaehlen(app);
  }
  function stelleAbschluss() {
    mikroAus(); removeEventListener('keydown', tasten); wachHalten(false);
    const r = Z.fehlerstelleGeuebt(ayat[0], erg[0]), ok = erg[0] === 'ok';
    document.querySelector('.steuerung')?.remove();
    const text = ok ? (r.erledigt && !r.rest ? tx('ueben.in_folge_richtig_die_stelle_ist_aus', { STELLE_ZIEL: Z.STELLE_ZIEL }) : tx('ueben.noch_in_folge_richtig_dann_ist_die', { a: Math.max(1, Z.STELLE_ZIEL - r.gut) }))
      : tx('ueben.die_zaehlung_beginnt_von_vorn_uebe_die');
    app.innerHTML = `<div class="feier">${qandil()}<h2>${ok ? (r.erledigt && !r.rest ? tx('ueben.die_stelle_sitzt') : tx('ueben.richtig')) : tx('ueben.noch_nicht_sicher')}</h2>
      <p>${D.V[ayat[0]][0]}:${D.V[ayat[0]][1]}<br><span class="unter">${text}</span></p>
      <div style="display:grid;gap:10px;margin-top:16px">${r.rest ? `<button class="knopf haupt" id="nochmal">${tx('ueben.noch_einmal_ueben')}</button>` : ''}<a class="knopf ${r.rest ? 'leise' : 'haupt'}" href="#fehlerstellen" style="text-decoration:none">${tx('ueben.zu_den_fehlerstellen')}</a></div></div>`;
    const n = app.querySelector('#nochmal'); if (n) n.onclick = () => ueben(idText, 'stelle', fokusText);
    window.scrollTo(0, 0);
  }
  function abschluss() {
    if (art === 'stelle') return ABF ? abfrageAbschluss() : stelleAbschluss();
    mikroAus();
    removeEventListener('keydown', tasten);
    let res;
    // Passt das Ergebnis nicht zum Abschnitt, lehnt die Logik ab: nichts ist gewertet, der Zwischenstand bleibt zum Weitermachen
    try { res = Z.abschnittAbschliessen(id, erg, ['frei', 'bonus', 'lern'].includes(art) ? art : undefined, zeitGanz ? zeitSekunden() : 0); }
    catch (x) { fehlerMerken(x, 'abschluss'); toast(tx('ueben.abschluss_fehler'), 5000); location.replace('#heute'); return; }
    Z.zwischenstandLoeschen(id, quelle); ganzLoeschen();
    wachHalten(false);   // die Abschlussseite hält den Bildschirm nicht mehr wach
    // Bänder für Rang und Ornament stehen schon auf dieser Seite; für „Wird vollbracht“ bleibt nur, was dort neu ist
    letzteEreignisse = res.ereignisse.filter(x => x.typ !== 'ornament' && x.typ !== 'rang');
    const t2 = Z.tagesplan();
    const wirdJetzt = res.ereignisse.some(x => x.typ === 'wird');
    const naechster = t2.plan.find(x => !t2.fertig.includes(x));
    const orn = res.ereignisse.filter(x => x.typ === 'ornament').map(ornBand).join('')
      + res.ereignisse.filter(x => x.typ === 'rang').map(x => rangBand(x.r)).join('');
    document.querySelector('.steuerung')?.remove();
    const zielNach = res.lern ? '#lernen' : '#heute';
    app.innerHTML = `<div class="feier">${qandil()}
      <h2>${res.f || res.stufe < res.vorher ? tx('ueben.abschnitt_beendet') : res.h ? tx('ueben.gut_gemacht') : tx('ueben.fehlerfrei_ma_saa_llah')}</h2>
      <p>${esc(e.titel)}<br><span class="unter">${abschnittName(e)} · ${tx('ueben.stufe', { a: Z.STUFEN[res.stufe], b: res.stufe > res.vorher ? ' ↑' : res.stufe < res.vorher ? ' ↓' : '' })}</span></p>
      <div class="ernte"><div><b>${res.r}/${ayat.length}</b><span>${tx('ueben.ayat_gekonnt', { n: ayat.length })}</span></div>${res.wiederholung ? '' : `<div><b data-hoch="${res.punkte}" data-vor="+">+${zahl(res.punkte)}</b><span>${tx('allg.itqan_punkte')}</span></div>`}
        ${E.hasanat === false ? '' : `<div style="grid-column:1/-1"><b data-hoch="${res.hasanat}" data-vor="+">+${zahl(res.hasanat)}</b><span>${tx('allg.hasanat')}</span></div>`}</div>
      ${E.hasanat === false ? '' : `<p class="niyya">${tx('ueben.jeder_buchstabe_zehnfach_bei')}</p>`}
      ${res.wiederholung ? `<div class="hinweisbox">${tx('ueben.zweiter_durchgang')}</div>` : `<div class="aufschl">${res.teile.map(([a, b]) => `<div><span>${a}</span><span>+${zahl(b)}</span></div>`).join('')}</div>`}
      ${(res.f || res.h) && !res.lern ? `<div class="hinweisbox">${korr.length ? `${tx('ueben.sofortkorrektur_von_ayat_sitzen_jetzt', { n: korr.filter(x => x !== 'fehler').length, n2: korr.length })} ` : ''}${tx('ueben.morgen_wieder_dran', { n: res.f + res.h })}</div>` : ''}
      ${res.lern ? `<div class="band">${lernMeldung(res.lern)}</div>` : ''}${orn}
      <div style="display:grid;gap:10px;margin-top:16px" id="abschl-knoepfe">
      ${res.lern ? `<button class="knopf haupt" id="uebersicht">${tx('lernen.zu_den_lektionen')}</button>` : wirdJetzt ? `<button class="knopf haupt" id="weiter">${tx('allg.weiter')}</button>` : naechster != null && art !== 'frei' ? `<button class="knopf haupt" id="naechster">${tx('ueben.naechster_abschnitt')}</button><button class="knopf leise" id="uebersicht">${tx('ueben.zur_uebersicht')}</button>` : `<button class="knopf haupt" id="uebersicht">${tx('ueben.zur_uebersicht')}</button>`}
      </div></div>`;
    // Die Adresse der abgeschlossenen Übung verschwindet aus dem Verlauf: Zurück und Neuladen starten sie nicht noch einmal
    history.replaceState(null, '', zielNach);
    const w = app.querySelector('#weiter'); if (w) w.onclick = () => location.replace('#fertig');
    const n = app.querySelector('#naechster'); if (n) n.onclick = () => location.replace(`#ueben/${naechster}`);
    const u = app.querySelector('#uebersicht'); if (u) u.onclick = () => { if (location.hash === zielNach) zeige(); else location.replace(zielNach); };
    window.scrollTo(0, 0); hochzaehlen(app);
    rangFeier(res.ereignisse);
    // Zwillings-Übung (Mutašābihāt): nach einem sicheren Abschnitt, wenn es eine ähnliche Stelle gibt
    if (!res.lern && res.stufe >= 2) AF.zwillingZu(e.v[0], e.v[1]).then(z => { const kn = app.querySelector('#abschl-knoepfe'); if (z && kn) kn.insertAdjacentHTML('beforeend', `<a class="knopf leise" href="#vergleich/${z.key}/ueben" style="text-decoration:none">${tx('ueben.zwillinge_knopf', { a: NL.stelleKurz(z.a), b: NL.stelleKurz(z.b) })}</a>`); });
  }
  // angefangene Übung von heute fortsetzen?
  const zw = art !== 'stelle' ? Z.zwischenstandLaden(id, quelle) : null;
  if (zw?.erg?.length && zw.erg.length <= ayat.length && zw.erg.every(x => ['ok', 'hilfe', 'fehler', 'zoegern'].includes(x))) {
    const weiter = await dialog({ titel: tx('ueben.weitermachen'), html: `<p>${tx('ueben.du_hast_diesen_abschnitt_heute_schon', { n: zw.erg.length, n2: ayat.length })}</p>`, ja: tx('ueben.fortsetzen'), nein: tx('ueben.neu_beginnen') });
    if (weiter === null || !ansichtGilt(lauf)) return;   // Ansicht gewechselt: der Zwischenstand bleibt, die verlassene Übung tut nichts mehr
    if (weiter) {
      zw.erg.forEach((x, i) => { const vi = ayat[i]; erg[i] = x; status.set(vi, x); zu.delete(vi); spans(vi).forEach(s => { s.classList.remove('zu', 'alt'); s.classList.add(x); }); });
      pos = zw.erg.length; zeitGanz = false; ganz = false;
      einbl?.remove();
    } else Z.zwischenstandLoeschen(id, quelle);
  }
  if (ganz) {   // Markierungen von vorhin wiederherstellen (heute, ohne Aufnahme)
    let g = null; try { g = JSON.parse(localStorage.getItem(ganzSchluessel) || 'null'); } catch (e) { g = null; }
    if (g && g.d === Z.heute()) {
      ganzAufdecken();
      for (const [v, i, a] of g.m || []) { const w = seitenEl.querySelector(`.w[data-v="${v}"][data-i="${i}"]`); if (w) { w.classList.add('fmark', 'typ'); w.dataset.art = a; } }
      for (const vi of g.z || []) { zg.add(vi); spans(vi).forEach(s => s.classList.add('zmark')); }
      toast(tx('ueben.ganz_wiederhergestellt'), 3200);
    } else ganzLoeschen();
  }
  zeichne();
  if (pos) sichtbar(spans(ayat[Math.min(pos, ayat.length - 1)])[0]); else anAbschnitt();
  // nächste Seiten schon laden
  const t3 = Z.tagesplan(); t3.plan.filter(x => !t3.fertig.includes(x) && x !== id).slice(0, 2).forEach(x => D.A[x] && schriftenLaden(D.A[x].seiten));
}

// ---------- Wird vollbracht ----------
function fertig() {
  const t = Z.tagesplan(), P = Z.P;
  // Nur unmittelbar nach dem Abschluss des Wird; ein direkter Aufruf, Zurück oder Neuladen führt zu Heute
  if (!t.voll || !letzteEreignisse.some(x => x.typ === 'wird')) { letzteEreignisse = []; location.replace('#heute'); return; }
  navSetzen(null);
  const bonusId = Z.bonusVorschlag();
  const ev = letzteEreignisse; letzteEreignisse = [];
  const quote = t.r + t.f + t.h ? `${t.r}/${t.r + t.f + t.h}` : '·';
  const extra = ev.filter(x => x.typ === 'rang').map(x => rangBand(x.r)).join('') + ev.filter(x => x.typ === 'kbonus').map(x => `<div class="band">${tx('fertig.kettenbonus', { p: x.p, n: x.n })}</div>`).join('') + ev.filter(x => x.typ === 'kette' || x.typ === 'khatma' || x.typ === 'ornament').map(x =>
    x.typ === 'kette' ? `<div class="band">${tx('fertig.tage_in_folge', { n: x.n, a: alsHtml(x.n === 66 ? tx('fertig.im_mittel_wird_eine_gewohnheit_nach_etwa') : x.n === 40 ? tx('fertig.vierzig_tage_bestaendigkeit') : tx('fertig.bestaendigkeit_ist_das_liebste_bei_allah')) })}</div>`
    : x.typ === 'khatma' ? `<div class="band">${tx('fertig.hatma_vollendet_allahumma_rhamni_bi_l', { n: x.n })}</div>`
    : ornBand(x)).join('');
  app.innerHTML = `<div class="feier">${qandil()}
    <div class="ar" lang="ar">اللَّهُمَّ بَارِكْ</div><h2>${tx('fertig.allahumma_barik')}</h2>
    <p>${tx('fertig.dein_wird_fuer_heute_ist_vollbracht_die', { n: P.kette.n })}</p>
    <div class="ernte"><div><b>${quote}</b><span>${tx('fertig.ayat_gekonnt', { n: t.r + t.f + t.h })}</span></div><div><b data-hoch="${t.punkte}" data-vor="+">+${zahl(t.punkte)}</b><span>${tx('fertig.itqan_punkte_heute')}</span></div>
      ${P.einst.hasanat === false ? '' : `<div><b data-hoch="${t.hasanat}" data-vor="+">+${zahl(t.hasanat)}</b><span>${tx('fertig.hasanat_heute')}</span></div>`}<div><b>${P.kette.n}</b><span>${tx('fertig.tage_kette', { n: P.kette.n })}</span></div></div>
    ${P.einst.hasanat === false ? '' : `<p class="niyya">${tx('fertig.hasanat_nach_dem_hadit_jeder_buchstabe')}</p>`}
    ${extra}
    ${bonusId != null ? `<div class="angebot"><b>${tx('fertig.noch_kraft_fuer_mehr')}</b><p>${tx('fertig.ein_bonusabschnitt_bringt_dir_heute_50', { abschnittName: abschnittName(D.A[bonusId]), titel: alsHtml(esc(D.A[bonusId].titel)) })}</p><button id="bonus">${tx('fertig.bonusabschnitt_beginnen')}</button></div>` : ''}
    <button class="textlink" id="genug" style="margin-top:12px">${tx('fertig.fuer_heute_genug')}</button></div>`;
  const b = app.querySelector('#bonus'); if (b) b.onclick = () => location.hash = `#ueben/${bonusId}/bonus`;
  app.querySelector('#genug').onclick = () => location.replace('#heute');
  hochzaehlen(app);
  // fehlerfrei: volle Funken, mit Hilfe etwas weniger, mit Fehlern nur ein schwacher Schimmer
  funkeln(t.f ? 1 : t.h ? 2 : 3);
  app.querySelector('.feier').classList.add(t.f ? 'mit-fehlern' : 'strahlt');
}

// ---------- Lichtkarte ----------
function lichtkarte() {
  navSetzen('karte');
  Lk.zeichne(app, { stellenWahl, stellenWahlBinden, hochzaehlen, ruhig });
  menueZeichen('karte');
}

// ---------- Muṣḥaf ----------
// Lage im doppelseitigen Madanī-Muṣḥaf: ungerade Seiten rechts, gerade links
function lageInfo(p) {
  const r = p % 2 === 1, rechts = r ? p : p - 1, links = r ? p + 1 : p;
  const buch = `<svg class="buch" viewBox="0 0 120 70" aria-hidden="true">
    <path d="M60 10 C45 4 22 4 6 8 V64 C22 60 45 60 60 66 Z" class="${r ? 'leer' : 'hier'}"/>
    <path d="M60 10 C75 4 98 4 114 8 V64 C98 60 75 60 60 66 Z" class="${r ? 'hier' : 'leer'}"/>
    <path d="M60 10 V66" class="falz"/>
    <text x="33" y="42">${links <= 604 ? links : ''}</text><text x="87" y="42">${rechts >= 1 ? rechts : ''}</text></svg>`;
  return `${buch}<div>${tx('lageinfo.im_gedruckten_mushaf_liegt_seite', { a: alsHtml(r ? tx('lageinfo.rechte_seite') : tx('lageinfo.linke_seite')), p, b: alsHtml(r ? tx('lageinfo.rechts') : tx('lageinfo.links')), c: alsHtml(links <= 604 && rechts >= 1 ? tx('lageinfo.aufgeschlagen_zusammen_mit_seite_daneben', { a: r ? links : rechts, b: alsHtml(r ? tx('lageinfo.links') : tx('lageinfo.rechts')) }) : '') })}</div>`;
}
// Auswahl Sūra → Abschnitt, springt zur Stelle im Muṣḥaf
// nur: Auswahl einschränken (Abschnitts-Nummer → ja/nein), etwa auf alles, was noch nicht in der Wiederholung ist
function stellenWahl(sJetzt = 0, mitVers = false, nur = null, ganz = false) {
  const sure = nur ? new Set(D.A.filter(e => nur(e.id)).flatMap(e => Array.from({ length: e.bis[0] - e.von[0] + 1 }, (_, i) => e.von[0] + i))) : null;
  return `<div class="stellenwahl${mitVers ? ' mit-vers' : ''}"><select id="wahl-sure" aria-label="${tx('stellenwahl.sura')}"><option value="">${tx('stellenwahl.sura_waehlen')}</option>${Array.from({ length: 114 }, (_, i) => i + 1).filter(n => !sure || sure.has(n)).map(n => `<option value="${n}"${n === sJetzt ? ' selected' : ''}>${n}. ${esc(sureName(n))}</option>`).join('')}</select>
    <select id="wahl-abschnitt" aria-label="${tx('allg.abschnitt')}"${sJetzt ? '' : ' disabled'}>${abschnittOptionen(sJetzt, nur, ganz)}</select>${mitVers ? `<select id="wahl-vers" aria-label="${tx('stellenwahl.aya_waehlen')}"${sJetzt ? '' : ' disabled'}>${versOptionen(sJetzt)}</select>` : ''}</div>`;
}
// Āya-Nummern einer Sūra (Wert = Āya-Index im Datensatz), als Alternative zum Abschnitt
function versOptionen(s) {
  const kopf = `<option value="">${tx('stellenwahl.aya')}</option>`;
  if (!s) return kopf;
  const von = D.V.findIndex(v => v[0] === s); let n = 0; while (D.V[von + n]?.[0] === s) n++;
  return kopf + Array.from({ length: n }, (_, i) => `<option value="${von + i}">${i + 1}</option>`).join('');
}
function abschnittOptionen(s, nur = null, ganz = false) {
  if (!s) return `<option value="">${tx('abschnittoptionen.abschnitt')}</option>`;
  const liste = D.A.filter(e => e.von[0] <= s && e.bis[0] >= s && (!nur || nur(e.id)));
  const alle = ganz && liste.length > 1 ? `<option value="s${s}">${tx('lernen.ganze_sure_titel', { name: alsHtml(esc(sureName(s))) })} (${tx('lernen.ganze_sure_n', { n: liste.length })})</option>` : '';
  return `<option value="">${tx('abschnittoptionen.abschnitt_waehlen')}</option>${alle}${liste
    .map(e => `<option value="${e.id}">${e.nr ? e.nr + '. ' : ''}${esc(e.titel)} (${bereichText(e)})</option>`).join('')}`;
}
function stellenWahlBinden(nur = null, ganz = false) {
  const ss = app.querySelector('#wahl-sure'), sa = app.querySelector('#wahl-abschnitt'), sv = app.querySelector('#wahl-vers');
  ss.onchange = () => { sa.innerHTML = abschnittOptionen(+ss.value, nur, ganz); sa.disabled = !ss.value; if (sv) { sv.innerHTML = versOptionen(+ss.value); sv.disabled = !ss.value; } if (ss.value) sa.focus(); };
  if (sv) sv.onchange = () => { if (sv.value !== '') location.hash = `#mushaf/${seiteVon(+sv.value)}/v${sv.value}`; };
  sa.onchange = () => { const e = D.A[+sa.value]; if (e) location.hash = `#mushaf/${e.seiten[0]}/${e.id}`; };
}
// Seitenauswahl, nach Aǧzāʾ gruppiert
function seitenOptionen(p) {
  let h = '';
  for (let j = 1; j <= 30; j++) {
    const von = juzStart(j), bis = j < 30 ? juzStart(j + 1) - 1 : 604;
    h += `<optgroup label="${tx('allg.guz_nr', { j })}">`;
    for (let x = von; x <= bis; x++) h += `<option value="${x}"${x === p ? ' selected' : ''}>${x}</option>`;
    h += '</optgroup>';
  }
  return h;
}
const vollbildIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
let blaetterNahtlos = false;   // gesetzt vor dem Umbau beim Drehen: die Ansicht wird ohne Ladehinweis neu aufgebaut
let mStapel = null;            // die Blätter der Muṣḥaf-Ansicht (js/blaettern.js)
async function mushaf(pText, aText) {
  const lauf = zeigeNr;
  navSetzen('mushaf');
  mStapel?.zerstoeren(); mStapel = null;
  let p = Math.min(604, Math.max(1, +pText || gemerkteSeite())); const dop = doppelseitig();
  seiteMerken(p);
  let seiten = einheitVon(p, dop);
  const nahtlos = blaetterNahtlos; blaetterNahtlos = false;
  // Beim Drehen bleibt die alte Ansicht stehen, bis die neue fertig ist: kein Ladehinweis, keine halb umgestellte Ansicht
  if (!nahtlos) { document.body.classList.toggle('doppelt', dop); app.innerHTML = `<div class="lade">${tx('mushaf.seite_wird_geladen')}</div>`; }
  await schriftenLaden(seiten);
  if (!ansichtGilt(lauf)) return;
  document.body.classList.toggle('doppelt', dop);
  let abschnitte = [];
  const nrVon = vi => abschnitte.findIndex(e => vi >= e.v[0] && vi <= e.v[1]);
  // Ganze Seiten und Rubʿ/Ḥizb/Ǧuzʾ: keine Tönung und keine Grenzlinien, die Seite oder der Teil ist die Einheit
  const ganz = ohneTon(D.modus);
  const optFuer = ss => { const ab = D.A.filter(e => e.seiten.some(x => ss.includes(x))); return ganz ? { fst: Z.fehlerstellenSet(), lage: !dop } : { lage: !dop, ton: vi => { const i = ab.findIndex(e => vi >= e.v[0] && vi <= e.v[1]); return i < 0 ? null : ab[i].id % 4; }, fst: Z.fehlerstellenSet(), grenzen: true }; };
  const knopfText = x => dop ? `${tx('allg.seiten')} ${paarVon(x).join(` ${tx('mushaf.und')} `)}` : `${tx('mushaf.seite_3')} ${x}`;
  const sureVon = ss => D.V[D.L[ss[0] - 1].find(z => z.w)?.w[0][1] ?? 0][0];
  const unterzeile = (ss, pp) => `${ss.length > 1 ? `${tx('allg.seiten')} ${ss.join(` ${tx('mushaf.und')} `)}` : tx('mushaf.seite', { p: pp })} · ${sureName(sureVon(ss))} · ${tx('mushaf.guz', { juzVonSeite: juzVonSeite(pp) })}`;
  const lageLabel = pp => tx('mushaf.seite_2', { a: alsHtml(pp % 2 ? tx('allg.rechte') : tx('allg.linke')) });
  const lageZeichen = pp => pp % 2 ? tx('mushaf.r') : tx('mushaf.l');
  const abschnittHTML = ss => {
    abschnitte = D.A.filter(e => e.seiten.some(x => ss.includes(x)));
    const t = Z.tagesplan();
    return `<div class="titel-klein">${tx('mushaf.abschnitte_auf', { a: alsHtml(ss.length > 1 ? tx('mushaf.diesen_seiten') : tx('mushaf.dieser_seite')) })}</div>
    ${abschnitte.map((e, i) => {
      const dran = t.plan.includes(e.id) && !t.fertig.includes(e.id);
      return `<div class="karte${ganz ? '' : ` tonk${e.id % 4}`}" data-a="${i}">${ganz ? '' : '<i class="farbe"></i>'}<div class="t"><b>${esc(e.titel)}</b><span>${e.nr ? `${sureName(e.von[0])} <b class="nr-fett">${e.nr}</b>` : abschnittName(e)} · ${bereichText(e)} · ${Z.STUFEN[Z.karte(e.id).st]}${dran ? ` <span class="marke-art bonus">${tx('mushaf.heute_dran')}</span>` : ''}</span></div><a class="knopf leise klein" style="width:auto;text-decoration:none" href="#ueben/${e.id}/frei">${tx('allg.ueben')}</a></div>`;
    }).join('')}`;
  };
  let sJetzt = sureVon(seiten);
  app.innerHTML = `<div class="kopfzeile"><div class="marke">${tx('allg.mushaf')}<small>${unterzeile(seiten, p)}</small></div>
      <div class="reihe-k"><a class="seitenlage such-knopf" href="#suche" aria-label="${tx('mushaf.im_quran_suchen')}">${lupe}</a><button class="seitenlage" id="lage" aria-label="${lageLabel(p)}">${lageZeichen(p)}</button></div></div>
    <div class="hinweisbox lageinfo verdeckt" id="lageinfo">${lageInfo(p)}</div>
    <div class="reihe blaettern mushaf-leiste"><button class="knopf leise klein" id="vor">‹ ${knopfText(Math.min(604, seiten[seiten.length - 1] + 1))}</button><button type="button" class="knopf leise klein" id="sprung-auf" aria-expanded="false" aria-controls="sprung-panel">${tx('mushaf.springen')} ▾</button><button class="knopf leise klein" id="zur">${knopfText(Math.max(1, seiten[0] - 1))} ›</button></div>
    <div class="sprung-panel verdeckt" id="sprung-panel"><label class="auswahl"><span>${tx('mushaf.seite_3')}</span><select id="nr" class="seitenwahl">${seitenOptionen(p)}</select></label>${stellenWahl(sJetzt, true)}</div>
    <div class="blatt-feld"><div id="seite" class="blatt blatt-jetzt${dop ? ' doppel' : ''}"><div class="roller">${dop ? paarHTML(seiten, optFuer(seiten)) : seiteHTML(p, optFuer(seiten))}</div><button class="vollbild-knopf" id="vollbild" aria-label="${tx('mushaf.seite_im_vollbild_zeigen')}">${vollbildIcon}</button></div></div>
    <div id="abschnitte">${abschnittHTML(seiten)}</div>`;
  menueZeichen('mushaf');   // Buch-Zeichen des Reiters vor der Überschrift, die Überschrift selbst bleibt klein
  const feld = app.querySelector('.blatt-feld'), blatt0 = app.querySelector('#seite');
  const vbKnopf = blatt0.querySelector('#vollbild');   // wandert mit der aufgeschlagenen Seite (auch beim Sprung, wenn das alte Blatt schon fort ist)
  zeilenEinpassen(blatt0); grenzenZeichnen(blatt0);
  seitenText(blatt0); seiteHolen(blatt0.querySelector('.roller'), blatt0.querySelector(`.seite[data-p="${p}"]`));
  // Blättern: ein Pfad für Knöpfe, Tasten und Wischen. Die Nachbarblätter stehen fertig im DOM (js/blaettern.js), die Bewegung läuft nur mit transform.
  let breiteW = app.clientWidth;   // Weg der Bewegung: nur bei Größenänderung neu gelesen, nie beim Blättern
  const gr = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (!feld.isConnected) { gr.disconnect(); return; } breiteW = app.clientWidth; }) : null; gr?.observe(app);
  // Nach der Landung: Überschrift, Knöpfe und Auswahl zeigen die neue Seite; Abschnittsliste und Auswahl der Sūra folgen gleich danach
  const kopfSetzen = () => {
    const q = (sel, f) => { const e = app.querySelector(sel); if (e) f(e); };
    q('.kopfzeile .marke small', e => { e.innerHTML = unterzeile(seiten, p); });
    q('#lage', e => { e.setAttribute('aria-label', lageLabel(p)); e.innerHTML = lageZeichen(p); });
    q('#lageinfo', e => { e.innerHTML = lageInfo(p); });
    q('#vor', e => { e.innerHTML = `‹ ${knopfText(Math.min(604, seiten[seiten.length - 1] + 1))}`; });
    q('#zur', e => { e.innerHTML = `${knopfText(Math.max(1, seiten[0] - 1))} ›`; });
    q('#nr', e => { e.value = String(p); });
  };
  const untenSetzen = () => {
    if (!feld.isConnected || mStapel !== stapel) return;
    app.querySelector('#abschnitte').innerHTML = abschnittHTML(seiten);
    const sNeu = sureVon(seiten);
    if (sNeu !== sJetzt) { sJetzt = sNeu; const alt = app.querySelector('.stellenwahl'); if (alt) { alt.outerHTML = stellenWahl(sNeu, true); stellenWahlBinden(); } }
  };
  const stapel = mStapel = new Stapel({
    feld, id: 'seite', seite: p, doppel: dop, aktuell: blatt0,
    breite: () => breiteW, ruhig: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    bauen: async ss => {
      await schriftenLaden(ss);
      const el = document.createElement('div'); el.className = 'blatt' + (dop ? ' doppel' : '');
      el.innerHTML = `<div class="roller">${dop ? paarHTML(ss, optFuer(ss)) : seiteHTML(ss[0], optFuer(ss))}</div>`;
      return el;
    },
    einsetzen: el => { zeilenEinpassen(el); grenzenZeichnen(el); seitenText(el); },
    beiStart: () => { blaseSchliessen(); },
    beiBefoerdert: (ss, el, r) => {
      seiten = ss; p = r < 0 ? ss[ss.length - 1] : ss[0];
      seiteMerken(p);
      // Solange das Vollbild offen ist oder sein Schritt aus dem Verlauf genommen wird, gehört der aktuelle Eintrag dem Vollbild:
      // Eine Adresse dort löste beim Zurückgehen einen Wechsel und damit einen kompletten Neuaufbau aus. Das Vollbild setzt sie danach selbst.
      if (!vbOffen && !eigenerRueckschritt()) try { history.replaceState(history.state, '', '#mushaf/' + p); } catch (e) { /* ohne Verlauf geht es auch */ }
      if (vbKnopf && vbKnopf.parentNode !== el) el.appendChild(vbKnopf);
      kopfSetzen(); seiteHolen(el.querySelector('.roller'), el.querySelector(`.seite[data-p="${p}"]`));
      if (typeof requestIdleCallback === 'function') requestIdleCallback(untenSetzen, { timeout: 400 }); else setTimeout(untenSetzen, 120);   // Abschnittsliste im Leerlauf, nicht im Bild der Landung
    },
  });
  app.querySelector('#vor').onclick = () => stapel.blaettern(1);
  app.querySelector('#zur').onclick = () => stapel.blaettern(-1);
  app.querySelector('#nr').onchange = ev => location.replace('#mushaf/' + ev.target.value);
  app.querySelector('#lage').onclick = () => app.querySelector('#lageinfo').classList.toggle('verdeckt');
  app.querySelector('#sprung-auf').onclick = ev => { const zu = app.querySelector('#sprung-panel').classList.toggle('verdeckt'); ev.currentTarget.setAttribute('aria-expanded', String(!zu)); };
  app.querySelector('#vollbild').onclick = ev => { ev.stopPropagation(); vollbild(p); };
  // Blättern durch Wischen: nach rechts = nächste Seite (wie im Muṣḥaf), nach links = vorige. Die Seite und ihr Nachbar folgen dem Finger.
  // Die Richtung wird gleich zu Beginn der Bewegung festgelegt, zugunsten des Blätterns: Nur eine deutlich senkrechte Bewegung
  // (steiler als etwa 58 Grad) scrollt die Seite; sonst blättert die Bewegung, und die Seite scrollt dabei nicht mit.
  let sx = null, sy = null, richt = null, tx0 = 0, tz0 = 0, tempoX = 0;   // richt: null offen, 'h' waagerecht, 'v' senkrecht; tempoX: Fingertempo in px/ms
  const vergroessert = () => { const r = stapel.jetzt.querySelector('.roller'); return r.scrollWidth > r.clientWidth + 1; };   // vergrößerte Seite: Wischen schiebt die Seite, geblättert wird mit den Knöpfen darüber
  feld.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; richt = null; tx0 = sx; tz0 = e.timeStamp; tempoX = 0; }, { passive: true });
  feld.addEventListener('touchmove', e => {
    if (sx == null || vergroessert()) return;
    const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
    if (richt == null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) richt = Math.abs(dy) > 1.6 * Math.abs(dx) ? 'v' : 'h';
    if (richt === 'h') { if (e.cancelable) e.preventDefault(); stapel.ziehen(dx); }
    const x = e.touches[0].clientX, dt = e.timeStamp - tz0; if (dt > 0) tempoX = 0.7 * tempoX + 0.3 * (x - tx0) / dt; tx0 = x; tz0 = e.timeStamp;
  }, { passive: false });
  feld.addEventListener('touchend', e => {
    if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; const r = richt; sx = null; richt = null;
    if (vergroessert()) return;
    if (r === 'h') stapel.loslassen(Math.abs(dx) > 55 || (Math.abs(tempoX) > 0.5 && Math.abs(dx) > 20 && tempoX * dx > 0), dx > 0 ? 1 : -1, Math.abs(tempoX));   // auch ein kurzer, schneller Wisch blättert
  });
  feld.addEventListener('touchcancel', () => { sx = null; richt = null; stapel.loslassen(false); });
  // Tastatur am PC: Pfeil links = weiter (wie im Buch), Pfeil rechts = zurück
  const tasten = ev => {
    if (!feld.isConnected) { removeEventListener('keydown', tasten); return; }
    if (document.body.classList.contains('im-vollbild') || ev.target.closest?.('select,input,textarea') || document.querySelector('.dialog') || ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return;
    if (ev.key === 'ArrowLeft') stapel.blaettern(1); else if (ev.key === 'ArrowRight') stapel.blaettern(-1);
  };
  addEventListener('keydown', tasten);
  stellenWahlBinden();
  const blitz = k => { k.scrollIntoView({ block: 'center', behavior: 'smooth' }); k.classList.remove('blitz'); void k.offsetWidth; k.classList.add('blitz'); };
  // Tippen auf die Seite zeigt den passenden Abschnitt unten
  feld.onclick = async ev => {
    const w = ev.target.closest('.w'); if (!w) return;
    if (await uebersetzungZeigen(+w.dataset.v)) return;   // Übersetzung an: Blase statt Sprung
    const k = app.querySelector(`.karte[data-a="${nrVon(+w.dataset.v)}"]`); if (k) blitz(k);
  };
  // aus der Auswahl angesprungen: Abschnitt auf der Seite kurz aufleuchten lassen
  // „v<Āya-Index>“: eine einzelne Āya aus der Āya-Auswahl; sonst Abschnitts-Nummer
  const ziel = aText == null ? null : /^v\d+$/.test(aText) ? { v: [+aText.slice(1), +aText.slice(1)] } : D.A[+aText];
  if (ziel) {
    const ws = [...blatt0.querySelectorAll('.w')].filter(w => +w.dataset.v >= ziel.v[0] && +w.dataset.v <= ziel.v[1]);
    ws.forEach(w => w.classList.add('angesprungen')); setTimeout(() => ws.forEach(w => w.classList.remove('angesprungen')), 2600);
    ws[0]?.scrollIntoView({ block: 'center' });
  }
}

// ---------- Vollbild: nur die Seite, Blättern nach rechts und links ----------
// Muṣḥaf-Vollbild: eigene Überlagerung (auf iPhone und iPad ohne System-Vollbild). Öffnen und Schließen sind ein Übergang derselben Seite
// zwischen ihrem Platz in der Ansicht und dem ganzen Schirm. Bewegt werden nur transform und opacity einzelner Ebenen (Web Animations,
// läuft auf dem Compositor), nie eine geerbte Variable auf der ganzen Überlagerung: die müsste in jedem Bild alle Wörter neu bewerten.
let vbOffen = false;   // offen bis zum Abbau; schützt vor einem zweiten Vollbild (Doppeltipp, schnelles Wiederöffnen) und vor fremden Adressen
async function vollbild(start) {
  if (vbOffen || eigenerRueckschritt()) return;   // das vorige schließt noch (sein Verlaufsschritt läuft): erst danach wieder öffnen
  vbOffen = true;
  let p = start;
  const v = document.createElement('div'); v.className = 'vollbild kommt'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', tx('allg.mushaf'));
  v.innerHTML = `<div class="vb-grund"></div><button class="vb-zu" aria-label="${tx('vollbild.vollbild_schliessen')}">✕</button><div class="vb-buehne"></div>
    <button class="vb-pfeil links" aria-label="${tx('vollbild.naechste_seite')}">‹</button><button class="vb-pfeil rechts" aria-label="${tx('vollbild.vorige_seite')}">›</button>
    <div class="vb-regler" role="slider" tabindex="0" aria-label="${tx('vollbild.regler')}" aria-valuemin="1" aria-valuemax="604" aria-valuenow="${start}"><i class="vb-spur"></i><i class="vb-griff"></i></div><div class="vb-vorschau" hidden></div>`;
  document.body.appendChild(v); document.body.classList.add('im-vollbild');
  // Auf iPhone und iPad kein echtes Vollbild des Systems: WebKit zeigt dort ein eigenes ✕, und wer im Vollbild dreht und es verlässt,
  // behält verstellte Maße (gezoomte Seite, weißer Balken unten, verschobene Tastatur). Die Überlagerung füllt den Schirm auch so.
  // Deshalb auch keine Meldung „… ist im Vollbildmodus“ von iOS (S07). In der Store-App blendet die Hülle stattdessen die Statusleiste aus.
  if (!istApple()) try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}); } catch (e) {}   // nicht abwarten
  statusleiste(false);
  const buehne = v.querySelector('.vb-buehne'), grund = v.querySelector('.vb-grund'), regler = v.querySelector('.vb-regler');
  const bedien = [...v.querySelectorAll('.vb-zu,.vb-regler,.vb-vorschau')];   // blenden beim Übergang aus und ein
  const quer = () => innerWidth > innerHeight || doppelseitig();   // quer am Handy, PC und Tablet immer
  // Abschnitte farbig wie in der Muṣḥaf-Ansicht
  const farben = x => { if (ohneTon(D.modus)) return { lage: !quer() }; const ab = D.A.filter(e => e.seiten.includes(x)); return { grenzen: true, lage: !quer(), ton: vi => { const e = ab.find(e => vi >= e.v[0] && vi <= e.v[1]); return e ? e.id % 4 : null; } }; };
  // Blättern: ein Pfad für Pfeile, Tasten, Wischen und Regler (js/blaettern.js). Die Nachbarblätter stehen fertig im DOM, die Bewegung läuft nur mit transform.
  let doppel = quer(), stapel = null, masseMerk = '', breiteW = innerWidth;
  const aktuell = () => stapel?.jetzt;
  // Abstand von der Unterkante der Bühne bis zur Oberkante des Reglergriffs
  const reglerPlatz = () => buehne.offsetTop + buehne.offsetHeight - (regler.offsetTop + 11);
  // Die aufgeschlagene Seite bleibt mittig und rückt nur so weit hinauf, dass sie 8 px über dem Griff endet (Innenabstand: beim Zoomen bleibt
  // die ganze Bühne nutzbar). Gemessen wird die fertig eingepasste Seite, die Probeseite ist ohne geladene Schriften niedriger.
  const platzFuerRegler = el => {
    const h = el.querySelector('.seite')?.offsetHeight, bh = buehne.clientHeight; if (!h || !bh) return;
    buehne.style.paddingBottom = Math.max(0, Math.min(bh - h, 2 * (reglerPlatz() + 8) - bh + h)) + 'px';
  };
  // Größe der Seiten: eine Messung je Fenstergröße (an einer Probeseite), nie beim Blättern. Querformat: Doppelseite wie im Buch.
  const groesse = () => {
    const bw = buehne.clientWidth || innerWidth, bh = buehne.clientHeight || innerHeight;
    // unten bleibt Platz für den Regler; die Einzelseite ist so breit wie der Schirm und muss deshalb auch unter dem ✕ bleiben
    const kreuz = v.querySelector('.vb-zu'), oben = doppel ? 4 : kreuz.offsetTop + kreuz.offsetHeight - buehne.offsetTop + 2;
    const breite = doppel ? Math.floor((bw - 28) / 2) : Math.min(bw, 900), hoehe = Math.min(bh - 60, bh - reglerPlatz() - 8 - oben);
    buehne.style.setProperty('--vb-sb', breite + 'px');
    const probe = document.createElement('div'); probe.className = 'blatt blatt-nb vb-seiten' + (doppel ? ' doppel' : ''); probe.innerHTML = seiteHTML(3, {});
    buehne.appendChild(probe); const h = probe.querySelector('.seite').offsetHeight; probe.remove();
    if (h > hoehe) buehne.style.setProperty('--vb-sb', Math.floor(breite * hoehe / h) + 'px');
    breiteW = bw; masseMerk = `${bw}x${bh}x${doppel}`;
  };
  const blattBauen = async ss => {
    await schriftenLaden(ss);
    const el = document.createElement('div'); el.className = 'blatt vb-seiten' + (doppel ? ' doppel' : '');
    el.innerHTML = ss.map(x => seiteHTML(x, farben(x))).join('');
    return el;
  };
  const einsetzen = el => { zeilenEinpassen(el); grenzenZeichnen(el); seitenText(el); if (!el.classList.contains('blatt-nb')) platzFuerRegler(el); };
  // Die aufgeschlagene Seite: Merken, Regler, Blase und Zoom
  const seiteGilt = ss => { p = ss[0]; seiteMerken(p); if (!zieht) reglerSetzen(p); blaseSchliessen(); pfeileZeigen(); };
  const zeigeStart = async () => {
    doppel = quer(); groesse();
    const ss = einheitVon(p, doppel), el = await blattBauen(ss);
    if (!v.isConnected) return;
    buehne.replaceChildren(el); einsetzen(el);
    stapel = new Stapel({ feld: buehne, seite: p, doppel, aktuell: el, bauen: blattBauen, einsetzen, breite: () => breiteW,
      ruhig: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
      beiStart: (cur, ziel) => { Z0.s = 1; Z0.x = 0; Z0.y = 0; cur.style.transform = ''; v.classList.remove('gezoomt'); seiteGilt(ziel); },   // der Zoom endet mit dem Blättern
      beiBefoerdert: (ss, el2, r) => { if (!r) { Z0.s = 1; Z0.x = 0; Z0.y = 0; v.classList.remove('gezoomt'); seiteGilt(ss); } } });
    seiteGilt(ss);
    eintreten(el);
  };
  // Sprung (Regler): ohne Bewegung zur Seite
  const zeige = neu => { if (neu >= 1 && neu <= 604) stapel?.springen(neu); };
  // Drehen oder Größenänderung: nur bei geänderter Größe oder Betriebsart die Seiten neu setzen (Einzelseite hoch, Doppelseite quer)
  const neuAnordnen = () => {
    if (!stapel || !v.isConnected) return;
    const m = `${buehne.clientWidth}x${buehne.clientHeight}x${quer()}`; if (m === masseMerk) return;
    doppel = quer(); groesse(); stapel.springen(p, doppel);
  };
  // Die Blätterpfeile erscheinen nur kurz beim Blättern (und am PC bei Mausbewegung) und blenden nach einer Sekunde aus; sie bleiben antippbar
  let pfeilZeit = null;
  function pfeileZeigen() { v.classList.add('pfeile'); clearTimeout(pfeilZeit); pfeilZeit = setTimeout(() => v.classList.remove('pfeile'), 1100); }
  v.addEventListener('mousemove', pfeileZeigen);
  // im Muṣḥaf liegt die nächste Seite links: nach rechts wischen oder links tippen = weiter
  const weiter = () => stapel?.blaettern(1), zurueck = () => stapel?.blaettern(-1);
  v.querySelector('.vb-pfeil.links').onclick = weiter;
  v.querySelector('.vb-pfeil.rechts').onclick = zurueck;
  // Zoom: zwei Finger vergrößern, ein Finger schiebt die vergrößerte Seite, Doppeltipp zoomt hinein und heraus (am PC Strg und Mausrad, Doppelklick).
  // Bei Maßstab 1 wischt ein Finger wie bisher die Seiten um.
  const Z0 = { s: 1, x: 0, y: 0 };
  const zoomSetzen = (s, x, y) => {
    if (s > 1.02) stapel?.sofort();   // läuft noch das Blättern, ist die Seite sofort an ihrem Platz (sonst überdeckt die Animation den Zoom)
    const el = aktuell(); if (!el) return;
    const r = el.getBoundingClientRect(), bw = r.width / Z0.s, bh = r.height / Z0.s;   // Grundgröße ohne Maßstab
    s = Math.min(4, Math.max(1, s)); if (s < 1.02) { s = 1; x = 0; y = 0; }
    const gx = (s - 1) * bw / 2, gy = (s - 1) * bh / 2;
    Z0.s = s; Z0.x = Math.max(-gx, Math.min(gx, x)); Z0.y = Math.max(-gy, Math.min(gy, y));
    el.style.transform = s === 1 ? '' : `translate(${Z0.x}px, ${Z0.y}px) scale(${s})`;
    v.classList.toggle('gezoomt', s > 1);
  };
  // Mitte der ungezoomten Seite (sie steht wegen des Reglers nicht immer in der Fenstermitte)
  const mitteVon = () => { const r = aktuell()?.getBoundingClientRect(); return r ? [r.left + r.width / 2 - Z0.x, r.top + r.height / 2 - Z0.y] : [innerWidth / 2, innerHeight / 2]; };
  const zoomAuf = (ns, px, py) => { const c = mitteVon(), f = ns / Z0.s; zoomSetzen(ns, (px - c[0]) - f * (px - c[0] - Z0.x), (py - c[1]) - f * (py - c[1] - Z0.y)); };
  const dopptipp = (px, py) => { if (Z0.s > 1) zoomSetzen(1, 0, 0); else zoomAuf(2.4, px, py); };
  // Vergrößert (eigener Zoom oder Zoom der WebView): Wischen schließt nicht und blättert nicht (S09, Logik in blaettern.js)
  const bz = () => window.visualViewport?.scale ?? 1;
  let gesperrt = false;
  const sperre = (finger, neu = false) => (gesperrt = wischSperre(gesperrt, { finger, eigen: Z0.s, browser: bz(), neu }));
  // Hat die WebView selbst gezoomt (Pinch des Systems, oder die Seite war schon vor dem Öffnen vergrößert), gehören Verschieben und
  // Herauszoomen ihr: touch-action gibt sie frei, unsere Gesten ruhen, bis der Maßstab wieder 1 ist.
  const browserZoom = () => v.classList.toggle('browserzoom', istGezoomt(1, bz()));
  let x0 = null, y0 = null, pinch = null, pan = null, letzterTipp = 0, senkrecht = null, fx = 0, fz = 0, tempoX = 0;   // tempoX: Fingertempo waagerecht in px/ms
  // Nach oben oder unten wischen (Shared-Element-Übergang wie auf dem iPhone): Die Seite folgt zuerst dem Finger und wandert dann
  // fließend an ihren Platz in der normalen Ansicht dahinter. Hintergrund und Bedienelemente blenden dabei aus. Beim Loslassen läuft die
  // Bewegung mit auslaufendem Tempo zu Ende (schnelles Wischen genügt) oder die Seite federt zurück.
  const SCHWELLE = 90;
  let mz = null, schliesst = false, zugX = 0, zugY = 0, zugB = 0, tempo = 0, letzterY = 0, letzteZeit = 0;
  const glatt = f => f * f * (3 - 2 * f);
  const AUSLAUF = 'cubic-bezier(.33,1,.68,1)';   // ease-out (kubisch), wie das Blättern
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Laufende Übergangsanimation: art 'ein' (Öffnen), 'feder' (zurückfedern), 'aus' (Schließen). nr verwirft späte Abschlüsse.
  let anim = [], animArt = '', animNr = 0;
  const animAus = () => { animNr++; for (const a of anim) try { a.cancel(); } catch (e) { /* schon weg */ } anim = []; animArt = ''; };
  const deckung = b => ({ g: Math.max(0, 1 - b * 1.15), u: Math.max(0, 1 - b * 3.5) });   // Hintergrund und Bedienelemente bei Weg b
  // Deckkraft von v0 auf 0, erreicht bei Weg null; die Zeitachse läuft von Weg b0 bis 1 (gleiche Kurve wie die Bewegung)
  const ausblendKF = (v0, null0, b0) => { const k = (null0 - b0) / (1 - b0); return v0 <= 0 || k <= 0 ? [{ opacity: 0 }, { opacity: 0 }] : k >= 1 ? [{ opacity: v0 }, { opacity: 0 }] : [{ opacity: v0 }, { opacity: 0, offset: k }, { opacity: 0 }]; };
  const morphZiel = () => {
    const q = aktuell(), z = document.querySelector('#app #seite .paar') || document.querySelector('#app #seite .seite');
    if (!q || !z) return { tx: 0, ty: 0, s: 0.92 };
    const a = q.getBoundingClientRect(), b = z.getBoundingClientRect(); if (!a.width || !b.width) return { tx: 0, ty: 0, s: 0.92 };
    const lim = innerHeight * 0.7;
    return { tx: Math.max(-lim, Math.min(lim, b.left + b.width / 2 - a.left - a.width / 2)), ty: Math.max(-lim, Math.min(lim, b.top + b.height / 2 - a.top - a.height / 2)), s: Math.max(0.5, Math.min(1.2, b.width / a.width, b.height / a.height)) };
  };
  const zeichne = () => {   // zugX/zugY: Versatz des Fingers, zugB: Weg zum Ziel von 0 bis 1
    const q = aktuell(); if (!q) return; mz ||= morphZiel();
    const b = zugB, x = (1 - b) * zugX + b * mz.tx, y = (1 - b) * zugY + b * mz.ty, s = 1 + b * (mz.s - 1);
    q.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    const d = deckung(b); grund.style.opacity = String(d.g); for (const e of bedien) e.style.opacity = String(d.u);
  };
  const bildVon = () => { const b = zugB; return `translate(${(1 - b) * zugX + b * mz.tx}px, ${(1 - b) * zugY + b * mz.ty}px) scale(${1 + b * (mz.s - 1)})`; };
  const zugStart = () => {
    animAus(); zugX = zugY = zugB = 0; tempo = 0; mz = null; v.classList.add('zieht');
    const q = aktuell(); if (q) { q.style.transition = ''; q.style.transform = ''; q.style.willChange = 'transform'; }
  };
  const zug = (dx, dy, zeit) => {
    if (letzteZeit) { const dt = zeit - letzteZeit; if (dt > 0) tempo = 0.7 * tempo + 0.3 * ((dy - letzterY) / dt); }
    letzterY = dy; letzteZeit = zeit;
    zugX = dx * 0.6; zugY = dy; zugB = 0.85 * glatt(Math.min(1, Math.abs(dy) / 260)); zeichne();
  };
  const zugEnde = () => {
    v.classList.remove('zieht'); grund.style.opacity = ''; for (const e of bedien) e.style.opacity = '';
    const q = aktuell(); if (q) { q.style.transform = ''; q.style.willChange = ''; }
    zugX = zugY = zugB = 0; mz = null;
  };
  const zugAus = () => {   // zurückfedern: vom jetzigen Bild zur Ruhelage, auf dem Compositor
    letzteZeit = 0;
    const q = aktuell(); if (!q || !mz || ruhig()) { zugEnde(); return; }
    const d = deckung(zugB), opt = { duration: 260, easing: AUSLAUF, fill: 'forwards' };
    animAus(); const nr = animNr; animArt = 'feder';
    anim = [q.animate([{ transform: bildVon() }, { transform: 'translate(0px, 0px) scale(1)' }], opt), grund.animate([{ opacity: d.g }, { opacity: 1 }], opt), ...bedien.map(e => e.animate([{ opacity: d.u }, { opacity: 1 }], opt))];
    anim[0].finished.then(() => { if (nr !== animNr) return; zugEnde(); animAus(); }, () => {});
  };
  // Die Muṣḥaf-Ansicht dahinter zeigt schon während des Schließens die aufgeschlagene Seite (ohne Neuaufbau, im Hintergrund)
  const hintenFolgen = () => {
    if (p === start || ansichtName() !== 'mushaf' || !mStapel || mStapel.einheit.includes(p) || mStapel.doppel !== doppelseitig()) return;
    mStapel.springen(p);
  };
  const morphZu = () => {
    if (schliesst) return; schliesst = true; letzteZeit = 0;
    stapel?.sofort();   // ein laufendes Blättern ist sofort am Ziel
    if (!v.classList.contains('zieht')) zugStart();
    mz ||= morphZiel();
    hintenFolgen();
    if (ruhig()) { schliessen(); return; }
    const q = aktuell(); if (!q) { schliessen(); return; }
    const b0 = zugB, dauer = 230 + 230 * (1 - b0), d = deckung(b0), opt = { duration: dauer, easing: AUSLAUF, fill: 'forwards' };
    const von = bildVon(); zugB = 1; const bis = bildVon(); zugB = b0;
    animAus(); animArt = 'aus';
    anim = [q.animate([{ transform: von }, { transform: bis }], opt), grund.animate(ausblendKF(d.g, 1 / 1.15, b0), opt), ...bedien.map(e => e.animate(ausblendKF(d.u, 1 / 3.5, b0), opt))];
    anim[0].finished.then(schliessen, () => {});
    setTimeout(schliessen, dauer + 200);   // falls das Fenster verdeckt ist und keine Bilder zeichnet
  };
  // Öffnen: die Seite wächst von ihrem Platz in der Ansicht auf den ganzen Schirm, Hintergrund und Bedienelemente blenden ein
  const eintreten = q => {
    v.classList.remove('kommt');
    if (ruhig() || schliesst) return;
    mz = null; const z = morphZiel(); mz = null;
    const opt = { duration: 300, easing: AUSLAUF };
    animAus(); const nr = animNr; animArt = 'ein';
    anim = [q.animate([{ transform: `translate(${z.tx}px, ${z.ty}px) scale(${z.s})` }, { transform: 'translate(0px, 0px) scale(1)' }], opt),
      grund.animate([{ opacity: 0 }, { opacity: 1 }], { ...opt, easing: 'ease-out' }), ...bedien.map(e => e.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], opt))];
    anim[0].finished.then(() => { if (nr === animNr) animAus(); }, () => {});
  };
  const abstand = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const mitteZwei = t => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2];
  // Beginnt ein Finger senkrecht oder waagerecht zu ziehen und kommt ein zweiter dazu, endet das Ziehen ohne Folgen (der Zoom übernimmt)
  const ziehenAbbrechen = () => { if (senkrecht) zugEnde(); else if (senkrecht === false) stapel?.loslassen(false); senkrecht = null; };
  v.addEventListener('touchstart', e => {
    sperre(e.touches.length, e.touches.length === 1);
    if (schliesst) { x0 = null; pinch = null; pan = null; return; }
    if (animArt === 'ein') animAus();   // wer schon während des Öffnens greift, hat die Seite sofort an ihrem Platz
    if (e.target.closest('.vb-regler,.vb-zu,.vb-pfeil')) { x0 = null; return; }
    if (browserZoom()) { ziehenAbbrechen(); x0 = null; pinch = null; pan = null; return; }
    if (e.touches.length >= 2) { ziehenAbbrechen(); pinch = { d: abstand(e.touches), s: Z0.s, m: mitteZwei(e.touches), x: Z0.x, y: Z0.y }; x0 = null; pan = null; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; pinch = null; senkrecht = null; fx = x0; fz = e.timeStamp; tempoX = 0;
    v.style.transition = ''; pan = Z0.s > 1 ? { x: x0, y: y0, zx: Z0.x, zy: Z0.y } : null;
  }, { passive: true });
  v.addEventListener('touchmove', e => {
    if (v.classList.contains('browserzoom') && !schliesst) return;   // die WebView verschiebt und zoomt selbst
    e.preventDefault();
    if (schliesst) return;
    sperre(e.touches.length);
    if (pinch && e.touches.length === 2) {
      const ns = Math.min(4, Math.max(1, pinch.s * abstand(e.touches) / pinch.d)), m = mitteZwei(e.touches), c = mitteVon(), f = ns / pinch.s;
      zoomSetzen(ns, (m[0] - c[0]) - f * (pinch.m[0] - c[0] - pinch.x), (m[1] - c[1]) - f * (pinch.m[1] - c[1] - pinch.y));
    } else if (pan && e.touches.length === 1) zoomSetzen(Z0.s, pan.zx + e.touches[0].clientX - pan.x, pan.zy + e.touches[0].clientY - pan.y);
    else if (x0 != null && !gesperrt && e.touches.length === 1) {
      const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
      if (senkrecht == null && (Math.abs(dx) > 12 || Math.abs(dy) > 12)) { senkrecht = Math.abs(dy) > 1.3 * Math.abs(dx); letzteZeit = 0; if (senkrecht) zugStart(); }
      if (senkrecht) zug(dx, dy, e.timeStamp);
      else if (senkrecht === false) { stapel?.ziehen(dx); const dt = e.timeStamp - fz; if (dt > 0) tempoX = 0.7 * tempoX + 0.3 * (e.touches[0].clientX - fx) / dt; fx = e.touches[0].clientX; fz = e.timeStamp; }   // die Seite und ihr Nachbar folgen dem Finger
    }
  }, { passive: false });
  v.addEventListener('touchend', e => {
    if (schliesst) return;
    if (pinch) {   // bleibt nach dem Zoomen ein Finger liegen, schiebt er die vergrößerte Seite weiter (nie Wischen)
      if (e.touches.length < 2) { pinch = null; const t = e.touches[0]; pan = t && Z0.s > 1 ? { x: t.clientX, y: t.clientY, zx: Z0.x, zy: Z0.y } : null; }
      x0 = null; return;
    }
    if (x0 == null) { if (!e.touches.length) pan = null; return; }
    sperre(e.touches.length);
    const px = e.changedTouches[0].clientX, py = e.changedTouches[0].clientY, dx = px - x0, dy = py - y0; x0 = null; pan = null;
    if (senkrecht && gesperrt) { ziehenAbbrechen(); return; }   // zur Sicherheit: gezoomt endet ein angefangenes Ziehen ohne Schließen
    if (senkrecht) {   // nach oben oder nach unten gewischt
      senkrecht = null;
      if ((Math.abs(dy) > SCHWELLE || (Math.abs(tempo) > 0.6 && Math.abs(dy) > 30)) && Math.abs(dy) > 1.5 * Math.abs(dx)) morphZu(); else zugAus();
      return;
    }
    const waag = senkrecht === false; senkrecht = null;
    const zurueckFedern = () => stapel?.loslassen(false);
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {   // Tipp: zwei kurz hintereinander zoomen
      if (Date.now() - letzterTipp < 320) { letzterTipp = 0; dopptipp(px, py); } else letzterTipp = Date.now();
      return;
    }
    if (!gesperrt && (Math.abs(dx) > 45 || (Math.abs(tempoX) > 0.5 && Math.abs(dx) > 20 && tempoX * dx > 0)) && Math.abs(dx) > Math.abs(dy)) stapel?.loslassen(true, dx > 0 ? 1 : -1, Math.abs(tempoX));   // an den Enden des Buches federt die Seite zurück; ein kurzer, schneller Wisch blättert auch
    else if (waag) zurueckFedern();
  });
  v.addEventListener('touchcancel', () => { x0 = null; pan = null; pinch = null; if (senkrecht) zugAus(); else if (senkrecht === false) stapel?.loslassen(false); senkrecht = null; });
  // Tippen auf eine Āya zeigt ihre Übersetzung; kurz warten, damit ein Doppeltipp (Zoom) keine Blase öffnet
  let tippZeit = null;
  v.addEventListener('click', ev => {
    if (ev.target.closest('.vb-regler,.vb-zu,.vb-pfeil')) return;
    clearTimeout(tippZeit);
    if (ev.detail > 1) return;
    const w = ev.target.closest('.w'); if (!w) { blaseSchliessen(); return; }
    tippZeit = setTimeout(() => uebersetzungZeigen(+w.dataset.v), 300);
  });
  // iOS: der Pinch der WebView beginnt mit gesturestart. Ist sie nicht schon vergrößert, zoomt nur unsere eigene Seite.
  const keinSystemZoom = e => { if (!istGezoomt(1, bz())) e.preventDefault(); };
  v.addEventListener('gesturestart', keinSystemZoom); v.addEventListener('gesturechange', keinSystemZoom);
  window.visualViewport?.addEventListener('resize', browserZoom); browserZoom();
  v.addEventListener('wheel', e => {
    if (!e.ctrlKey && Z0.s === 1) return;
    e.preventDefault(); zoomAuf(Z0.s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.02 : 0.004)), e.clientX, e.clientY);
  }, { passive: false });
  v.addEventListener('dblclick', e => { if (!e.target.closest('.vb-regler,.vb-zu,.vb-pfeil')) dopptipp(e.clientX, e.clientY); });
  // Seitenregler: Beim Ziehen zeigt eine kleine Vorschau Sūra, Ǧuzʾ und Seite, die Seite folgt dem Finger. Im Muṣḥaf liegt Seite 1 rechts.
  const griff = regler.querySelector('.vb-griff'), vorschau = v.querySelector('.vb-vorschau');
  const ersteAya = x => { for (const z of D.L[x - 1]) if (z?.w) return z.w[0][1]; return 0; };
  const seitenInfo = x => { const vi = ersteAya(x); return [`${D.V[vi][0]}. ${sureName(D.V[vi][0])}`, tx('allg.guz_nr', { j: juzVonVers(vi) }), tx('lichtkarte.seite', { p: x })]; };
  let zieht = false, verz = null, ausblenden = null;
  const reglerSetzen = x => { griff.style.setProperty('--f', (x - 1) / 603); const t = seitenInfo(x); regler.setAttribute('aria-valuenow', x); regler.setAttribute('aria-valuetext', t.join(', ')); return t; };
  const seiteAusX = cx => { const r = regler.getBoundingClientRect(); return 1 + Math.round(Math.min(1, Math.max(0, (r.right - 18 - cx) / (r.width - 36))) * 603); };
  const ziehen = ev => {
    const x = seiteAusX(ev.clientX), t = reglerSetzen(x);
    vorschau.innerHTML = t.map(z => `<div>${esc(z)}</div>`).join(''); vorschau.hidden = false;
    const gr = griff.getBoundingClientRect(); vorschau.style.left = Math.max(8, Math.min(innerWidth - vorschau.offsetWidth - 8, gr.left + gr.width / 2 - vorschau.offsetWidth / 2)) + 'px';
    clearTimeout(verz); verz = setTimeout(() => zeige(x), 90);
  };
  regler.addEventListener('pointerdown', ev => { zieht = true; clearTimeout(ausblenden); try { regler.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ } ziehen(ev); ev.preventDefault(); });
  regler.addEventListener('pointermove', ev => { if (zieht) ziehen(ev); });
  regler.addEventListener('pointerup', ev => { if (!zieht) return; zieht = false; clearTimeout(verz); zeige(seiteAusX(ev.clientX)); ausblenden = setTimeout(() => { vorschau.hidden = true; }, 700); });
  regler.addEventListener('pointercancel', () => { zieht = false; clearTimeout(verz); vorschau.hidden = true; });
  const tasten = e => { if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.dialog')) return; if (e.key === 'ArrowLeft') weiter(); else if (e.key === 'ArrowRight') zurueck(); };
  addEventListener('keydown', tasten);
  // Drehen des Handys: neu aufbauen (einzeln hoch, Doppelseite quer)
  let warte = null; const anpassen = () => { clearTimeout(warte); warte = setTimeout(neuAnordnen, 120); };
  const lageMQ = matchMedia('(orientation: landscape)');
  addEventListener('resize', anpassen); addEventListener('orientationchange', anpassen); lageMQ.addEventListener('change', anpassen);
  // Die aufgeschlagene Seite gilt nach dem Schließen auch für die Ansicht darunter (nur solange dort noch der Muṣḥaf steht)
  // Erst wenn der eigene Verlaufsschritt zurückgenommen ist: Adresse ohne Ansichtswechsel setzen (replaceState), die Ansicht springt ohne
  // Neuaufbau (meist schon beim Schließen geschehen). Danach wird geprüft, ob im Vollbild gedreht wurde.
  const nachziehen = () => {
    if (p !== start && ansichtName() === 'mushaf') {
      try { history.replaceState(history.state, '', '#mushaf/' + p); } catch (e) { location.replace('#mushaf/' + p); }
      if (!mStapel) zeige(); else if (!mStapel.einheit.includes(p)) mStapel.springen(p);
    }
    ansichtAnlass();
  };
  const beiVollbild = () => { if (!document.fullscreenElement && v.isConnected) schliessen(); };
  // Zurück-Taste und Wechsel der Ansicht schließen das Vollbild, der Fokus bleibt darin (gemeinsame Hilfe für Überlagerungen)
  const ende = ueberlagerung(v, grund => {
    vbOffen = false; animAus();
    window.visualViewport?.removeEventListener('resize', browserZoom); removeEventListener('keydown', tasten); removeEventListener('resize', anpassen); removeEventListener('orientationchange', anpassen); lageMQ.removeEventListener('change', anpassen); stapel?.zerstoeren(); document.removeEventListener('fullscreenchange', beiVollbild);
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    clearTimeout(tippZeit); clearTimeout(verz); clearTimeout(warte);
    blaseSchliessen(); v.remove(); document.body.classList.remove('im-vollbild'); statusleiste(true);
    // im Vollbild gedreht: die Ansicht dahinter folgt jetzt (auch wenn das Gerät die Maße erst später meldet). Beim eigenen Schließen
    // geschieht das in nachziehen, erst nach dem Verlaufsschritt, damit ein Neuaufbau schon die neue Adresse liest.
    if (grund === 'zurueck') nachziehen(); else if (grund !== 'selbst') ansichtAnlass();
  }, { hinter: [app, nav], escape: () => morphZu(), fokus: () => v.querySelector('.vb-zu') });
  function schliessen() { ende(nachziehen); }
  v.querySelector('.vb-zu').onclick = morphZu;
  document.addEventListener('fullscreenchange', beiVollbild);
  await zeigeStart();
}

// ---------- Ränge ----------
const fortschritt = b => b.k === 'ganz' || b.k === 'offen0' || b.k === 'tag1' ? (b.ok ? 1 : 0) : Math.min(1, b.ist / b.soll);
const istText = b => b.k === 'ganz' || b.k === 'offen0' || b.k === 'tag1' ? (b.ok ? tx('isttext.erfuellt') : tx('isttext.offen')) : (w => ['quote', 'st2', 'st3', 'st4'].includes(b.k) ? prozent(w) : w)(b.k === 'punkte' ? zahl(b.ist) : b.ist.toLocaleString(gebiet('zahl'), { useGrouping: false }));
const bedListe = (i, z) => `<div class="bed">${Z.bedingungen(i, z).map(b => `<div class="${b.ok ? 'ok' : ''}"><span>${b.ok ? '✓ ' : ''}${b.text}</span><span>${istText(b)}</span><i><b style="width:${(fortschritt(b) * 100).toFixed(1)}%"></b></i></div>`).join('')}</div>`;
// Abzeichen groß ansehen: in den Farben des gerade gewählten Modus (hell oder dunkel), auch für noch nicht erreichte Ränge
function abzeichenVorschau(i) {
  const R = Z.RAENGE[i]; if (!R) return Promise.resolve(null);
  const erreicht = i <= Z.rangJetzt(Z.kennzahlen());
  return dialog({ titel: `${i + 1}. ${R.n}`, ja: tx('dialog.ok'), nein: '', html: `<div class="abz-gross">${abzeichen(i, R.n)}</div>${arabischZeile(R) ? `<p class="abz-ar">${arabischZeile(R)}</p>` : ''}<p class="abz-de">${R.de}</p>${erreicht ? '' : `<p class="unter abz-hinweis">${tx('rangfeier.noch_nicht_erreicht')}</p>`}` });
}
document.addEventListener('click', ev => { const b = ev.target.closest?.('[data-abz]'); if (b) abzeichenVorschau(+b.dataset.abz); });
function rangKarte() {
  const z = Z.kennzahlen(), r = Z.rangJetzt(z), best = Z.P.rangBeste?.r ?? -1;
  if (r < 0) return `<div class="rangkarte"><div class="kopf"><div><span class="titel-klein" style="margin:0">${tx('rangkarte.noch_kein_rang')}</span><p class="unter" style="margin:6px 0 0">${tx('rangkarte.erstes_ziel_hinweis')}</p></div><button type="button" class="abz abz-knopf abz-leer" data-abz="0" aria-label="${esc(tx('rangfeier.vorschau', { n: Z.RAENGE[0].n }))}">${abzeichen(0)}</button></div>
    <p class="naechster">${tx('rangkarte.zum_naechsten_rang', { n: Z.RAENGE[0].n })}</p>${bedListe(0, z)}
    <a class="textlink" href="#raenge" style="padding-left:0">${tx('rangkarte.alle_raenge_und_was_sie_bedeuten')}</a></div>`;
  const R = Z.RAENGE[r];
  return `<div class="rangkarte"><div class="kopf"><div><span class="titel-klein" style="margin:0">${tx('rangkarte.rang_von', { a: r + 1, n: Z.RAENGE.length })}</span>${arabischZeile(R)}<b>${R.n}</b><span>${R.de}</span></div><button type="button" class="abz abz-knopf" data-abz="${r}" aria-label="${esc(tx('rangfeier.vorschau', { n: R.n }))}">${abzeichen(r)}</button></div>
    ${best > r ? `<p class="unter">${tx('rangkarte.hoechster_erreichter_rang_die', { n: Z.RAENGE[best].n })}</p>` : ''}
    ${r + 1 < Z.RAENGE.length ? `<p class="naechster">${tx('rangkarte.zum_naechsten_rang', { n: Z.RAENGE[r + 1].n })}</p>${bedListe(r + 1, z)}` : `<p class="naechster">${tx('rangkarte.der_hoechste_rang_allahumma_barik')}</p>`}
    <a class="textlink" href="#raenge" style="padding-left:0">${tx('rangkarte.alle_raenge_und_was_sie_bedeuten')}</a></div>`;
}
function raenge() {
  navSetzen('profil');
  const z = Z.kennzahlen(), r = Z.rangJetzt(z);
  app.innerHTML = `<button class="zurueck" data-ziel="#profil">${zurueckPfeil}${tx('allg.profil')}</button>
    <div class="marke">${tx('raenge.die_raenge')}<small>${tx('raenge.dreizehn_stufen_vom_ersten_schritt_bis')}</small></div>
    <p class="unter" style="margin:14px 0 4px">${tx('raenge.ein_rang_verlangt_immer_beides_fleiss')}</p>
    <p class="unter">${tx('raenge.ab_rang_7_gilt_nur_der_ganze_quran_bei')}</p>
    ${Z.RAENGE.map((R, i) => `<div class="rangstufe ${i === r ? 'jetzt' : i < r ? 'erreicht' : ''}">
      <div class="kopf"><div>${arabischZeile(R)}<b>${i + 1}. ${R.n}</b><span>${R.de}</span></div><button type="button" class="abz abz-knopf" data-abz="${i}" aria-label="${esc(tx('rangfeier.vorschau', { n: R.n }))}">${abzeichen(i)}</button></div>
      <p>${R.hifz}</p>${i <= r ? `<button type="button" class="rang-ansehen" data-rang="${i}">${tx('rangfeier.ansehen')}</button>` : ''}${bedListe(i, z)}</div>`).join('')}`;
  // erreichte Ränge: die Freischaltung noch einmal ansehen (ohne Merker, ohne Folgen)
  app.querySelectorAll('.rang-ansehen').forEach(b => { b.onclick = async () => { try { const RF = await rfLaden(); await RF.zeigen(+b.dataset.rang); } catch (e) { console.warn('Rangfeier', e); } }; });
}

// ---------- Profil ----------
// Punkte-Diagramm: 30 Tage, 12 Wochen oder Monate; der kleine Knopf daneben schaltet der Reihe nach um
let punkteAnsicht = (() => { try { const w = localStorage.getItem('itqan-punkte-ansicht'); return ['tage', 'wochen', 'monate'].includes(w) ? w : 'tage'; } catch (e) { return 'tage'; } })();
function diagrammHTML() {
  const reihe = Z.punkteReihe(punkteAnsicht), max = Math.max(1, ...reihe.map(x => x.p)), summe = reihe.reduce((s, x) => s + x.p, 0);
  const w = punkteAnsicht === 'wochen', m = punkteAnsicht === 'monate';
  const titel = w ? tx('profil.itqan_punkte_wochen') : m ? tx('profil.itqan_punkte_monate') : tx('profil.itqan_punkte_der_letzten_30_tage');
  const links = w ? tx('profil.vor_12_wochen') : m ? tx('profil.vor_monaten', { n: reihe.length }) : tx('profil.vor_30_tagen');
  const rechts = w ? tx('profil.diese_woche') : m ? tx('profil.dieser_monat') : tx('profil.heute');
  const kurzDatum = d => new Date(d + 'T12:00').toLocaleDateString(gebiet('datum'), { weekday: 'short', day: 'numeric', month: 'short' });
  const name = x => m ? new Date(x.d + '-01T12:00').toLocaleDateString(gebiet('datum'), { month: 'long', year: 'numeric' }) : w ? tx('profil.dia_woche', { a: kurzDatum(x.d) }) : kurzDatum(x.d);
  // Durchschnitt ab dem ersten Wert mit Punkten (Leerlauf vor dem Start zählt nicht mit)
  const ab = reihe.findIndex(x => x.p > 0), teil = ab < 0 ? [] : reihe.slice(ab), schnitt = teil.length ? Math.round(teil.reduce((s, x) => s + x.p, 0) / teil.length) : 0;
  const sz = { s: zahl(schnitt) }, schnittText = !schnitt ? '' : w ? tx('profil.dia_schnitt_woche', sz) : m ? tx('profil.dia_schnitt_monat', sz) : tx('profil.dia_schnitt_tag', sz);
  return `<div class="diagramm-kopf"><div class="titel-klein">${titel}</div><button type="button" class="diagramm-wechsel" id="diagramm-wechsel" aria-label="${tx('profil.diagramm_wechseln')}"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 20v-8M12 20V5M18 20v-5"/></svg></button></div>
    ${schnitt ? `<div class="dia-zeile"><span class="dia-schnitt-text">${schnittText}</span></div>` : ''}
    <div class="diagramm-huelle"><div class="diagramm" tabindex="0" role="group" aria-label="${tx('profil.diagramm_aria', { titel, a: zahl(summe), b: zahl(max) })}">${reihe.map(x => `<div class="${x.p ? '' : 'leer'}" style="height:${x.p ? Math.max(4, 100 * x.p / max) : 3}%" data-d="${esc(name(x))}" data-p="${esc(tx('kurz.punkte_n', { n: x.p }))}"${x.a ? ` data-a="${esc(tx('profil.dia_abschnitte', { n: x.a, z: zahl(x.a) }))}"` : ''}></div>`).join('')}${schnitt ? `<b class="dia-schnitt" style="bottom:${Math.min(100, 100 * schnitt / max)}%"></b>` : ''}</div>
    <div class="dia-fenster" hidden role="status"></div></div>
    <div class="klein-zeile"><span>${links}</span><span>${rechts}</span></div>`;
}
function profil() {
  navSetzen('profil');
  const P = Z.P, s = P.summe;
  const quote = sicherAnteil(s);
  const schwach = Z.schwaechste(6);
  Z.ornamenteNachtragen();
  // zuletzt gesammelte Ornamente als kleine Vorschau
  const gesammelt = [...new Set(P.meilen.filter(m => m.startsWith('sure-')).map(m => +m.split('-')[2]))];
  const zuletzt = gesammelt.map(sn => ({ sn, o: Z.ornamentStand(sn) })).sort((a, b) => (b.o.datum || '').localeCompare(a.o.datum || '')).slice(0, 3);
  const vergoldet = gesammelt.filter(sn => P.meilen.includes('sure-mutqan-' + sn)).length;
  app.innerHTML = `<div class="kopfzeile"><div class="marke">${P.name ? esc(P.name) : tx('profil.dein_profil')}<small>${tx('profil.dabei_seit', { a: new Date(P.erstellt).toLocaleDateString(gebiet('datum')) })} · ${tx('profil.hatmat_vollendet', { khatma: P.zyklus.khatma })}</small></div>
      <a class="einst-zahnrad" href="#einstellungen" aria-label="${tx('allg.einstellungen')}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M10.21 4.82 L10.40 1.93 L13.60 1.93 L13.79 4.82 L15.81 5.66 L18.00 3.75 L20.25 6.00 L18.34 8.19 L19.18 10.21 L22.07 10.40 L22.07 13.60 L19.18 13.79 L18.34 15.81 L20.25 18.00 L18.00 20.25 L15.81 18.34 L13.79 19.18 L13.60 22.07 L10.40 22.07 L10.21 19.18 L8.19 18.34 L6.00 20.25 L3.75 18.00 L5.66 15.81 L4.82 13.79 L1.93 13.60 L1.93 10.40 L4.82 10.21 L5.66 8.19 L3.75 6.00 L6.00 3.75 L8.19 5.66 Z"/><circle cx="12" cy="12" r="3.1"/></svg></a></div>
    ${rangKarte()}
    <div class="zahlen-kompakt"><div class="z-zeile"><div><b>${zahl(s.punkte)}</b><span>${tx('allg.itqan_punkte')}</span></div>${Z.P.einst.hasanat === false ? '' : `<div><b>${zahl(s.hasanat)}</b><span>${tx('allg.hasanat')}</span></div>`}<div><b>${prozent(quote)}</b><span>${tx('allg.ayat_sicher')}</span></div></div>
      <div class="z-zeile"><div><b>${Z.ketteAktiv() ? P.kette.n : 0}</b><span>${tx('profil.kette_jetzt')}</span></div><div><b>${P.kette.beste}</b><span>${tx('profil.laengste_kette')}</span></div><div><b>${s.abschnitte}</b><span>${tx('allg.abschnitte')}</span></div></div></div>
    <div id="diagramm-block">${diagrammHTML()}</div>
    <div class="unterseiten" style="margin:18px 0 12px"><a class="karte" href="#ornamente"><div class="orn-vorschau">${zuletzt.length ? zuletzt.map(x => ornamentSVG(x.sn, x.o.stufe, 'mini')).join('') : ornamentSVG(1, 0, 'mini')}</div><div class="t"><b>${tx('profil.ornamente_und_meilensteine')}</b><span>${tx('profil.von_114_ornamenten', { n: gesammelt.length, a: alsHtml(vergoldet ? ` · ${tx('profil.vergoldet', { vergoldet })}` : '') })}</span></div><span class="pfeil">›</span></a></div>
    <details class="profil-gruppe"><summary><i class="gr-zeichen">${IK('<path d="M5 20v-9M12 20V4M19 20v-6"/>')}</i><span><b>${tx('profil.gruppe_fortschritt')}</b><small>${tx('profil.gruppe_fortschritt_t')}</small></span></summary>
      <div class="profil-inhalt"><div class="unterseiten"><a class="karte" href="#auswertung"><div class="t"><b>${tx('allg.auswertung')}</b><span>${tx('profil.fehlerarten_suren_quote_und_zeit')}</span></div><span class="pfeil">›</span></a><a class="karte" href="#rueckblick"><div class="t"><b>${tx('allg.rueckblick')}</b><span>${tx('profil.woche_und_monat_als_bild_zum_aufheben')}</span></div><span class="pfeil">›</span></a><a class="karte" href="#fortschritt"><div class="t"><b>${tx('allg.fortschritt')}</b><span>${tx('profil.wo_du_am_meisten_uebst')}</span></div><span class="pfeil">›</span></a></div></div></details>
    <details class="profil-gruppe"><summary><i class="gr-zeichen">${IK('<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2.2 2.2L15 10.5"/>')}</i><span><b>${tx('profil.sicherung')}</b><small>${tx('profil.gruppe_sicherung_t')}</small></span></summary>
      <div class="profil-inhalt">
    ${kontoKarte()}${Ab.status().verbunden ? `<p class="unter">${tx('konto.profil_hinweis')}</p>` : ''}<p class="unter"${Ab.status().verbunden ? ' hidden' : ''}>${tx('profil.es_gibt_keinen_server_deine_fortschritte', { a: alsHtml(istTouch() ? tx('profil.am_besten_in_dateien_icloud_drive_oder') : ` ${tx('profil.als_datei')}`), letzteSicherung: datumKurz(P.einst.letzteSicherung) })}</p>
    <div class="reihe" style="margin-top:10px"><button class="knopf haupt klein" id="sichern">${tx('profil.profil_sichern')}</button><button class="knopf leise klein" id="laden">${tx('profil.profil_laden')}</button></div>
      </div></details>
    <details class="profil-gruppe"><summary><i class="gr-zeichen">${IK('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7"/><path d="M12 17h.01"/>')}</i><span><b>${tx('profil.gruppe_hilfe')}</b><small>${tx('profil.gruppe_hilfe_t')}</small></span></summary>
      <div class="profil-inhalt"><div class="unterseiten"><a class="karte" href="#hilfe"><div class="t"><b>${tx('profil.hilfe_und_glossar')}</b></div><span class="pfeil">›</span></a><a class="karte" href="#evidenz"><div class="t"><b>${tx('evidenz.eintrag')}</b></div><span class="pfeil">›</span></a><a class="karte" href="#einfuehrung"><div class="t"><b>${tx('profil.einfuehrung_ansehen')}</b></div><span class="pfeil">›</span></a><button type="button" class="karte" id="tour-neu"><div class="t"><b>${tx('profil.erklaerung_beim_ueben_wieder_zeigen')}</b></div><span class="pfeil">›</span></button><a class="karte" href="#rueckmeldung"><div class="t"><b>${tx('profil.rueckmeldung_senden')}</b></div><span class="pfeil">›</span></a>${Fehler.letzte() ? `<button type="button" class="karte" id="fehler-letzter"><div class="t"><b>${tx('fehlermeldung.letzter_fehler_ansehen')}</b></div><span class="pfeil">›</span></button>` : ''}</div></div></details>
    <details class="profil-gruppe"><summary><i class="gr-zeichen">${IK('<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>')}</i><span><b>${tx('profil.gruppe_mehr')}</b><small>${UEBERGANG.installieren && !NATIV ? tx('profil.gruppe_mehr_t') : spendeMoeglich() ? tx('profil.gruppe_mehr_t_spende') : tx('profil.gruppe_mehr_t_ohne')}</small></span></summary>
      <div class="profil-inhalt"><div class="unterseiten"><a class="karte" href="#lehrer"><div class="t"><b>${tx('profil.lehreransicht')}</b></div><span class="pfeil">›</span></a>${UEBERGANG.installieren && !NATIV ? `<a class="karte" href="#installieren"><div class="t"><b>${tx('profil.itqan_installieren')}</b></div><span class="pfeil">›</span></a>` : ''}${spendeMoeglich() ? `<button type="button" class="karte" id="spende-oeffnen"><div class="t"><b>${tx('spende.eintrag')}</b></div><span class="pfeil">›</span></button>` : ''}</div></div></details>
    <p class="version-zeile">${tx('profil.itqan', { VERSION })} · <a href="#neu">${tx('allg.was_ist_neu')}</a></p>`;
  app.querySelector('#sichern').onclick = async () => { if (await profilSichern()) profil(); };
  app.querySelector('#spende-oeffnen')?.addEventListener('click', () => spendeFenster(false));
  const diaBlock = app.querySelector('#diagramm-block');
  // Tippen oder Darüberwischen öffnet ein kleines Fenster mit Datum, Punkten und abgeschlossenen Abschnitten über dem Balken; ein Tipp daneben oder auf dasselbe Fenster schließt es
  const diaWerte = () => {
    const huelle = diaBlock.querySelector('.diagramm-huelle'), fl = diaBlock.querySelector('.diagramm'), fenster = diaBlock.querySelector('.dia-fenster'); if (!fl || !fenster) return;
    const balken = [...fl.querySelectorAll(':scope > div')]; let sel = -1, vorher = -1, bewegt = false, druck = false;
    const waehlen = i => {
      sel = i; balken.forEach((b, k) => b.classList.toggle('gewaehlt', k === i));
      if (i < 0) { fenster.hidden = true; fenster.textContent = ''; return; }
      fenster.innerHTML = `<span>${esc(balken[i].dataset.d)}</span><b>${esc(balken[i].dataset.p)}</b>${balken[i].dataset.a ? `<span>${esc(balken[i].dataset.a)}</span>` : ''}`; fenster.hidden = false;
      const hr = huelle.getBoundingClientRect(), br = balken[i].getBoundingClientRect(), fw = fenster.offsetWidth, fh = fenster.offsetHeight;
      const mitte = br.left + br.width / 2 - hr.left, links = Math.max(0, Math.min(hr.width - fw, mitte - fw / 2));
      fenster.style.left = links + 'px'; fenster.style.top = (br.top - hr.top - fh - 10) + 'px'; fenster.style.setProperty('--pfeil', Math.max(12, Math.min(fw - 12, mitte - links)) + 'px');
    };
    const stelle = x => { let k = balken.findIndex(b => { const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right; }); if (k < 0) { let best = 1e9; balken.forEach((b, j) => { const r = b.getBoundingClientRect(), d = Math.abs(x - (r.left + r.width / 2)); if (d < best) { best = d; k = j; } }); } return k; };
    fl.addEventListener('pointerdown', e => { druck = true; bewegt = false; vorher = sel; try { fl.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } waehlen(stelle(e.clientX)); });
    fl.addEventListener('pointermove', e => { if (!druck) return; const k = stelle(e.clientX); if (k !== sel) { bewegt = true; waehlen(k); } });
    fl.addEventListener('pointerup', () => { if (druck && !bewegt && sel === vorher) waehlen(-1); druck = false; });
    fl.addEventListener('pointercancel', () => { druck = false; });
    fenster.addEventListener('click', () => waehlen(-1));
    const aussen = e => { if (!huelle.isConnected) { document.removeEventListener('pointerdown', aussen, true); return; } if (!huelle.contains(e.target)) waehlen(-1); };
    document.addEventListener('pointerdown', aussen, true);
    fl.addEventListener('keydown', e => {
      if (e.key === 'Escape') { waehlen(-1); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const rtl = getComputedStyle(fl).direction === 'rtl', schritt = e.key === 'ArrowRight' ? (rtl ? -1 : 1) : e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0;
      if (!schritt) return;
      e.preventDefault(); waehlen(sel < 0 ? balken.length - 1 : Math.max(0, Math.min(balken.length - 1, sel + schritt)));
    });
  };
  const diaBinden = () => { diaWerte(); diaBlock.querySelector('#diagramm-wechsel').onclick = () => { punkteAnsicht = { tage: 'wochen', wochen: 'monate', monate: 'tage' }[punkteAnsicht]; try { localStorage.setItem('itqan-punkte-ansicht', punkteAnsicht); } catch (e) { /* ohne Speicher geht es auch */ } diaBlock.innerHTML = diagrammHTML(); diaBinden(); diaBlock.querySelector('#diagramm-wechsel').focus(); }; };
  diaBinden();
  app.querySelector('#laden').onclick = profilLaden;
  app.querySelector('#tour-neu').onclick = () => { tourZuruecksetzen(); toast(tx('profil.beim_naechsten_ueben_erscheint_die')); };
  const flk = app.querySelector('#fehler-letzter'); if (flk) flk.onclick = () => Fehler.melden();
  menueZeichen('profil');
}

// ---------- Üben: Zusatzübungen und Nachschlagen ----------
const ZEICHEN = {
  blitz: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg>',
  neu: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/></svg>',
  ziel: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/></svg>',
  flagge: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V4M6 5h11l-2.5 3.5L17 12H6"/></svg>',
  paar: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="11" height="11" rx="2"/><rect x="9" y="9" width="11" height="11" rx="2"/></svg>',
  lupe: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg>',
  strom: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15c2.4 0 3-6 6-6s3.6 6 6 6 3.2-3.2 5.5-6"/><path d="M17.5 6.5h3.5v3.5"/></svg>'
};
function uebungsMenue() {
  navSetzen('uebungen');
  const P = Z.P;
  const schwach = sicher('schwach', () => Z.schwaechste(1)[0] || null, null);
  const fehl = Object.keys(P.fstellen || {}).length;
  const kachel = (href, zeichen, titel, text) => `<a class="kachel" href="${href}"><span class="uebung-zeichen">${ZEICHEN[zeichen]}</span><b>${titel}</b><span class="k">${text}</span></a>`;
  app.innerHTML = `<div class="marke">${tx('allg.ueben')}<small>${tx('uebmenue.unter')}</small></div>
    <a class="uebung-hero" href="#kurz"><span class="uebung-zeichen">${ZEICHEN.blitz}</span><div class="t"><b>${tx('kurz.titel')}</b><span>${tx('kurz.untertitel')}</span></div><span class="pfeil">›</span></a>
    <a class="uebung-hero as-hero" href="#amstueck"><span class="uebung-zeichen">${ZEICHEN.strom}</span><div class="t"><b>${tx('amstueck.titel')}</b><span>${tx('amstueck.untertitel')}</span></div><span class="pfeil" aria-hidden="true">›</span></a>
    <div class="titel-klein">${tx('uebmenue.gezielt')}</div>
    <div class="kacheln">${kachel('#lernen', 'neu', tx('lernen.neu_lernen'), tx('lernen.profil_text'))}${kachel('#fehlerstellen', 'ziel', tx('allg.fehlerstellen'), tx('profil.markierte_stellen_zum_gezielten_ueben', { n: fehl }))}</div>
    ${schwach && D.A[schwach.id] ? `<a class="karte uebung-reihe" href="#ueben/${schwach.id}/frei" style="text-decoration:none;color:inherit"><span class="uebung-zeichen klein">${ZEICHEN.flagge}</span><div class="t"><b>${tx('uebmenue.schwach_titel')}</b><span>${abschnittMarke(D.A[schwach.id])} · ${esc(D.A[schwach.id].titel)}</span></div><span class="pfeil">›</span></a>` : ''}
    <div class="titel-klein">${tx('uebmenue.nachschlagen')}</div>
    <div class="kacheln">${kachel('#aehnlich', 'paar', tx('allg.aehnliche_stellen'), tx('profil.mutasabihat_nachschlagen_vergleichen_und'))}${kachel('#suche', 'lupe', tx('titel.suche'), tx('uebmenue.suche_t'))}</div>`;
  menueZeichen('uebungen');
}

// ---------- Konto und Abgleich ----------
const zeitText = t => t ? new Date(t).toLocaleString(gebiet('datum'), { dateStyle: 'medium', timeStyle: 'short' }) : tx('konto.noch_nie');
function kontoKarte() {
  const st = Ab.status();
  return `<div class="unterseiten" style="margin:10px 0"><a class="karte" href="#konto"><div class="t"><b>${tx('konto.karte_titel')}</b><span>${st.zustand === 'konflikt' ? tx('konto.braucht_entscheidung') : st.zustand === 'fehler' ? tx('konto.stockt') : st.angemeldet ? tx('konto.karte_verbunden', { email: alsHtml(esc(st.email)) }) : tx('konto.karte_text')}</span></div><span class="pfeil">›</span></a></div>`;
}
// Stiller Abgleich im Hintergrund: beim Start, bei Rückkehr in die App und wenn wieder Netz da ist.
// Fremde Einträge werden nur in ruhigen Ansichten eingebaut, nie mitten im Üben.
// Ob eingebaut werden darf, fragt der Abgleich im Augenblick des Einbaus (ansichtRuhig), nicht vor dem Netzaufruf. Was nicht
// eingebaut werden durfte, wartet (status().wartet) und wird nachgeholt, sobald die Ansicht ruhig ist (hinweiseNachholen).
let abgleichZeit = 0, kontoZustand = '';
async function abgleichStill(sofort = false) {
  if (!Z.P || !Ab.status().angemeldet || (!sofort && Date.now() - abgleichZeit < 20000)) return;
  abgleichZeit = Date.now();
  abgleichErgebnis(await Ab.abgleichen({ still: true, darfAufbauen: ansichtRuhig }));
}
// Ergebnis eines stillen Laufs oder des Zeitgeberlaufs: neu zeichnen nur, wenn sich etwas geändert hat, mit Scrolllage und offenen Gruppen
function abgleichErgebnis(r) {
  if (!r) return;
  if (r.neuLaden) { location.reload(); return; }
  if (r.art === 'konto_fehlt') toast(tx('konto.konto_fehlt'), 6000);   // auch im stillen Lauf: das Konto gibt es nicht mehr, die Sitzung ist beendet
  const z = sicher('konto-zustand', () => Ab.status().zustand, ''), anders = z !== kontoZustand; kontoZustand = z;
  if (r.aufgebaut) { themaAnwenden(); neuZeichnen(); }
  else if (anders && ['heute', 'profil'].includes(ansichtName()) && ansichtRuhig()) neuZeichnen();   // Hinweis „braucht deine Entscheidung“ oder „stockt“ kommt oder geht
}
// Ein anderes Fenster hat den Stand geändert (Haken aus zustand.js oder storage-Ereignis); Z.P ist dann schon der neue Stand
function fremdeAenderung(x) {
  setTimeout(() => {
    if (x?.art === 'geloescht' || x?.gliederung || !Z.P) { location.reload(); return; }
    themaAnwenden(); toast(tx('app.anderes_fenster'), 4200);
    if (!inUebung() && !eingabeOffen()) neuZeichnen();   // in der Übung nur der Hinweis: der nächste Abschluss baut auf dem neuen Stand auf
  }, 0);
}
// Tageswechsel bei offener App: jede Ansicht außer der laufenden Übung wird mit dem neuen Tag neu gezeichnet
function tagPruefen() {
  if (!Z.P || !tagStand || Z.heute() === tagStand) return;
  if (inUebung() || ['vergleich', 'fertig', 'start', 'sprachwahl', 'einfuehrung'].includes(ansichtName()) || eingabeOffen()) return;   // wird beim nächsten Anlass nachgeholt
  ganzAltWeg(); neuZeichnen();
}
// Markierungen des Ablaufs „ganzer Abschnitt“ gelten nur am selben Tag: Start und Tageswechsel räumen ältere ab
function ganzAltWeg() {
  try {
    const h = Z.P ? Z.heute() : '';
    for (const k of Object.keys(localStorage)) if (k.startsWith('itqan.ganz.')) { let d = null; try { d = JSON.parse(localStorage.getItem(k))?.d; } catch (e) { d = null; } if (d !== h) localStorage.removeItem(k); }
  } catch (e) { /* ohne Speicher gibt es nichts aufzuräumen */ }
}
const LOESCH_ALTER = 10 * 60 * 1000;   // Konto löschen: älter darf die Anmeldung per Code nicht sein, sonst wird ein neuer verlangt
function kontoSeite() {
  const lauf0 = zeigeNr;
  navSetzen(Z.P ? 'profil' : null);
  let email = '', mitProfil = false;   // mitProfil: beim Konto löschen auch das Profil auf diesem Gerät löschen
  const kontoGeloescht = () => {
    art9Vergessen();
    if (!mitProfil || !Z.P) { toast(tx('konto.geloescht_ok')); return zeichne(); }   // Profil behalten: weiter im Menü, jetzt abgemeldet
    try { Z.schnappschuss('vor dem Löschen'); } catch (e) { fehlerMerken(e, 'konto-profil'); }
    profilEntfernen(); toast(tx('konto.geloescht_mit_profil_ok'));
    location.hash = '#sprachwahl';
  };
  const kopf = `<button class="zurueck" data-ziel="${Z.P ? '#profil' : '#start'}">${zurueckPfeil}${Z.P ? tx('allg.profil') : tx('allg.zurueck')}</button>
    <div class="marke">${tx('konto.titel')}<small>${tx('konto.untertitel')}</small></div>`;
  const meldung = (t, fehler) => { const m = app.querySelector('#k-meldung'); if (m) { m.textContent = t || ''; m.classList.toggle('warnung', !!fehler); } };
  // Bekannte Fehler in klaren Worten; die Meldung selbst landet nur als Text auf der Seite (textContent)
  const klar = t => /stand-ungueltig/.test(String(t)) ? tx('konto.stand_ungueltig') : /eintraege_grenze/.test(String(t)) ? tx('konto.konto_voll') : null;
  const fehlerText = e => e instanceof Ab.NetzFehler ? tx('konto.fehler_netz') : klar(e?.message) || tx('konto.fehler_allg', { text: alsHtml(String(e?.message || e)) });
  const codeFehler = e => { const a = sicher('codefehler', () => Ab.codeFehlerArt(e), ''); return a === 'zu_oft' ? tx('konto.zu_oft') : a === 'netz' ? tx('konto.fehler_netz') : a === 'falsch' ? tx('konto.fehler_code') : fehlerText(e); };
  const lauf = async (knopf, f) => { knopf.disabled = true; try { await f(); } finally { knopf.disabled = false; } };
  const enter = (feld, knopf) => { feld.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); knopf.click(); } }; };

  async function abgleichen(wahl) {
    const hatteProfil = !!Z.P, erstellt0 = Z.P?.erstellt;
    const r = await Ab.abgleichen({ wahl });
    if (Z.P?.erstellt !== erstellt0) Forschung.zuruecksetzen();   // ein anderes Profil vom Konto: das Lernprotokoll des alten endet (wie beim Laden einer Sicherung)
    kontoZustand = sicher('konto-zustand', () => Ab.status().zustand, '');
    if (!ansichtGilt(lauf0)) { if (r.neuLaden) location.reload(); return; }
    if (r.art === 'konflikt') return konflikt(r);
    if (r.neuLaden || (!hatteProfil && Z.P)) { location.hash = '#heute'; location.reload(); return; }
    const fehl = { kein_profil: tx('konto.kein_profil'), abgemeldet: tx('konto.abgemeldet'), konto_fehlt: tx('konto.konto_fehlt'), offline: tx('konto.fehler_netz') }[r.art];
    if (fehl) { toast(fehl); return zeichne(); }
    if (r.art === 'fehler') { toast(klar(r.text) || tx('konto.fehler_allg', { text: alsHtml(String(r.text)) }), 4200); return zeichne(); }
    if (r.art === 'wartet') { toast(tx('konto.status_ok')); return zeichne(); }
    toast({ umzug: tx('konto.umzug_ok'), uebernommen: tx('konto.uebernommen_ok'), ersetzt: tx('konto.ersetzt_ok') }[r.art] || tx('konto.abgeglichen_ok'));
    themaAnwenden(); zeichne();
  }
  // Zwei Stände, die sich nicht mischen lassen: erst der vom Konto, dann (mit zweiter Bestätigung) der von diesem Gerät
  async function konflikt(r) {
    const feld = u => `<div class="ueberblick"><div><span>${tx('profilladen.name')}</span><b>${esc(u.name || tx('profilladen.ohne_namen'))}</b></div><div><span>${tx('profilladen.zuletzt_geuebt')}</span><b>${datumKurz(u.letzterTag)}</b></div><div><span>${tx('profilladen.abschnitte_geuebt')}</span><b>${zahl(u.abschnitte)}</b></div></div>`;
    const nimmKonto = await dialog({ titel: tx('konto.konflikt_titel'), ja: tx('konto.konflikt_nimm_konto'), nein: tx('konto.konflikt_nimm_geraet'),
      html: `<p class="unter">${tx('konto.konflikt_text')}</p><p><b>${tx('konto.konflikt_konto')}</b></p>${feld(r.server)}<p><b>${tx('konto.konflikt_geraet')}</b></p>${feld(r.lokal)}<p class="unter">${tx('konto.konflikt_konto_hinweis')}</p>` });
    if (nimmKonto === null) return;   // Ansicht gewechselt: die Entscheidung bleibt offen und steht als Hinweis auf Heute und im Profil
    if (nimmKonto) return abgleichen('server');
    const ersetzen = await dialog({ titel: tx('konto.ersetzen_titel'), html: `<p class="unter">${tx('konto.ersetzen_text')}</p>`, ja: tx('konto.ersetzen_ja'), gefahr: true });
    if (ersetzen) return abgleichen('lokal');
    zeichne();
  }
  function zeichne(schritt) {
    if (!ansichtGilt(lauf0)) return;   // nach einem Netzaufruf: die Kontoseite ist nicht mehr die aktuelle Ansicht
    const st = Ab.status();
    schritt ??= st.angemeldet ? 'drin' : 'email';
    if (schritt === 'drin') {
      app.innerHTML = kopf + `<div class="abschnitt"><p><b>${tx('konto.angemeldet_als', { email: alsHtml(esc(st.email)) })}</b></p>
        ${st.zustand === 'konflikt' ? `<p class="warnung">${tx('konto.braucht_entscheidung')}</p>` : st.zustand === 'fehler' ? `<p class="warnung">${tx('konto.stockt')}${st.fehler ? `<br><span class="unter">${esc(klar(st.fehler) || String(st.fehler))}</span>` : ''}</p>` : st.verbunden ? `<p class="unter">${st.offen ? tx('konto.status_offen', { n: st.offen }) : tx('konto.status_ok')} · ${tx('konto.zuletzt', { zeit: zeitText(st.letzter) })}</p>` : ''}
        ${st.uhrFalsch ? `<p class="warnung">${tx('konto.uhr_falsch')}</p>` : ''}
        <div class="reihe" style="margin-top:12px"><button class="knopf haupt klein" id="k-jetzt">${st.zustand === 'konflikt' ? tx('konto.jetzt_entscheiden') : tx('konto.jetzt')}</button><button class="knopf leise klein" id="k-export">${tx('konto.exportieren')}</button></div>
        <div class="reihe" style="margin-top:12px"><button class="knopf leise klein" id="k-aus">${tx('konto.abmelden')}</button><button class="knopf leise klein" id="k-loeschen">${tx('konto.loeschen')}</button></div>
        <p class="unter" id="k-meldung" role="status" style="margin-top:10px"></p></div>`;
      app.querySelector('#k-jetzt').onclick = ev => lauf(ev.currentTarget, () => abgleichen());
      app.querySelector('#k-export').onclick = ev => lauf(ev.currentTarget, async () => {
        try { if (await herunterladen(`Itqan-Konto-${Z.heute()}.json`, await Ab.datenExport(), 'application/json') === 'geladen') toast(tx('konto.exportiert')); } catch (e) { meldung(fehlerText(e), true); }
      });
      app.querySelector('#k-aus').onclick = async () => { if (await dialog({ titel: tx('konto.abmelden_titel'), html: `<p class="unter">${tx('konto.abmelden_text')}</p>`, ja: tx('konto.abmelden') })) { await Ab.abmelden(); toast(tx('konto.abgemeldet_ok')); zeichne(); } };
      app.querySelector('#k-loeschen').onclick = async () => {
        const w = await dialog({ titel: tx('konto.loeschen_titel'), html: `<p class="unter">${(Z.P ? tx('konto.loeschen_text') : tx('konto.loeschen_text_ohne_profil'))}</p>`, ja: Z.P ? tx('konto.loeschen_ja') : tx('konto.loeschen'), mehr: Z.P ? tx('konto.loeschen_mit_profil') : '', gefahr: true });
        if (!w) return;
        mitProfil = w === 'mehr';
        try { await Ab.kontoLoeschen({ hoechstAlter: LOESCH_ALTER }); kontoGeloescht(); }
        catch (e) {
          if (!(e instanceof Ab.AnmeldungAltFehler)) return meldung(fehlerText(e), true);
          // Die Anmeldung liegt länger zurück: Vor dem endgültigen Löschen bestätigt ein neuer Code, dass wirklich der Inhaber löscht
          email = st.email;
          try { await Ab.codeSenden(email); } catch (x) { return meldung(codeFehler(x), true); }
          zeichne('loeschcode');
        }
      };
    } else if (schritt === 'loeschcode') {
      app.innerHTML = kopf + `<div class="abschnitt"><p class="unter">${tx('konto.loeschen_code', { email: alsHtml(esc(email)) })}</p>
        <div class="feld" style="margin-top:12px"><input type="text" id="k-code" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="${tx('konto.code')}" aria-label="${tx('konto.code')}"></div>
        <div class="reihe" style="margin-top:12px"><button class="knopf schlecht" id="k-pruefen">${(mitProfil ? tx('konto.loeschen_mit_profil') : tx('konto.loeschen_ja'))}</button><button class="knopf leise klein" id="k-zurueck">${tx('dialog.abbrechen')}</button></div>
        <p class="unter" id="k-meldung" role="alert" style="margin-top:10px"></p></div>`;
      const feld = app.querySelector('#k-code'), knopf = app.querySelector('#k-pruefen'); feld.focus(); enter(feld, knopf);
      app.querySelector('#k-zurueck').onclick = () => zeichne('drin');
      knopf.onclick = () => lauf(knopf, async () => {
        const c = feld.value.replace(/\D/g, ''); if (c.length < 6) return meldung(tx('konto.fehler_code'), true);
        try { await Ab.codePruefen(email, c); } catch (e) { return meldung(codeFehler(e), true); }
        try { await Ab.kontoLoeschen({ hoechstAlter: LOESCH_ALTER }); kontoGeloescht(); } catch (e) { meldung(fehlerText(e), true); }
      });
    } else if (schritt === 'code') {
      app.innerHTML = kopf + `<div class="abschnitt"><p class="unter">${tx('konto.code_gesendet', { email: alsHtml(esc(email)) })}</p>
        <div class="feld" style="margin-top:12px"><input type="text" id="k-code" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="${tx('konto.code')}" aria-label="${tx('konto.code')}"></div>
        <div class="reihe" style="margin-top:12px"><button class="knopf haupt" id="k-pruefen">${tx('konto.anmelden')}</button><button class="knopf leise klein" id="k-zurueck">${tx('konto.andere_adresse')}</button></div>
        <p class="unter" id="k-meldung" role="alert" style="margin-top:10px"></p></div>`;
      const feld = app.querySelector('#k-code'), knopf = app.querySelector('#k-pruefen'); feld.focus(); enter(feld, knopf);
      app.querySelector('#k-zurueck').onclick = () => zeichne('email');
      knopf.onclick = () => lauf(knopf, async () => {
        const c = feld.value.replace(/\D/g, ''); if (c.length < 6) return meldung(tx('konto.fehler_code'), true);
        try { await Ab.codePruefen(email, c); } catch (e) { return meldung(codeFehler(e), true); }
        await abgleichen();
      });
    } else {
      app.innerHTML = kopf + `<div class="abschnitt"><p class="unter">${tx('konto.intro')}</p>
        <div class="feld" style="margin-top:12px"><input type="email" id="k-mail" autocomplete="email" inputmode="email" placeholder="${tx('konto.email')}" aria-label="${tx('konto.email')}" value="${esc(email)}"></div>
        <div class="reihe" style="margin-top:12px"><button class="knopf haupt" id="k-senden">${tx('konto.code_senden')}</button></div>
        <p class="unter" id="k-meldung" role="alert" style="margin-top:10px"></p>
        <p class="unter" style="font-size:.85em">${tx('konto.datenschutz')}<br>${rechtsLinks()}</p></div>`;
      const feld = app.querySelector('#k-mail'), knopf = app.querySelector('#k-senden'); enter(feld, knopf);
      knopf.onclick = () => lauf(knopf, async () => {
        email = feld.value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return meldung(tx('konto.fehler_mail'), true);
        if (await art9Einholen() !== true) return;   // ohne ausdrückliche Einwilligung kein Konto
        try { await Ab.codeSenden(email); } catch (e) { return meldung(sicher('codefehler', () => Ab.codeFehlerArt(e), '') === 'zu_oft' ? tx('konto.zu_oft') : fehlerText(e), true); }
        zeichne('code');
      });
    }
  }
  zeichne();
}

// ---------- Hilfe und Glossar ----------
// ohne Sonderzeichen suchen: „hatma“ findet Ḫatma, „guz“ findet Ǧuzʾ
const schlicht = s => s.normalize('NFD').replace(/[\u0300-\u036f\u02be\u02bf'’]/g, '').toLowerCase();
function hilfeSeite(ziel) {
  navSetzen('profil');
  const kbd = k => `<kbd>${k}</kbd>`;
  app.innerHTML = `<button class="zurueck" data-ziel="#profil">${zurueckPfeil}${tx('allg.profil')}</button>
    <div class="marke">${tx('hilfeseite.hilfe')}<small>${tx('hilfeseite.fragen_begriffe_und_bedienung')}</small></div>
    ${D.modus === 'seite' ? `<div class="hinweisbox">${tx('hilfeseite.ganze_seiten_hinweis')}</div>` : ''}
    <div class="hf-sprung" role="navigation" aria-label="${tx('hilfeseite.auf_dieser_seite')}">${[['fragen', tx('hilfeseite.fragen')], ['glossar', tx('hilfeseite.glossar')], ['lesbar', tx('hilfeseite.lesbarkeit')], ['tasten', tx('hilfeseite.tastatur')]].map(([z, l]) => `<button data-z="${z}">${l}</button>`).join('')}</div>
    <h2 class="titel-klein" id="hf-fragen" tabindex="-1">${tx('hilfeseite.fragen_und_antworten')}</h2>
    <div class="hf-fragen">${fragen().map(x => `<details><summary>${x.f}</summary><p>${x.a}</p></details>`).join('')}</div>
    <h2 class="titel-klein" id="hf-glossar" tabindex="-1">${tx('hilfeseite.glossar')}</h2>
    <div class="hf-suche"><input type="search" id="hf-filter" placeholder="${tx('hilfeseite.begriff_suchen')}" aria-label="${tx('hilfeseite.begriff_im_glossar_suchen')}" autocomplete="off" enterkeyhint="search"></div>
    <dl class="glossar" id="hf-liste">${glossar().map(g => `<div data-s="${esc(schlicht(g.b + ' ' + g.t + ' ' + (g.mehr || '')))}"><dt>${g.b}${g.ar ? `<span lang="ar" dir="rtl">${g.ar}</span>` : ''}</dt><dd>${g.t}${g.mehr ? `<small>${g.mehr}</small>` : ''}</dd></div>`).join('')}</dl>
    <p class="leer verdeckt" id="hf-leer" role="status">${tx('hilfeseite.kein_begriff_gefunden')}</p>
    <h2 class="titel-klein" id="hf-lesbar" tabindex="-1">${tx('hilfeseite.lesbarkeit')}</h2>
    <div class="abschnitt"><p>${tx('hilfeseite.seitengroesse_in_den_einstellungen')}</p>
      <p style="margin-top:10px">${tx('hilfeseite.schriftgroesse_normal_gross_oder_sehr')}</p>
      <p style="margin-top:10px">${tx('hilfeseite.zoomen_mit_zwei_fingern_laesst_sich_jede')}</p>
      <p style="margin-top:10px">${tx('hilfeseite.hell_und_dunkel_beide_erscheinungsbilder')}</p>
      <a class="knopf leise" href="#einstellungen" style="text-decoration:none;margin-top:14px">${tx('hilfeseite.zu_den_einstellungen')}</a></div>
    <h2 class="titel-klein" id="hf-tasten" tabindex="-1">${tx('hilfeseite.tastatur')}</h2>
    <div class="abschnitt"><table class="hf-tasten">${hilfeTasten().map(t => `<tr><td colspan="2"><b>${t.wo}</b></td></tr>` + t.kuerzel.map(([k, was]) => `<tr><th scope="row">${k.map(kbd).join(` ${tx('hilfeseite.oder')} `)}</th><td>${was}</td></tr>`).join('')).join('')}</table></div>
    <h2 class="titel-klein">${tx('hilfeseite.bildschirmleser')}</h2>
    <div class="abschnitt"><p>${tx('hilfeseite.jeder_knopf_hat_einen_namen_jede_auswahl')}</p>
      <p style="margin-top:10px">${tx('hilfeseite.jede_mushaf_seite_gibt_es_auch_als_text')}</p></div>
    <p class="lesbar-probe">${tx('hilfeseite.deine_frage_ist_nicht_dabei_schreib_uns')}</p>`;
  const zu = z => { const el = document.getElementById('hf-' + z); if (!el || !app.contains(el)) return; el.scrollIntoView({ block: 'start', behavior: ruhig() ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); };
  app.querySelector('.hf-sprung').onclick = ev => { const z = ev.target.dataset.z; if (z) zu(z); };
  const filter = app.querySelector('#hf-filter'), eintraege = [...app.querySelectorAll('#hf-liste > div')], leer = app.querySelector('#hf-leer');
  filter.oninput = () => {
    const q = schlicht(filter.value.trim()); let n = 0;
    for (const e of eintraege) { const da = !q || e.dataset.s.includes(q); e.classList.toggle('verdeckt', !da); if (da) n++; }
    leer.classList.toggle('verdeckt', n > 0);
  };
  if (ziel) setTimeout(() => zu(ziel), 60);
}

// ---------- Evidenz und Grenzen (Text und Zahlen: evidenz.js) ----------
async function evidenzSeite() {   // erst bei Bedarf geladen: die Seite gehört nicht zum Startpfad
  const { evidenzHTML } = await import('./evidenz.js');
  navSetzen('profil');
  app.innerHTML = evidenzHTML(zurueckPfeil);
}

// ---------- Ornamente und Meilensteine ----------
const ornBand = x => `<div class="band orn-band">${ornamentSVG(x.s, x.stufe === 'mutqan' ? 4 : 2, 'mini')}<span>${x.stufe === 'mutqan' ? tx('ornband.vergoldet_das_ornament_von_glaenzt_jetzt', { sureName: sureName(x.s) }) : tx('ornband.neues_ornament_ist_ganz_gefestigt', { sureName: sureName(x.s) })} <a href="#ornamente">${tx('ornband.ansehen')}</a></span></div>`;
function ornamentDetail(s) {
  const o = Z.ornamentStand(s), info = ornamentInfo(s), e0 = Z.sureAbschnitte(s)[0];
  const art = s === 1 ? tx('ornamentdetail.umm_al_kitab_eine_grosse_samsa_mit')
    : info.klasse === 1 && info.blaetter === info.ayat ? tx('ornamentdetail.eine_bluete_mit_blaettern_eines_fuer', { ayat: info.ayat }) : KLASSEN_TEXT[info.klasse] + '.';
  const stand = o.stufe >= 4 ? tx('ornamentdetail.vergoldet_die_ganze_sura_ist_mutqan', { a: alsHtml(o.datum ? ` ${tx('ornamentdetail.am', { a: new Date(o.datum).toLocaleDateString(gebiet('datum')) })}` : '') })
    : o.stufe >= 2 ? tx('ornamentdetail.gesammelt_vergoldet_wird_es_wenn_alle', { a: alsHtml(o.erst ? ` ${tx('ornamentdetail.am', { a: new Date(o.erst).toLocaleDateString(gebiet('datum')) })}` : ''), gesamt: o.gesamt, mutqan: o.mutqan })
    : !o.imBereich ? tx('ornamentdetail.diese_sura_liegt_nicht_ganz_in_deinem')
    : tx('ornamentdetail.noch_nicht_gesammelt_von_abschnitten', { gefestigt: o.gefestigt, gesamt: o.gesamt });
  const anteil = o.stufe >= 2 ? o.mutqan / o.gesamt : o.gefestigt / o.gesamt;
  const d = document.createElement('div'); d.className = 'orn-detail';
  d.innerHTML = `<div class="orn-karte" role="dialog" aria-modal="true" aria-label="${tx('ornamentdetail.ornament', { a: alsHtml(esc(sureName(s))) })}">
    <div class="orn-gross">${ornamentSVG(s, o.stufe)}</div>
    <div class="ar" lang="ar">${sureArabisch(s)}</div><h2>${s}. ${esc(sureName(s))}</h2>
    <p class="unter">${art}</p><p>${stand}</p>
    ${o.imBereich && o.stufe < 4 ? `<div class="balken"><div style="width:${(anteil * 100).toFixed(1)}%"></div></div><div class="klein-zeile"><span>${o.stufe >= 2 ? tx('allg.mutqan') : tx('allg.gefestigt')}</span><span>${tx('ornamentdetail.von', { a: o.stufe >= 2 ? o.mutqan : o.gefestigt, gesamt: o.gesamt })}</span></div>` : ''}
    <div class="reihe" style="margin-top:14px">${e0 ? `<a class="knopf leise klein" href="#mushaf/${e0.seiten[0]}/${e0.id}" style="text-decoration:none">${tx('ornamentdetail.im_mushaf')}</a>` : ''}<button class="knopf haupt klein" id="orn-zu">${tx('ornamentdetail.schliessen')}</button></div></div>`;
  document.body.appendChild(d); hintergrundSperren(true);
  // Zurück-Taste und Escape schließen, der Fokus bleibt im Fenster und kehrt danach zur Kachel zurück
  const ende = ueberlagerung(d, grund => { hintergrundSperren(false); if (grund === 'wechsel') { d.remove(); return; } d.classList.add('weg'); setTimeout(() => d.remove(), 250); }, { hinter: [app, nav], fokus: () => d.querySelector('#orn-zu') });
  d.onclick = ev => { if (ev.target === d || ev.target.id === 'orn-zu') ende(); };
}
function ornamenteSeite() {
  navSetzen('profil');
  Z.ornamenteNachtragen();
  const P = Z.P, st = Array.from({ length: 115 }, (_, s) => s ? Z.ornamentStand(s) : null);
  const ges = st.filter(x => x?.stufe >= 2).length, gold = st.filter(x => x?.stufe >= 4).length;
  const ketten = Z.KETTEN_MEILEN.map(n => { const hat = P.meilen.includes('kette-' + n); return `<div class="meilenstein ${hat ? 'hat' : ''}">${lampeKlein}<b>${n}</b><span>${tx('ornamenteseite.tage')}</span></div>`; }).join('');
  let filter = 'alle';
  app.innerHTML = `<button class="zurueck" data-ziel="#profil">${zurueckPfeil}${tx('allg.profil')}</button>
    <div class="marke">${tx('allg.ornamente')}<small>${tx('ornamenteseite.fuer_jede_sura_ein_eigenes_ornament_du')}</small></div>
    <div class="zahlen"><div class="zahl"><b>${ges}</b><span>${tx('ornamenteseite.von_114_gesammelt')}</span></div><div class="zahl"><b>${gold}</b><span>${tx('ornamenteseite.vergoldet')}</span></div><div class="zahl"><b>${P.zyklus.khatma}</b><span>${tx('ornamenteseite.hatmat', { n: P.zyklus.khatma })}</span></div></div>
    <div class="wahl" id="ofilter" style="margin-top:16px"><button data-w="alle" class="an">${tx('ornamenteseite.alle_114')}</button><button data-w="hat">${tx('ornamenteseite.gesammelt')}</button><button data-w="offen">${tx('ornamenteseite.noch_offen')}</button></div>
    <div class="orn-legende" aria-label="${tx('ornamenteseite.groessen_der_ornamente')}">${[[tx('ornamenteseite.unter_1'), tx('ornamenteseite.seite'), 1.5], [tx('ornamenteseite.1_bis_4'), tx('allg.seiten'), 2], [tx('ornamenteseite.5_bis_9'), tx('allg.seiten'), 3], [tx('ornamenteseite.10_bis_20'), tx('allg.seiten'), 4], [tx('ornamenteseite.ueber_20'), tx('allg.seiten'), 6]].map(([t, w, e], i) => `<div><span class="kreis"><i style="--e:${e}"></i></span><b>${i + 1}</b><span>${t}<br>${w}</span></div>`).join('')}</div>
    <p class="orn-legende-text">${tx('ornamenteseite.die_groesse_richtet_sich_nach_der_laenge')}</p>
    <div class="orn-feld" id="og"></div>
    <div class="titel-klein">${tx('ornamenteseite.meilensteine_der_kette')}</div>
    <div class="meilensteine">${ketten}</div>
    <p class="unter" style="margin-top:8px">${tx('ornamenteseite.laengste_kette_tage', { beste: P.kette.beste })} · ${tx('ornamenteseite.hoechster_rang', { n: Z.RAENGE[P.rangBeste?.r ?? 0].n })}</p>`;
  const og = app.querySelector('#og');
  // Größe 1 bis 5 nach der Länge der Sūra, al-Fātiḥah ausnahmsweise 3. Eine Reihe hat 12 Teile:
  // Größe 5 = 6 Teile (zwei je Reihe), 4 = 4, 3 = 3, 2 = 2, 1 = 1,5. Die Reihenfolge des Muṣḥaf bleibt immer erhalten.
  const kachel = s => `<button class="orn-kachel g${s === 1 ? 3 : groesse(s)}${st[s].stufe ? '' : ' offen'}" data-s="${s}" aria-label="${s}. ${esc(sureName(s))}">${ornamentSVG(s, st[s].stufe)}<span><b>${s}</b><i>. ${esc(sureName(s))}</i></span></button>`;
  const zeichnen = () => {
    const liste = Array.from({ length: 114 }, (_, i) => i + 1).filter(s => filter === 'alle' || (filter === 'hat') === (st[s].stufe >= 2));
    if (!liste.length) { og.innerHTML = `<p class="leer">${filter === 'hat' ? tx('ornamenteseite.dein_erstes_ornament_bekommst_du_wenn') : tx('ornamenteseite.alle_114_ornamente_sind_gesammelt')}</p>`; return; }
    // feste Reihen oben: al-Fātiḥah allein in der Mitte, dann die langen Sūren paarweise, al-Anfāl neben at-Taubah
    const reihen = [[1], [2, 3], [4, 5], [6, 7], [8, 9]].map(r => r.filter(s => liste.includes(s))).filter(r => r.length);
    const fest = new Set(reihen.flat());
    og.innerHTML = reihen.map(r => `<div class="orn-reihe">${r.map(kachel).join('')}</div>`).join('')
      + `<div class="orn-reihe">${liste.filter(s => !fest.has(s)).map(kachel).join('')}</div>`;
  };
  zeichnen();
  og.onclick = ev => { const b = ev.target.closest('[data-s]'); if (b) ornamentDetail(+b.dataset.s); };
  app.querySelector('#ofilter').onclick = ev => { const w = ev.target.dataset.w; if (!w) return; filter = w; app.querySelectorAll('#ofilter button').forEach(b => b.classList.toggle('an', b.dataset.w === w)); zeichnen(); };
}

// ---------- Fortschritt (schwächste Abschnitte) ----------
// ---------- Neu lernen: Lernplan in drei Schritten (Ḥifẓ, Ḍabṭ, Itqān), danach in der Wiederholung ----------
const IK = d => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const SCHRITT_ZEICHEN = [IK('<path d="M12 21v-8"/><path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6z"/><path d="M12 15c0-3-2-5-6-5 0 3 2 5 6 5z"/>'), IK('<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>'), IK('<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>')];
// Drei Kreise: erledigte Schritte gefüllt, der nächste mit Ring
function lernSpur(schritte) {
  const n = Z.LERN.schritte;
  return `<span class="spur" role="img" aria-label="${tx('lernen.schritt_stand', { n: Math.min(n, schritte + 1), z: n })}">${SCHRITT_ZEICHEN.map((s, i) => `<i class="${i < schritte ? 'ist' : i === schritte ? 'dran' : ''}">${s}</i>`).join('')}</span>`;
}
function lektionKarte(l) {
  const e = D.A[l.id], namen = [tx('lernen.hifz'), tx('lernen.dabt'), tx('allg.itqan')], n = Z.LERN.schritte;
  return `<a class="karte lektion${l.heute ? ' fertig' : ''}" href="#ueben/${l.id}/lern" style="text-decoration:none;color:inherit">
      <div class="t"><b>${esc(e.titel)}</b><span>${abschnittMarke(e)} · ${bereichText(e)}<br>${tx('lernen.schritt_stand', { n: Math.min(n, l.schritte + 1), z: n })}: ${namen[l.st]}${l.heute ? ` · ${tx('lernen.heute_gezaehlt')} ✓` : ''}${l.offen ? ' · ' + tx('lernen.offene_stellen', { n: l.offen }) : ''}</span></div>${lernSpur(l.schritte)}</a>`;
}
// Satz nach einem Durchgang einer Lektion
function lernMeldung(l) {
  const n = Z.LERN.schritte;
  if (l.ph === 2 && l.vor < n) return tx('lernen.jetzt_pool');
  if (!l.rein) return tx('lernen.nochmal');
  return l.neu ? tx('lernen.schritt_geschafft', { n: l.schritte, z: n }) : tx('lernen.schon_gezaehlt');
}
function lernenSeite(wahlText, ohneSprung = false) {
  const von = herkunft('lernen');
  navSetzen(von === 'uebungen' ? 'uebungen' : 'heute');
  const lekt = Z.lektionen(), gemeistert = Z.lernFertig().length, E = Z.P.einst;
  const wahlSure = typeof wahlText === 'string' && /^s\d+$/.test(wahlText) ? +wahlText.slice(1) : null;   // „s2“: ganze Sūra 2
  const sureIds = wahlSure ? D.A.filter(e => e.von[0] <= wahlSure && e.bis[0] >= wahlSure && Z.lernbar(e.id)).map(e => e.id) : [];
  const wahl = !wahlSure && wahlText != null && Z.lernbar(+wahlText) ? +wahlText : null, vor = sureIds.length ? sureIds[0] : (wahl ?? Z.lernVorschlag());
  const gewaehlt = sureIds.length > 0 || wahl != null, ids = sureIds.length ? sureIds : vor != null ? [vor] : [];
  const namen = [tx('lernen.hifz_voll'), tx('lernen.dabt_voll'), tx('lernen.itqan_voll')], texte = [tx('lernen.hifz_text'), tx('lernen.dabt_text'), tx('lernen.itqan_text')];
  const nurFehlendes = id => Z.lernbar(id);   // nur, was weder in der Wiederholung noch schon im Lernplan ist
  const haken = '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  app.innerHTML = `<button class="zurueck" data-ziel="#${von}">${zurueckPfeil}${von === 'uebungen' ? tx('allg.ueben') : tx('lernen.zurueck')}</button>
    <div class="marke">${tx('lernen.neu_lernen')}<small>${tx('lernen.untertitel')}</small></div>
    <div class="lern-intro"><p>${tx('lernen.intro')}</p>
      <details class="profil-gruppe"${lekt.length ? '' : ' open'}><summary><span><b>${tx('lernen.schritte_titel')}</b></span></summary><div class="profil-inhalt">
        <ol class="lern-schritte">${[0, 1, 2].map(i => `<li><span class="spur"><i class="dran">${SCHRITT_ZEICHEN[i]}</i></span><div><b>${namen[i]}</b><p class="unter">${texte[i]}</p></div></li>`).join('')}</ol>
        <p class="unter">${tx('lernen.pro_tag_regel')}</p></div></details></div>
    <div class="titel-klein">${tx('lernen.hinzufuegen_titel')}</div>
    ${vor == null ? `<p class="unter">${tx('lernen.alles_im_bereich')}</p>` : `<div class="wahl-karte${gewaehlt ? ' gewaehlt' : ''}" id="wahl-karte"><span class="wahl-etikett">${gewaehlt ? tx('lernen.deine_wahl') : tx('lernen.vorschlag_etikett')}</span>${sureIds.length ? `<b>${tx('lernen.ganze_sure_titel', { name: alsHtml(esc(sureName(wahlSure))) })}</b><span class="unter">${tx('lernen.ganze_sure_n', { n: sureIds.length })}</span>` : `<b>${esc(D.A[vor].titel)}</b><span class="unter">${abschnittMarke(D.A[vor])} · ${bereichText(D.A[vor])}</span>`}<i class="wahl-haken">${haken}</i></div>
      <div class="reihe" style="margin-top:10px"><button class="knopf haupt klein" id="l-beginn">${tx('lernen.beginnen')}</button></div>
      <p class="unter" style="margin:14px 0 8px">${tx('lernen.anderer')}</p>${stellenWahl(0, false, nurFehlendes, true)}
      <p class="unter" style="margin-top:12px">${tx('lernen.groesse_hinweis')}</p>`}
    <div class="titel-klein">${tx('lernen.pro_tag_titel')}</div>
    <div class="abschnitt" style="margin-top:0"><p class="unter">${tx('lernen.pro_tag_text')}</p>
      <div class="zaehler"><button id="lpt-minus" aria-label="${tx('start.weniger')}">−</button><b id="lpt" aria-live="polite">${Z.lernProTag()}</b><button id="lpt-plus" aria-label="${tx('start.mehr')}">+</button></div>
      ${lekt.length > Z.lernProTag() ? `<p class="unter" style="text-align:center;margin-top:6px">${tx('lernen.weitere_warten', { n: lekt.length - Z.lernProTag() })}</p>` : ''}
      <p class="unter" style="margin-top:10px">${tx('lernen.tempo_text')}</p></div>
    ${gemeistert ? `<p class="unter" style="margin-top:12px">${tx('lernen.gemeistert', { n: gemeistert })}</p>` : ''}
    ${lekt.length ? `<div class="titel-klein">${tx('lernen.dein_plan')}</div>${lekt.map(l => `${lektionKarte(l)}<div class="klein-zeile" style="justify-content:flex-end;gap:14px;margin:-4px 0 10px">${l.offen ? `<a class="textlink" href="#ueben/${l.id}/stelle/${l.stellen[0]}">${tx('lernen.stellen_ueben')}</a>` : ''}<button class="textlink" data-ab="${l.id}">${tx('lernen.abbrechen')}</button></div>`).join('')}` : ''}`;
  app.querySelectorAll('[data-ab]').forEach(b => b.onclick = async () => {
    const id = +b.dataset.ab;
    if (await dialog({ titel: tx('lernen.abbrechen_titel'), html: `<p>${tx('lernen.abbrechen_text', { titel: alsHtml(esc(D.A[id].titel)) })}</p>`, ja: tx('lernen.abbrechen'), gefahr: true })) { Z.lernAbbrechen(id); toast(tx('lernen.abgebrochen')); lernenSeite(null, true); }
  });
  const lb = app.querySelector('#l-beginn'); if (lb) lb.onclick = () => { let n = 0; for (const id of ids) if (Z.lernBeginnen(id)) n++; if (n) { toast(tx('lernen.hinzugefuegt')); lernenSeite(null, true); } };
  const lpt = d => { E.lernProTag = Math.max(1, Math.min(5, Z.lernProTag() + d)); Z.speichern(); lernenSeite(null, true); };
  app.querySelector('#lpt-minus').onclick = () => lpt(-1); app.querySelector('#lpt-plus').onclick = () => lpt(1);
  if (app.querySelector('#wahl-sure')) {
    stellenWahlBinden(nurFehlendes, true);
    const sa = app.querySelector('#wahl-abschnitt');
    sa.onchange = () => { if (sa.value === '') return; if (/^s\d+$/.test(sa.value) || Z.lernbar(+sa.value)) lernenSeite(sa.value, true); else toast(tx('lernen.nicht_lernbar')); };
  }
  if (!ohneSprung) window.scrollTo(0, 0);
  else if (gewaehlt) app.querySelector('#wahl-karte')?.scrollIntoView({ block: 'center' });   // nach der Wahl bleibt man bei der Auswahl
}
function fortschrittSeite() {
  navSetzen('profil');
  const schwach = Z.schwaechste(25);
  app.innerHTML = `<button class="zurueck" data-ziel="#profil">${zurueckPfeil}${tx('allg.profil')}</button>
    <div class="marke">${tx('allg.fortschritt')}<small>${tx('fortschrittseite.die_abschnitte_in_denen_du_dich_am')}</small></div>
    <div style="margin-top:16px">${schwach.length ? schwach.map(({ id, k }) => `<a class="karte" href="#ueben/${id}/frei" style="text-decoration:none;color:inherit"><div class="t"><b>${esc(D.A[id].titel)}</b><span>${abschnittMarke(D.A[id])} · ${tx('fortschrittseite.fehler_in_durchgaengen', { fe: k.fe, n: k.n, a: alsHtml(k.kon ? ` · ${tx('fortschrittseite.kommt_wieder')}` : '') })}</span></div>${stufePunkte(k.st)}</a>`).join('') : `<p class="leer">${tx('fortschrittseite.noch_keine_daten_nach_den_ersten_tagen')}</p>`}</div>`;
}

// ---------- Rückblick: eine Woche oder ein Monat als Bild zum Aufheben und Teilen ----------
let rbLauf = 0, rbAdresse = '';
async function rueckblickSeite(art, versatz) {
  navSetzen('profil');
  const P = Z.P, lauf = ++rbLauf;
  // ohne Angabe: die laufende Woche, und wenn in ihr noch nichts geübt wurde, die Woche davor
  if (!art) { const jetzt = Z.rueckblick('woche', 0); location.replace(`#rueckblick/woche/${jetzt.leer && jetzt.frueher && !Z.rueckblick('woche', 1).leer ? 1 : 0}`); return; }
  art = art === 'monat' ? 'monat' : 'woche';
  const v = Math.max(0, Math.min(art === 'monat' ? 13 : 57, parseInt(versatz) || 0)), R = Z.rueckblick(art, v);
  const wort = art === 'monat' ? [tx('rueckblickseite.dieser_monat'), tx('rueckblickseite.letzter_monat'), tx('rueckblickseite.vor_monaten', { v })] : [tx('rueckblickseite.diese_woche'), tx('rueckblickseite.letzte_woche'), tx('rueckblickseite.vor_wochen', { v })];
  const einheit = art === 'monat' ? tx('rueckblickseite.monat') : tx('rueckblickseite.woche');
  let mitName = !!P.name && P.einst.rbName !== false, blob = null;
  const name = () => mitName ? P.name : '';
  // ob dieses Gerät Bilder an andere Apps weitergeben kann (iPhone, Android)
  let kannTeilen = false;
  try { kannTeilen = istTouch() && !!navigator.canShare?.({ files: [new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' })] }); } catch (e) {}
  const worte = () => RB.beschreibung(R, name());
  app.innerHTML = `<button class="zurueck" data-ziel="#profil">${zurueckPfeil}${tx('allg.profil')}</button>
    <div class="marke">${tx('allg.rueckblick')}<small>${tx('rueckblickseite.eine_woche_oder_ein_monat_als_bild_zum')}</small></div>
    <div class="wahl" id="rb-art" style="margin-top:16px" role="group" aria-label="${tx('rueckblickseite.zeitraum')}"><button data-w="woche" class="${art === 'woche' ? 'an' : ''}" aria-pressed="${art === 'woche'}">${tx('rueckblickseite.woche')}</button><button data-w="monat" class="${art === 'monat' ? 'an' : ''}" aria-pressed="${art === 'monat'}">${tx('rueckblickseite.monat')}</button></div>
    <div class="rb-zeit"><button class="rb-pfeil" id="rb-vor" aria-label="${tx('rueckblickseite.davor', { einheit })}"${R.frueher ? '' : ' disabled'}>‹</button>
      <div class="mitte" aria-live="polite"><b>${RB.zeitraumTitel(R)}</b><span>${wort[Math.min(v, 2)]}${R.laufend && !R.leer ? ` · ${tx('rueckblickseite.laeuft_noch')}` : ''}</span></div>
      <button class="rb-pfeil" id="rb-nach" aria-label="${tx('rueckblickseite.danach', { einheit })}"${v ? '' : ' disabled'}>›</button></div>
    ${R.leer ? `<p class="leer rb-leer">${tx('rueckblickseite.in_hast_du_geuebt', { a: alsHtml(art === 'monat' ? tx('rueckblickseite.diesem_monat') : tx('rueckblickseite.dieser_woche')), b: alsHtml(R.laufend ? tx('rueckblickseite.noch_nicht') : tx('rueckblickseite.nicht')), c: alsHtml(R.frueher ? ` ${tx('rueckblickseite.mit_dem_pfeil_links_kommst_du_zu_davor', { a: alsHtml(art === 'monat' ? tx('rueckblickseite.m_monat') : tx('rueckblickseite.r_woche')) })}` : '') })}</p>` : `
    <div class="rb-bild"><img id="rb-img" alt="${esc(worte().join(' '))}"></div>
    <div class="reihe" style="margin-top:14px">${kannTeilen ? `<button class="knopf haupt" id="rb-teilen" disabled>${tx('rueckblickseite.teilen')}</button>` : ''}<button class="knopf ${kannTeilen ? 'leise' : 'haupt'}" id="rb-speichern" disabled>${tx('rueckblickseite.bild_speichern')}</button></div>
    ${P.name ? `<label class="haken rb-name"><input type="checkbox" id="rb-name"${mitName ? ' checked' : ''}> ${tx('rueckblickseite.mein_name_steht_auf_dem_bild')}</label>` : ''}
    <div class="titel-klein">${tx('rueckblickseite.in_worten')}</div>
    <ul class="rb-worte" id="rb-worte">${worte().slice(1).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    <p class="unter" style="margin-top:12px">${tx('rueckblickseite.das_bild_entsteht_auf_deinem_geraet_es')}</p>`}`;
  const zu = (a, n) => location.replace(`#rueckblick/${a}/${n}`);
  app.querySelector('#rb-art').onclick = ev => { const b = ev.target.closest('button'); if (b && b.dataset.w !== art) zu(b.dataset.w, 0); };
  app.querySelector('#rb-vor').onclick = () => zu(art, v + 1);
  app.querySelector('#rb-nach').onclick = () => zu(art, v - 1);
  if (R.leer) return;
  const img = app.querySelector('#rb-img'), knoepfe = app.querySelectorAll('#rb-teilen, #rb-speichern');
  // Das Bild wird fertig gezeichnet, bevor jemand auf „Teilen“ tippt: das iPhone erlaubt das Teilen nur direkt im Tipp.
  async function malen() {
    knoepfe.forEach(k => k.disabled = true);
    await RB.schriftenBereit(RB.zeitraumTitel(R) + worte().join(' '));
    const fertig = await new Promise(res => RB.zeichnen(document.createElement('canvas'), R, RB.farbenLesen(), name()).toBlob(res, 'image/png'));
    if (lauf !== rbLauf || !img.isConnected || !fertig) return;
    blob = fertig;
    if (rbAdresse) URL.revokeObjectURL(rbAdresse);
    img.src = rbAdresse = URL.createObjectURL(blob); img.alt = worte().join(' ');
    knoepfe.forEach(k => k.disabled = false);
  }
  const speichern = async () => { if (await herunterladen(RB.dateiName(R, name()), blob, 'image/png') === 'geladen') toast(geraet() === 'pc' ? tx('rueckblickseite.das_bild_liegt_bei_deinen_downloads') : tx('rueckblickseite.bild_gespeichert')); };
  app.querySelector('#rb-speichern').onclick = () => { if (blob) speichern(); };
  const teilen = app.querySelector('#rb-teilen');
  if (teilen) teilen.onclick = async () => {
    if (!blob) return;
    try { await navigator.share({ files: [new File([blob], RB.dateiName(R, name()), { type: 'image/png' })], title: `${tx('allg.itqan')} · ${tx('allg.rueckblick')}` }); }
    catch (e) { if (e.name !== 'AbortError') speichern(); }   // Teilen nicht möglich: das Bild wenigstens speichern
  };
  const haken = app.querySelector('#rb-name');
  if (haken) haken.onchange = () => {
    mitName = haken.checked; P.einst.rbName = mitName; Z.speichern();
    malen();
  };
  await malen();
}

// ---------- Auswertung: Fehlerarten, Sūren, Quote, Zeit ----------
const dauerText = sek => sek == null ? '·' : sek < 60 ? tx('dauertext.s', { sek: Math.round(sek) }) : sek < 3600 ? tx('dauertext.min', { a: Math.floor(sek / 60), b: String(Math.floor(sek % 60)).padStart(2, '0') }) : tx('dauertext.h', { a: Math.floor(sek / 3600), b: String(Math.floor(sek % 3600 / 60)).padStart(2, '0') });
function auswertungSeite() {
  navSetzen('profil');
  const a = Z.auswertung(30);
  const zeile = (name, wert, max, rechts, klasse = '') => `<div class="aw-zeile ${klasse}"><span>${name}</span><div class="aw-balken"><i style="width:${max ? (100 * wert / max).toFixed(1) : 0}%"></i></div><b>${rechts}</b></div>`;
  const maxArt = Math.max(1, ...a.arten.map(x => x.n), a.ohneArt);
  const mitArt = a.arten.reduce((s, x) => s + x.n, 0);
  const schwach = a.suren.filter(x => x.sicher < x.ayat).slice(0, 10);
  const wo = a.wochen;
  app.innerHTML = `<button class="zurueck" data-ziel="#profil">${zurueckPfeil}${tx('allg.profil')}</button>
    <div class="marke">${tx('allg.auswertung')}<small>${tx('auswertungseite.wo_du_sicher_bist_und_wo_es_noch_hakt')}</small></div>
    <div class="titel-klein">${tx('auswertungseite.quote')}</div>
    <div class="zahlen"><div class="zahl"><b>${a.quoteGeprueft == null ? '·' : prozent(Math.floor(a.quoteGeprueft))}</b><span>${tx('auswertungseite.der_geprueften_ayat_sicher')}</span></div>
      <div class="zahl"><b>${zahl(a.geprueft)}</b><span>${tx('auswertungseite.ayat_geprueft')}</span></div>
      <div class="zahl"><b>${prozent(Math.floor(a.quote))}</b><span>${tx('auswertungseite.des_ganzen_bereichs_sicher')}</span></div></div>
    <div class="diagramm aw-wochen">${wo.map(w => `<div class="${w.quote == null ? 'leer' : ''}" style="height:${w.quote == null ? 3 : Math.max(4, (w.quote - 50) * 2)}%" title="${tx('auswertungseite.woche_bis', { bis: w.bis, a: alsHtml(w.quote == null ? tx('auswertungseite.nicht_geuebt') : tx('auswertungseite.sicher', { quote: Math.round(w.quote) })) })}"></div>`).join('')}</div>
    <div class="klein-zeile"><span>${tx('auswertungseite.vor_8_wochen')}</span><span>${tx('auswertungseite.diese_woche')}</span></div>
    <p class="unter" style="margin-top:6px">${tx('auswertungseite.anteil_der_ayat_ohne_fehler_und_ohne')}${(() => { const z = wo.filter(w => w.quote != null); return z.length ? ` ${tx('auswertungseite.diese_woche_2', { a: alsHtml(z.at(-1) === wo.at(-1) ? prozent(Math.floor(wo.at(-1).quote)) : tx('auswertungseite.noch_nicht_geuebt')) })}` : ''; })()}</p>
    <div class="titel-klein">${tx('auswertungseite.fehlerarten')}</div>
    ${mitArt + a.ohneArt ? `<div class="aw-liste">${a.arten.map(x => zeile(x.name, x.n, maxArt, x.n)).join('')}${a.ohneArt ? zeile(tx('auswertungseite.ohne_angabe'), a.ohneArt, maxArt, a.ohneArt, 'leise') : ''}</div>
      <p class="unter" style="margin-top:8px">${tx('auswertungseite.gezaehlt_wird_jede_aya_bei_der_du_nach')} ${(() => { const top = [...a.arten].sort((x, y) => y.n - x.n)[0]; return top.n ? tx('auswertungseite.am_haeufigsten', { name: top.name, a: Z.FEHLERARTEN_TEXT[top.art] }) : ''; })()}</p>`
      : `<p class="leer">${tx('auswertungseite.noch_keine_fehler_gezaehlt_waehle_nach')}</p>`}
    <div class="titel-klein">${tx('auswertungseite.suren_mit_fehlern')}</div>
    ${schwach.length ? `<div class="aw-liste">${schwach.map(x => zeile(`${x.s}. ${esc(sureName(x.s))}`, x.quote, 100, `${x.sicher}/${x.ayat}`)).join('')}</div>
      <p class="unter" style="margin-top:8px">${tx('auswertungseite.sichere_ayat_von_allen_geprueften_der')}</p>`
      : `<p class="leer">${a.geprueft ? tx('auswertungseite.im_letzten_durchgang_war_jede_gepruefte') : tx('auswertungseite.nach_den_ersten_abschnitten_siehst_du')}</p>`}
    <div class="titel-klein">${tx('auswertungseite.zeit')} · ${tx('auswertungseite.letzte_30_tage')}</div>
    ${a.zeit.abschnitte ? `<div class="zahlen"><div class="zahl"><b>${dauerText(a.zeit.jeAbschnitt)}</b><span>${tx('auswertungseite.je_abschnitt')}</span></div><div class="zahl"><b>${dauerText(a.zeit.jeAya)}</b><span>${tx('auswertungseite.je_aya')}</span></div><div class="zahl"><b>${dauerText(a.zeit.summe)}</b><span>${tx('auswertungseite.insgesamt')}</span></div></div>
      ${a.zeit.langsam.length ? `<p class="unter" style="margin:14px 0 8px">${tx('auswertungseite.am_laengsten_gebraucht_gemessen_an_der')}</p>${a.zeit.langsam.map(x => `<a class="karte" href="#ueben/${x.id}/frei" style="text-decoration:none;color:inherit"><div class="t"><b>${esc(D.A[x.id].titel)}</b><span>${abschnittMarke(D.A[x.id])} · ${tx('allg.zeilen', { zeilen: D.A[x.id].zeilen })} · ${dauerText(x.z)}</span></div><span class="pfeil">›</span></a>`).join('')}` : ''}
      <p class="unter" style="margin-top:8px">${tx('auswertungseite.gemessen_wird_nur_solange_die_uebung_auf')}</p>`
      : `<p class="leer">${tx('auswertungseite.seit_version_1_6_misst_itqan_beim_ueben')}</p>`}`;
}

// ---------- Suche ohne Vokale ----------
const lupe = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>';
const ARABISCH = 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي ء ة ى'.split(' ');
const stelleText = vi => `${sureName(D.V[vi][0])} ${D.V[vi][0]}:${D.V[vi][1]}`;
const seiteVon = vi => D.W.get(vi + '.0')?.[0] || D.V[vi][3];
const abschnittVon = vi => D.A.find(e => vi >= e.v[0] && vi <= e.v[1]);
// Āya in Uthmani-Schrift, markierte Wörter hervorgehoben oder verdeckt
function ayaText(t, vi, { mark = new Set(), zu = new Set(), klasse = 'treffer-wort' } = {}) {
  return `<span class="uthmani">${t.u[vi].map((w, i) => zu.has(i) ? `<span class="wort-zu" data-i="${i}" data-t="${esc(w)}"></span>` : mark.has(i) ? `<mark class="${klasse}">${esc(w)}</mark>` : esc(w)).join(' ')} <span class="aya-nr">${D.V[vi][1].toLocaleString('ar-EG')}</span></span>`;
}
async function sucheSeite(qText = '') {
  const lauf0 = zeigeNr;
  navSetzen('mushaf');
  const start = decodeURIComponent(qText || '');
  app.innerHTML = `<button class="zurueck" data-zurueck="#mushaf">${zurueckPfeil}${tx('allg.mushaf')}</button>
    <div class="marke">${tx('sucheseite.suche')}<small>${tx('sucheseite.im_ganzen_quran_ohne_vokale_eine_stelle')}</small></div>
    <div class="suchfeld"><input id="q" type="search" dir="rtl" lang="ar" autocomplete="off" spellcheck="false" placeholder="مثلا: الحي القيوم" value="${esc(start)}" aria-label="${tx('sucheseite.suchbegriff')}">
      <button class="seitenlage" id="tast" aria-label="${tx('sucheseite.arabische_buchstaben_einblenden')}" aria-expanded="false">ا ب</button></div>
    <div class="tastatur verdeckt" id="tastatur" dir="rtl">${ARABISCH.map(b => `<button data-b="${b}">${b}</button>`).join('')}<button data-b=" " class="breit">${tx('sucheseite.leerzeichen')}</button><button data-b="⌫" aria-label="${tx('allg.loeschen')}">⌫</button></div>
    <p class="unter such-stand" id="stand"></p><div id="treffer"></div>
    <p class="quelle">${tx('sucheseite.text_quran_com_uthmani_und_gewoehnliche')}</p>`;
  const q = app.querySelector('#q'), stand = app.querySelector('#stand'), liste = app.querySelector('#treffer'), tast = app.querySelector('#tastatur');
  let t = null;
  try { stand.textContent = tx('sucheseite.text_wird_geladen'); t = await S.textLaden(); stand.textContent = ''; }
  catch (e) { stand.textContent = tx('sucheseite.der_text_liess_sich_nicht_laden_bitte'); return; }
  if (!ansichtGilt(lauf0)) return;
  let gezeigt = 0, ergebnis = null, lauf = 0;
  const karte = x => { const e = abschnittVon(x.vi); return `<a class="treffer" href="#mushaf/${seiteVon(x.vi)}${e ? '/' + e.id : ''}"><span class="treffer-ort">${stelleText(x.vi)} · ${tx('sucheseite.s', { vi: seiteVon(x.vi) })}</span>${ayaText(t, x.vi, { mark: x.woerter })}</a>`; };
  const mehr = () => {
    const neu = ergebnis.liste.slice(gezeigt, gezeigt + 40); gezeigt += neu.length;
    liste.querySelector('#mehr-treffer')?.remove();
    liste.insertAdjacentHTML('beforeend', neu.map(karte).join('') + (gezeigt < ergebnis.liste.length ? `<button class="knopf leise" id="mehr-treffer" style="margin-top:12px">${tx('sucheseite.weitere_zeigen', { a: Math.min(40, ergebnis.liste.length - gezeigt) })}</button>` : ''));
    const m = liste.querySelector('#mehr-treffer'); if (m) m.onclick = mehr;
  };
  const suchen = async () => {
    const nr = ++lauf, text = q.value;
    history.replaceState(null, '', '#suche' + (text.trim() ? '/' + encodeURIComponent(text.trim()) : ''));
    if (!text.trim()) { stand.textContent = ''; liste.innerHTML = ''; return; }
    const r = await S.suchen(text); if (nr !== lauf) return;
    ergebnis = r; gezeigt = 0; liste.innerHTML = '';
    if (r.zuKurz) { stand.textContent = tx('sucheseite.mindestens_zwei_buchstaben'); return; }
    if (r.stelle != null) { stand.innerHTML = tx('sucheseite.stelle_gefunden'); mehr(); return; }
    stand.innerHTML = r.liste.length ? tx('sucheseite.fundstellen_in_ayat', { anzahl: zahl(r.anzahl), n: r.anzahl, length: zahl(r.liste.length), n2: r.liste.length }) : tx('sucheseite.keine_treffer_pruefe_die_schreibweise');
    if (r.liste.length) mehr();
  };
  let warte = null;
  q.oninput = () => { clearTimeout(warte); warte = setTimeout(suchen, 220); };
  app.querySelector('#tast').onclick = ev => { const auf = tast.classList.toggle('verdeckt'); ev.currentTarget.setAttribute('aria-expanded', String(!auf)); };
  tast.onclick = ev => {
    const b = ev.target.closest('[data-b]')?.dataset.b; if (b == null) return;
    q.value = b === '⌫' ? q.value.slice(0, -1) : q.value + b; q.oninput();
  };
  if (start) suchen(); else if (!istTouch()) q.focus();
}

// ---------- Ähnliche Stellen (Mutašābihāt): nachschlagen, vergleichen, unterscheiden ----------
function vonAbschnitt(vi) { const e = abschnittVon(vi); return e ? e.id : -1; }
// Stand der Nachschlageseite: bleibt beim Wechsel in den Muṣḥaf, zu einer Gruppe oder zum Unterscheiden erhalten
const NA = { tab: 'f', q: '', sure: 0, bereich: 'mein', art: '', was: '', wo: '', gr: '', sort: 'mushaf', zahl: 20, filterAuf: false, y: null };
const NA_SEITE = 20;
const mitAr = s => esc(s).replace(/[؀-ۿ]+(?:[\s…]+[؀-ۿ]+)*/g, m => `<bdi class="ah-arw" lang="ar">${m}</bdi>`);
const mushafOrt = vi => `#mushaf/${seiteVon(vi)}${abschnittVon(vi) ? '/' + abschnittVon(vi).id : ''}`;
// teil: 'f' = Gruppen ähnlicher Verse, 't' = Reihenfolge-Fälle; mit key nur diese eine Gruppe oder dieser eine Fall
async function aehnlichSeite(teil, key) {
  const lauf = zeigeNr;
  navSetzen('uebungen');
  app.innerHTML = `<div class="lade">${tx('aehnlichseite.aehnliche_stellen_werden_geladen')}</div>`;
  let A, t;
  try { [A, t] = await Promise.all([NL.laden(), S.textLaden()]); } catch (e) { if (ansichtGilt(lauf)) app.innerHTML = `<p class="leer">${tx('aehnlichseite.die_liste_liess_sich_nicht_laden_bitte')}</p>`; return; }
  if (!ansichtGilt(lauf)) return;
  const P = Z.P;
  // Āyāt mit „Verwechslung“ bei den Fehlerstellen: ihre Gruppen stehen oben
  const verw = new Set(Object.entries(P.fstellen || {}).filter(([, f]) => f.t?.verwechslung).map(([k]) => +k.split('.')[0]));
  const imB = vi => Z.imBereich(vonAbschnitt(vi));
  let a = NL.anfrage();
  const tr = vi => a.aktiv && NL.trifft(vi, a, t);

  // ----- Bausteine -----
  const text = (vi, klasse, nr = true) => `<div class="vk-text" dir="rtl"><span class="uthmani">${t.u[vi].map((w, j) => { const c = klasse(j); return c ? `<mark class="${c}">${esc(w)}</mark>` : esc(w); }).join(' ')}${nr ? ` <span class="aya-nr">${D.V[vi][1].toLocaleString('ar-EG')}</span>` : ''}</span></div>`;
  const danach = vi => { const d = NL.danach(t, vi); return `<span>${tx('aehnlichseite.danach')}</span>${d ? `<span class="ah-ar" lang="ar" dir="rtl">${esc(d)}</span>` : `<i>${tx('aehnlichseite.ende_der_sura')}</i>`}`; };
  const kopf = vi => `<div class="vk-kopf${tr(vi) ? ' ah-treffer' : ''}">${tx('aehnlichseite.s', { a: alsHtml(esc(sureName(D.V[vi][0]))), vi: NL.stelleKurz(vi), vi3: mushafOrt(vi), vi4: seiteVon(vi) })}</div>`;
  const stellenKurz = s => { const l = [...s].sort((x, y) => x - y); return l.length <= 3 ? l.map(NL.stelleKurz).join(' · ') : `${NL.stelleKurz(l[0])} · ${tx('aehnlichseite.und_weitere', { stelleKurz: NL.stelleKurz(l[1]), a: l.length - 2 })}`; };
  const verweisF = k => `<a class="ah-verweis" href="#aehnlich/f/${k}">${stellenKurz(A.FK[k].s)}</a>`;
  const verweisT = k => `<a class="ah-verweis" href="#aehnlich/t/${k}"><bdi class="ah-ar" lang="ar">${esc(A.TK[k].ta)}</bdi> ⇄ <bdi class="ah-ar" lang="ar">${esc(A.TK[k].tb)}</bdi></a>`;
  const variante = (v, art) => {
    const d = new Set(v.d), n = v.g.length, vi = v.g[0], mark = j => art !== 'gleich' && d.has(j) ? 'anders' : '';
    if (n === 1) return `<div class="ah-stelle">${kopf(vi)}${text(vi, mark)}<div class="ah-danach">${danach(vi)}</div></div>`;
    return `<div class="ah-stelle"><div class="vk-kopf">${tx('aehnlichseite.stellen_mit_diesem_wortlaut', { n })}</div>${text(vi, mark, false)}
      <ul class="ah-orte${n > 7 ? ' zu' : ''}">${v.g.map(x => `<li${tr(x) ? ' class="ah-treffer"' : ''}><a href="${mushafOrt(x)}">${NL.stelleKurz(x)}</a><span class="sn">${esc(sureName(D.V[x][0]))}</span>${danach(x)}</li>`).join('')}</ul>
      ${n > 7 ? `<button class="ah-mehr" data-auf>${tx('aehnlichseite.alle_stellen_zeigen', { n })}</button>` : ''}</div>`;
  };
  const familie = f => {
    const n = f.s.length, w = f.v.length, z = [];
    if (f.vor) z.push(`<div><span>${tx('aehnlichseite.davor_steht_meist_die_gruppe')}</span>${f.vor.map(([k]) => verweisF(k)).join('')}</div>`);
    if (f.nach) z.push(`<div><span>${tx('aehnlichseite.darauf_folgt_meist_die_gruppe')}</span>${f.nach.map(([k]) => verweisF(k)).join('')}</div>`);
    if (f.auch) z.push(`<div><span>${tx('aehnlichseite.eine_stelle_steht_auch_in_der_gruppe')}</span>${f.auch.map(verweisF).join('')}</div>`);
    if (f.verw) z.push(`<div><span>${tx('aehnlichseite.verwandte_gruppe')}</span>${f.verw.map(verweisF).join('')}</div>`);
    if (f.t) z.push(`<div><span>${tx('aehnlichseite.als_reihenfolge_fall')}</span>${f.t.filter(k => A.TK[k]).map(verweisT).join('')}</div>`);
    if (f.paare.length) z.push(`<div><span>${tx('aehnlichseite.unterscheiden_ueben')}</span>${f.paare.map(p => { const st = P.mutash?.[p.key]; return `<a class="ah-verweis ueben" href="#vergleich/${p.key}/ueben">${tx('aehnlichseite.und', { stelleKurz: NL.stelleKurz(p.a), stelleKurz2: NL.stelleKurz(p.b) })}${st ? `<small>${st.ok}/${st.n}</small>` : ''}</a>`; }).join('')}</div>`);
    return `<article class="ah-karte" id="${f.k}">
      <div class="ah-kopf"><span class="ah-art ${f.art}">${NL.ART[f.art]}</span><span class="ah-nr">${tx('aehnlichseite.stellen', { n, a: alsHtml(w > 1 ? tx('aehnlichseite.wortlaute', { w }) : '') })}</span>${f.s.some(vi => verw.has(vi)) ? `<span class="marke-art fehler">${tx('aehnlichseite.verwechslung')}</span>` : ''}</div>
      ${f.was.length ? `<div class="ah-marken">${f.was.map(x => `<span>${mitAr(NL.WAS[x])}</span>`).join('')}</div>` : ''}
      <p class="ah-merk">${NL.merksatz(f)}</p>
      ${f.v.map(x => variante(x, f.art)).join('')}
      ${z.length ? `<div class="ah-verweise">${z.join('')}</div>` : ''}</article>`;
  };
  const chips = (x, seite) => {
    const l = x[seite], zu = l.length > 14;
    return `<div class="ah-chips${zu ? ' zu' : ''}">${l.map((o, i) => `<button class="ah-chip${tr(o[0]) ? ' ah-treffer' : ''}" data-k="${x.k}" data-o="${seite}${i}" title="${esc(sureName(D.V[o[0]][0]))}" aria-pressed="false">${NL.stelleKurz(o[0])}</button>`).join('')}${zu ? `<button class="ah-mehr" data-auf>${tx('aehnlichseite.alle_zeigen', { n: l.length })}</button>` : ''}</div>`;
  };
  const fall = x => {
    const na = x.ab.length, nb = x.ba.length, { satz, regel } = NL.fallSatz(x);
    return `<div class="ah-fall" id="${x.k}">
      <div class="ah-gegen"><div class="ah-folge eins"><div class="uthmani" lang="ar">${esc(x.ta)}</div><div class="anz">${tx('aehnlichseite.stellen_2', { na, a: alsHtml(regel ? ` · ${tx('aehnlichseite.die_regel')}` : '') })}</div></div>
        <div class="ah-tausch" aria-hidden="true">⇄</div>
        <div class="ah-folge zwei"><div class="uthmani" lang="ar">${esc(x.tb)}</div><div class="anz">${tx('aehnlichseite.stellen_3', { nb, a: alsHtml(regel ? (tx('aehnlichseite.die_ausnahmen', { n: nb })) : '') })}</div></div></div>
      <div class="ah-balken" aria-hidden="true"><i style="width:${(100 * na / (na + nb)).toFixed(1)}%"></i><i></i></div>
      <p class="ah-merk">${esc(satz)}</p>
      <div class="ah-spalten"><div class="eins">${chips(x, 'ab')}</div><div class="zwei">${chips(x, 'ba')}</div></div>
      <div class="ah-ayat"></div>
      ${x.f.some(k => A.FK[k]) ? `<div class="ah-verweise"><div><span>${tx('aehnlichseite.als_gruppe_aehnlicher_verse')}</span>${x.f.filter(k => A.FK[k]).map(verweisF).join('')}</div></div>` : ''}</div>`;
  };
  const ayaBlock = (x, o) => `<div class="ah-stelle" data-aya="${o[0]}">${kopf(o[0])}${text(o[0], NL.markFuer(x, o))}<div class="ah-danach">${danach(o[0])}</div></div>`;
  const fallKarte = (gr, l) => `<article class="ah-karte">${gr.titel ? `<h3>${mitAr(gr.titel)}</h3>` : ''}${gr.notiz ? `<p class="ah-merk">${mitAr(gr.notiz)}</p>` : ''}${l.map(fall).join('')}</article>`;
  // Tippen innerhalb der Karten: Stellen aufklappen, Āya eines Reihenfolge-Falls ein- und ausblenden
  const kartenKlick = b => {
    if ('auf' in b.dataset) { b.previousElementSibling?.classList.remove('zu'); b.parentElement.classList.remove('zu'); b.remove(); return true; }
    if (b.classList.contains('ah-chip')) {
      const x = A.TK[b.dataset.k], o = x[b.dataset.o.slice(0, 2)][+b.dataset.o.slice(2)];
      const ort = b.closest('.ah-fall').querySelector('.ah-ayat'), da = ort.querySelector(`[data-aya="${o[0]}"]`);
      if (da) da.remove(); else ort.insertAdjacentHTML('beforeend', ayaBlock(x, o));
      b.classList.toggle('an', !da); b.setAttribute('aria-pressed', String(!da));
      return true;
    }
    return false;
  };

  // ----- eine einzelne Gruppe oder ein einzelner Fall -----
  if (key) {
    const f = teil === 'f' ? A.FK[key] : null, x = teil === 't' ? A.TK[key] : null;
    if (!f && !x) { location.replace('#aehnlich'); return; }
    const th = x && A.t[x.thema], gr = x && th.gruppen.find(g => g.faelle.includes(x));
    app.innerHTML = `<button class="zurueck" data-zurueck="#aehnlich">${zurueckPfeil}${tx('allg.zurueck')}</button>
      <div class="marke">${f ? tx('aehnlichseite.aehnliche_verse') : tx('aehnlichseite.reihenfolge')}<small>${f ? tx('aehnlichseite.eine_gruppe_aehnlicher_verse_markiert') : `${mitAr(th.thema)}${tx('aehnlichseite.tippe_auf_eine_stelle_um_die_aya_zu')}`}</small></div>
      <div id="ah" class="ah-stapel">${f ? familie(f) : fallKarte(gr, [x])}</div>
      <a class="knopf leise" href="#aehnlich/${teil}" style="text-decoration:none;margin-top:16px">${f ? tx('aehnlichseite.alle_gruppen_zeigen') : tx('aehnlichseite.alle_reihenfolge_faelle_zeigen')}</a>`;
    app.querySelector('#ah').onclick = ev => { const b = ev.target.closest('button'); if (b) kartenKlick(b); };
    return;
  }

  // ----- Nachschlagen: Suche, zwei Bereiche -----
  if (teil === 'f' || teil === 't') NA.tab = teil;
  const begrenzt = !!P.einst.bereich;
  const wahlen = (feld, l) => `<select data-feld="${feld}" aria-label="${esc(l[0][1])}">${l.map(([w, n]) => `<option value="${w}"${String(NA[feld]) === String(w) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  app.innerHTML = `<button class="zurueck" data-ziel="#uebungen">${zurueckPfeil}${tx('allg.ueben')}</button>
    <div class="marke">${tx('allg.aehnliche_stellen')}<small>${tx('aehnlichseite.mutasabihat_zum_nachschlagen_gruppen', { n: A.f.length, stellen: A.stellen, n2: A.faelle.length })}</small></div>
    <div class="suchfeld"><input id="q" class="ah-q" type="search" dir="auto" autocomplete="off" spellcheck="false" placeholder="${tx('aehnlichseite.2_48_sura_oder_woerter')}" value="${esc(NA.q)}" aria-label="${tx('aehnlichseite.stelle_sura_oder_arabische_woerter')}">
      <button class="seitenlage" id="tast" aria-label="${tx('aehnlichseite.arabische_buchstaben_einblenden')}" aria-expanded="false">ا ب</button></div>
    <div class="tastatur verdeckt" id="tastatur" dir="rtl">${ARABISCH.map(b => `<button data-b="${b}">${b}</button>`).join('')}<button data-b=" " class="breit">${tx('aehnlichseite.leerzeichen')}</button><button data-b="⌫" aria-label="${tx('allg.loeschen')}">⌫</button></div>
    <div class="ah-zeile">${wahlen('sure', [[0, tx('aehnlichseite.alle_suren')], ...A.suren.map(([s, n]) => [s, `${s} · ${sureName(s)} (${n})`])])}
      ${begrenzt ? `<div class="wahl" id="abereich"><button data-w="mein">${tx('aehnlichseite.dein_bereich')}</button><button data-w="alle">${tx('aehnlichseite.alle')}</button></div>` : ''}</div>
    <div class="ah-reiter" role="group"><button data-tab="f">${tx('aehnlichseite.aehnliche_verse')}<small id="anz-f"></small></button><button data-tab="t">${tx('aehnlichseite.reihenfolge')}<small id="anz-t"></small></button></div>
    <div id="ah"></div>`;
  const feld = app.querySelector('#ah'), q = app.querySelector('#q'), tast = app.querySelector('#tastatur');
  const zeichnen = () => {
    a = NL.anfrage(NA.q, NA.sure);
    const nur = begrenzt && NA.bereich === 'mein' ? imB : null;
    const fl = NL.familienListe(A, t, a, { art: NA.art, was: NA.was, wo: NA.wo, gr: NA.gr, sort: NA.sort, nur, zuerst: verw });
    const tl = NL.faelleListe(A, t, a, nur);
    // Zähler an den Reitern: Treffer der Suche, ohne die übrigen Filter
    const fz = NL.familienListe(A, t, a, { nur }).length, tz = tl.length;
    app.querySelector('#anz-f').textContent = fz; app.querySelector('#anz-t').textContent = tz;
    app.querySelectorAll('.ah-reiter button').forEach(b => { b.classList.toggle('an', b.dataset.tab === NA.tab); b.setAttribute('aria-pressed', String(b.dataset.tab === NA.tab)); });
    app.querySelectorAll('#abereich button').forEach(b => b.classList.toggle('an', b.dataset.w === NA.bereich));
    const wonach = a.vi != null ? (a.vi >= 0 ? NL.stelleKurz(a.vi) : tx('aehnlichseite.dieser_stelle')) : a.text ? tx('aehnlichseite.diesen_woertern') : tx('aehnlichseite.dieser_auswahl');
    // außerhalb des eigenen Bereichs gäbe es Treffer: darauf hinweisen
    const draussen = n => nur && n ? ` ${tx('aehnlichseite.ausserhalb_deines_bereichs', { n })} <button class="ah-verweis" data-alle>${tx('aehnlichseite.alle_zeigen_3')}</button>` : '';
    if (NA.tab === 'f') {
      const st = new Set(fl.flatMap(e => e.f.s)).size, rest = fl.length - NA.zahl, oben = fl.filter(e => e.oben).length;
      const gefiltert = NA.art || NA.was || NA.wo || NA.gr;
      feld.innerHTML = `<div class="wahl vier" id="f-art">${[['', tx('aehnlichseite.alle')], ...Object.entries(NL.ART)].map(([w, n]) => `<button data-w="${w}"${NA.art === w ? ' class="an"' : ''}>${n}</button>`).join('')}</div>
        <details class="ah-filter"${NA.filterAuf ? ' open' : ''}><summary>${tx('aehnlichseite.weitere_filter', { a: alsHtml(NA.was || NA.wo || NA.gr || NA.sort !== 'mushaf' ? ` · ${tx('aehnlichseite.aktiv')}` : '') })}</summary><div class="ah-wahlen">
          ${wahlen('was', [['', tx('aehnlichseite.jeder_unterschied')], ...Object.entries(NL.WAS).map(([k, n]) => [k, `${n} (${A.f.filter(f => f.was.includes(k)).length})`])])}
          ${wahlen('wo', [['', tx('aehnlichseite.an_jeder_stelle_der_aya')], ...Object.entries(NL.WO).map(([k, n]) => [k, tx('aehnlichseite.unterschied', { n })])])}
          ${wahlen('gr', [['', tx('aehnlichseite.jede_groesse')], ['2', tx('aehnlichseite.paare')], ['3', tx('aehnlichseite.3_bis_5_stellen')], ['6', tx('aehnlichseite.6_und_mehr_stellen')]])}
          ${wahlen('sort', [['mushaf', tx('aehnlichseite.reihenfolge_des_mushaf')], ['gross', tx('aehnlichseite.groesste_gruppen_zuerst')]])}</div></details>
        <p class="unter ah-klein"><mark class="ah-probe anders">${tx('aehnlichseite.unterlegt')}</mark> ${tx('aehnlichseite.ist_was_ein_wortlaut_anders_hat_als_die')}</p>
        ${fl.length ? `<p class="unter ah-klein" aria-live="polite">${tx('aehnlichseite.gruppen_mit_stellen', { n: fl.length, st, a: alsHtml(oben ? ` ${tx('aehnlichseite.gruppen_mit_einer_stelle_die_du_als')}` : '') })}</p>
          <div class="ah-stapel">${fl.slice(0, NA.zahl).map(e => familie(e.f)).join('')}</div>
          ${rest > 0 ? `<button class="knopf leise" id="f-mehr" style="margin-top:14px">${tx('aehnlichseite.weitere_zeigen_noch', { NA_SEITE: Math.min(NA_SEITE, rest), rest })}</button>` : ''}`
        : `<p class="leer" style="margin-top:16px" aria-live="polite">${tx('aehnlichseite.ist_keine_gruppe_aehnlicher_verse', { a: alsHtml(gefiltert ? tx('aehnlichseite.mit_diesen_filtern') : tx('aehnlichseite.zu', { wonach: alsHtml(esc(wonach)) })), b: alsHtml(nur ? ` ${tx('aehnlichseite.in_deinem_bereich')}` : '') })}${draussen(NL.familienListe(A, t, a, { art: NA.art, was: NA.was, wo: NA.wo, gr: NA.gr }).length)}${tz ? ` ${tx('aehnlichseite.im_bereich_reihenfolge_gibt_es_dazu', { tz })} <button class="ah-verweis" data-tab="t">${tx('aehnlichseite.zeigen')}</button>` : ''}</p>`}`;
    } else {
      const drin = new Set(tl.map(x => x.k)), teile = [], nav = [];
      A.t.forEach((th, ti) => {
        const karten = th.gruppen.map(gr => { const l = gr.faelle.filter(x => drin.has(x.k)); return l.length ? fallKarte(gr, l) : ''; }).filter(Boolean);
        if (!karten.length) return;
        const n = th.gruppen.reduce((s, gr) => s + gr.faelle.filter(x => drin.has(x.k)).length, 0);
        nav.push(`<button class="ah-verweis" data-thema="${ti}">${mitAr(th.thema)}<small>${n}</small></button>`);
        teile.push(`<section class="ah-thema" id="thema-${ti}"><div><h2>${mitAr(th.thema)}</h2><p class="unter ah-klein">${mitAr(th.hinweis)}</p></div>${karten.join('')}</section>`);
      });
      feld.innerHTML = `<p class="unter ah-klein">${tx('aehnlichseite.dieselben_woerter_in_zwei_reihenfolgen')} <mark class="ah-probe kern">${tx('aehnlichseite.umrandet')}</mark> ${tx('aehnlichseite.sind_die_woerter_die_den_platz_tauschen')}</p>
        ${teile.length ? `<div class="ah-themen">${nav.join('')}</div>${a.aktiv ? `<p class="unter ah-klein" aria-live="polite">${tx('aehnlichseite.faelle_zu', { tz, wonach: alsHtml(esc(wonach)) })}</p>` : ''}${teile.join('')}`
        : `<p class="leer" style="margin-top:16px" aria-live="polite">${tx('aehnlichseite.zu_ist_kein_reihenfolge_fall_verzeichnet', { wonach: alsHtml(esc(wonach)), a: alsHtml(nur ? ` ${tx('aehnlichseite.in_deinem_bereich')}` : '') })}${draussen(NL.faelleListe(A, t, a).length)}${fz ? ` ${tx('aehnlichseite.im_bereich_aehnliche_verse_gibt_es_dazu', { fz })} <button class="ah-verweis" data-tab="f">${tx('aehnlichseite.zeigen')}</button>` : ''}</p>`}`;
    }
  };
  const neu = () => { NA.zahl = NA_SEITE; zeichnen(); };
  const reiter = tab => { NA.tab = tab; history.replaceState(null, '', '#aehnlich/' + tab); vorherigeAnsicht = location.hash; zeichnen(); };
  let warte = null;
  q.oninput = () => { clearTimeout(warte); warte = setTimeout(() => { NA.q = q.value; neu(); }, 200); };
  app.querySelector('#tast').onclick = ev => { const zu = tast.classList.toggle('verdeckt'); ev.currentTarget.setAttribute('aria-expanded', String(!zu)); };
  tast.onclick = ev => { const b = ev.target.closest('[data-b]')?.dataset.b; if (b == null) return; q.value = b === '⌫' ? q.value.slice(0, -1) : q.value + b; q.oninput(); };
  app.querySelector('.ah-zeile select').onchange = ev => { NA.sure = +ev.target.value; neu(); };
  app.querySelector('#abereich')?.addEventListener('click', ev => { const w = ev.target.dataset.w; if (w) { NA.bereich = w; neu(); } });
  app.querySelector('.ah-reiter').onclick = ev => { const b = ev.target.closest('[data-tab]'); if (b) reiter(b.dataset.tab); };
  feld.onchange = ev => { const f = ev.target.dataset.feld; if (f) { NA[f] = ev.target.value; neu(); } };
  feld.addEventListener('toggle', ev => { if (ev.target.matches?.('.ah-filter')) NA.filterAuf = ev.target.open; }, true);
  feld.onclick = ev => {
    // vor dem Wechsel zu einer Gruppe, in den Muṣḥaf oder zum Unterscheiden die Stelle in der Liste merken
    if (ev.target.closest('a[href]')) { NA.y = window.scrollY; return; }
    const b = ev.target.closest('button'); if (!b || kartenKlick(b)) return;
    if (b.id === 'f-mehr') { NA.zahl += NA_SEITE; zeichnen(); }
    else if (b.closest('#f-art')) { NA.art = b.dataset.w; neu(); }
    else if (b.dataset.tab) reiter(b.dataset.tab);
    else if ('alle' in b.dataset) { NA.bereich = 'alle'; neu(); }
    else if (b.dataset.thema) feld.querySelector('#thema-' + b.dataset.thema)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  zeichnen();
  if (NA.y != null) { const y = NA.y; NA.y = null; window.scrollTo(0, y); }
}
async function vergleichSeite(key, modus) {
  const lauf = zeigeNr;
  navSetzen(null);
  app.innerHTML = `<div class="lade">${tx('vergleichseite.wird_geladen')}</div>`;
  let x, t;
  try { [x, t] = await Promise.all([S.paar(key), S.textLaden()]); } catch (e) { if (ansichtGilt(lauf)) app.innerHTML = `<p class="leer">${tx('vergleichseite.die_stellen_liessen_sich_nicht_laden')}</p>`; return; }
  if (!ansichtGilt(lauf)) return;
  if (!x) { location.replace('#aehnlich'); return; }
  const ueben = modus === 'ueben';
  let offen = !ueben;
  const stelleKarte = (vi, ab) => `<div class="vergleich-karte"><div class="vk-kopf">${tx('vergleichseite.s', { a: alsHtml(esc(sureName(D.V[vi][0]))), b: D.V[vi][0], c: D.V[vi][1], vi: seiteVon(vi), d: abschnittVon(vi) ? '/' + abschnittVon(vi).id : '' })}</div>
    <div class="vk-text" dir="rtl">${ayaText(t, vi, offen ? { mark: new Set(ab), klasse: 'anders' } : { zu: new Set(ab) })}</div></div>`;
  const st = Z.P.mutash?.[key];
  const zeichnen = () => {
    app.innerHTML = `<button class="zurueck" data-ziel="#aehnlich">${zurueckPfeil}${tx('allg.aehnliche_stellen')}</button>
      <div class="marke">${ueben ? tx('vergleichseite.unterscheiden') : tx('vergleichseite.vergleich')}<small>${ueben ? (offen ? tx('vergleichseite.hast_du_beide_stellen_richtig') : tx('vergleichseite.rezitiere_beide_stellen_verdeckt_sind')) : tx('vergleichseite.gleich_markiert_sind_die_woerter_in', { s: x.s })}</small></div>
      ${stelleKarte(x.a, x.da)}${stelleKarte(x.b, x.db)}
      ${st ? `<p class="unter" style="margin-top:6px">${tx('vergleichseite.bisher_von_mal_richtig_unterschieden', { ok: st.ok, n: st.n })}</p>` : ''}
      <div class="reihe" style="margin-top:14px" id="vk-knoepfe">${!ueben ? `<a class="knopf haupt" href="#vergleich/${key}/ueben" style="text-decoration:none">${tx('vergleichseite.unterscheiden_ueben')}</a>`
        : !offen ? `<button class="knopf haupt" id="vk-auf">${tx('vergleichseite.aufdecken')}</button>`
        : `<button class="knopf schlecht" id="vk-f">${tx('vergleichseite.verwechselt')}</button><button class="knopf gut" id="vk-r">${tx('vergleichseite.beide_richtig')}</button>`}</div>`;
    const auf = app.querySelector('#vk-auf'); if (auf) auf.onclick = () => { offen = true; zeichnen(); };
    const bew = ok => { Z.unterscheidenMerken(key, ok); const kb = ok ? Z.kurzBuchen('zwillinge', 1) : { punkte: 0 }; toast((ok ? tx('vergleichseite.gut_unterschieden') : tx('vergleichseite.gemerkt_vergleiche_die_markierten')) + (kb.punkte ? ` +${kb.punkte}` : '')); naechstes(); };
    const r = app.querySelector('#vk-r'); if (r) r.onclick = () => bew(true);
    const f = app.querySelector('#vk-f'); if (f) f.onclick = () => bew(false);
  };
  // nach der Bewertung: zurück zum Vergleich mit dem Ergebnis und dem Weg zum nächsten Paar im eigenen Bereich
  const naechstes = async () => {
    const paare = await S.paareLaden(), mein = y => Z.imBereich(vonAbschnitt(y.a)) || Z.imBereich(vonAbschnitt(y.b));
    if (!ansichtGilt(lauf) || !app.querySelector('#vk-knoepfe')) return;
    const l = paare.filter(mein), i = l.findIndex(y => y.key === key), n = l[(i + 1) % l.length];
    app.querySelector('#vk-knoepfe').innerHTML = `<a class="knopf leise" href="#vergleich/${key}" style="text-decoration:none">${tx('vergleichseite.noch_einmal_ansehen')}</a>${n && n.key !== key ? `<a class="knopf haupt" href="#vergleich/${n.key}/ueben" style="text-decoration:none">${tx('vergleichseite.naechstes_paar')}</a>` : ''}`;
  };
  zeichnen();
}

// ---------- Fehlerstellen ----------
function fehlerstellenSeite() {
  navSetzen('uebungen');
  const fl = Z.fehlerstellenListe(500);
  for (const f of fl) for (const d of [-1, 0, 1]) { const w = D.W.get(f.vi + '.' + (f.i + d)); if (w) schrift(w[3]); }
  const wortBild = k => { const [vi, i] = k.split('.').map(Number); return wortHTML(vi, i); };
  const abschnittVon = vi => D.A.find(e => vi >= e.v[0] && vi <= e.v[1]);
  app.innerHTML = `<button class="zurueck" data-ziel="#uebungen">${zurueckPfeil}${tx('allg.ueben')}</button>
    <div class="marke">${tx('allg.fehlerstellen')}<small>${tx('fehlerstellenseite.die_woerter_bei_denen_du_dich_vertan')}</small></div>
    <div style="margin-top:16px">${fl.length ? fl.map(f => {
      const w = D.W.get(f.s); if (!w) return '';
      const arten = Object.entries(f.t).sort((a, b) => b[1] - a[1]).map(([x]) => Z.FEHLERARTEN.find(y => y[0] === x)?.[1]).filter(Boolean).join(komma());
      const ab = abschnittVon(f.vi), gut = f.gut || 0;
      return `<div class="fs-karte" data-vi="${f.vi}"><a class="wortbild" href="#mushaf/${w[0]}" aria-label="${tx('fehlerstellenseite.im_mushaf_zeigen')}"><span class="nb">${wortBild(f.vi + '.' + (f.i - 1))}</span>${wortBild(f.s)}<span class="nb">${wortBild(f.vi + '.' + (f.i + 1))}</span></a>
        <div class="fs-unten"><div class="t"><b>${sureName(D.V[f.vi][0])} ${D.V[f.vi][0]}:${D.V[f.vi][1]}</b><span>${tx('fehlerstellenseite.vertan', { n: f.n, a: arten ? ' · ' + arten : '' })}</span>
          <span class="fs-fort" title="${tx('fehlerstellenseite.richtig_in_folge')}">${Array.from({ length: Z.STELLE_ZIEL }, (_, k) => `<i class="${k < gut ? 'an' : ''}"></i>`).join('')}</span></div>
          ${ab ? `<a class="knopf haupt klein" href="#ueben/${ab.id}/stelle/${f.vi}" style="width:auto;text-decoration:none">${tx('allg.ueben')}</a>` : ''}</div></div>`;
    }).join('') : `<p class="leer">${tx('fehlerstellenseite.wenn_du_nach_fehler_auf_das_wort_tippst')}</p>`}</div>`;
  schriftAbgleichen(app).catch(() => {});
  // ähnliche Stellen nachtragen, sobald die Liste geladen ist
  // Paar: zum Vergleich. Größere Gruppe, wortgleiche Stelle oder Reihenfolge-Fall: zum Nachschlagen
  Promise.all([NL.laden(), S.paareLaden()]).then(([A, paare]) => app.querySelectorAll('.fs-karte[data-vi]').forEach(k => {
    const vi = +k.dataset.vi, bei = A.vonVi.get(vi), f = bei?.f.length ? A.FK[bei.f[0]] : null, p = paare.find(x => x.a === vi || x.b === vi);
    const zeile = (ziel, text) => k.querySelector('.t')?.insertAdjacentHTML('beforeend', `<a class="fs-aehnlich" href="${ziel}">${text}</a>`);
    if (f && f.s.length > 2) zeile(`#aehnlich/f/${f.k}`, `${tx('fehlerstellenseite.eine_von_aehnlichen_stellen', { n: f.s.length })} · ${tx('fehlerstellenseite.nachschlagen')}`);
    else if (p) { const ander = p.a === vi ? p.b : p.a; zeile(`#vergleich/${p.key}`, `${tx('fehlerstellenseite.aehnlich_wie', { ander: NL.stelleKurz(ander) })} · ${tx('fehlerstellenseite.vergleichen')}`); }
    else if (f) { const ander = f.s.find(x => x !== vi); zeile(`#aehnlich/f/${f.k}`, `${f.art === 'gleich' ? tx('fehlerstellenseite.gleicher_wortlaut_wie') : tx('fehlerstellenseite.aehnlich_wie_2')} ${NL.stelleKurz(ander)} · ${tx('fehlerstellenseite.nachschlagen')}`); }
    if (bei?.t.length) zeile(`#aehnlich/t/${bei.t[0]}`, `${tx('fehlerstellenseite.woerter_in_anderer_reihenfolge_an')} · ${tx('fehlerstellenseite.nachschlagen')}`);
  })).catch(() => {});
}

// ---------- Einstellungen ----------
const TAGE = [tx('tage.montag'), tx('tage.dienstag'), tx('tage.mittwoch'), tx('tage.donnerstag'), tx('tage.freitag'), tx('tage.samstag'), tx('tage.sonntag')];
// Pause: bis zu 30 Tage ohne Wird
function pauseHTML() {
  const p = Z.pauseJetzt(), kuenftig = (Z.P.pausen || []).find(x => x.von > Z.heute());
  if (p || kuenftig) { const x = p || kuenftig; return `<p class="unter">${tx('pausehtml.bis_die_kette_wartet', { a: alsHtml(p ? tx('pausehtml.deine_pause_laeuft') : tx('pausehtml.deine_pause_beginnt_am_und_laeuft', { von: tagLang(x.von) })), bis: tagLang(x.bis) })}</p><button class="knopf leise" id="pause-ende" style="margin-top:10px">${tx('pausehtml.pause_beenden')}</button>`; }
  return `<p class="unter">${tx('pausehtml.fuer_reisen_krankheit_oder_volle_wochen', { PAUSE_MAX: Z.PAUSE_MAX })}</p>
    <label class="auswahl" style="margin-top:10px"><span>${tx('pausehtml.dauer')}</span><select id="pause-tage">${optionen([3, 7, 10, 14, 21, 30], 7, x => `${x} ${tx('pausehtml.tage')}`)}</select></label>
    <button class="knopf leise" id="pause-los" style="margin-top:10px">${tx('pausehtml.pause_beginnen')}</button>`;
}
function pauseBinden() {
  const los = app.querySelector('#pause-los'), ende = app.querySelector('#pause-ende');
  if (los) los.onclick = async () => {
    const n = +app.querySelector('#pause-tage').value, t = Z.P.tage[Z.heute()];
    const ab = t && !t.ruhe && t.fertig.length ? Z.plusTage(Z.heute(), 1) : Z.heute();
    if (!await dialog({ titel: tx('pausebinden.pause_beginnen_2'), html: `<p>${tx('pausebinden.tage_ohne_wird_bis_du_kannst_sie', { n, a: alsHtml(ab === Z.heute() ? tx('pausebinden.ab_heute') : tx('pausebinden.ab_morgen')), tagLang: tagLang(Z.plusTage(ab, n - 1)) })}</p>`, ja: tx('pausebinden.pause_beginnen') })) return;
    Z.pauseBeginnen(n); erinnerungNeuPlanen(); toast(tx('pausebinden.pause_eingetragen')); einstellungen();
  };
  if (ende) ende.onclick = () => { Z.pauseBeenden(); erinnerungNeuPlanen(); toast(tx('pausebinden.die_pause_ist_beendet')); einstellungen(); };
}
const optionen = (werte, wahl, text = x => x) => werte.map(x => `<option value="${x}"${x === wahl ? ' selected' : ''}>${text(x)}</option>`).join('');
// Hinweis unter den Abschnitten pro Tag: Dauer eines Durchlaufs und Empfehlung für das gewählte Gebiet
function pensumInfo() {
  durchlaufSetzen(!!Z.P?.einst.bereich);   // der Hinweis baut sich auch nach einer neuen Auswahl neu auf, ohne Wechsel der Adresse: Ḫatma nur bei allen 30 Aǧzāʾ, sonst Durchlauf
  const em = Z.pensumEmpfehlung(), proTag = Z.P.einst.pensum.reduce((a, b) => a + b, 0) / 7;
  // Dauer nach dem Lernmodell als Spanne: von fehlerfrei bis zu dem Fall, dass viel Fälliges dazwischenkommt
  const sp = sicher('spanne', () => Z.khatmaSpanne(), null) || { von: Z.tageProKhatma(), bis: 0 };
  return `${sp.bis > sp.von ? tx('einstellungen.hatma_spanne', { von: sp.von, bis: sp.bis }) : tx('einstellungen.eine_hatma_dauert_damit_etwa_tage', { tageProKhatma: sp.von })}<br>${tx('einstellungen.empfehlung_1', { n: em.N, min: em.minimal, gold: em.ideal })} ${sp.bis > sp.von ? tx('einstellungen.empfehlung_2') : ''}`;
}
let einstVerlassen = null;
function einstellungen() {
  navSetzen('profil');
  const P = Z.P, E = P.einst;
  // Wählbar ist jede freigegebene Sprache, dazu die gerade geladene (so kommt man aus einer Probesprache zurück)
  const sprachen = SPRACHEN.filter(s => s.frei || s.code === gebiet('code'));
  const sel = E.auswahl ? ausBereiche(E.auswahl) : E.bereich ? ausAbschnitten(E.bereich) : alles();
  const bis = n => Array.from({ length: Math.max(30, n) }, (_, i) => i + 1);
  const gleich = () => E.pensum.every(x => x === E.pensum[0]);
  const [hh, mm] = (E.erinnerung || '05:30').split(':').map(Number);
  const minuten = [...new Set([...Array.from({ length: 12 }, (_, i) => i * 5), mm])].sort((a, b) => a - b);
  const zwei = x => String(x).padStart(2, '0');
  const ANKER = { fajr: tx('einstellungen.anker_fajr'), zuhr: tx('einstellungen.anker_zuhr'), asr: tx('einstellungen.anker_asr'), maghrib: tx('einstellungen.anker_maghrib'), isha: tx('einstellungen.anker_isha'), schlaf: tx('einstellungen.anker_schlaf') };
  app.innerHTML = `<button class="zurueck" data-ziel="#profil">${zurueckPfeil}${tx('allg.profil')}</button>
    <div class="marke">${tx('allg.einstellungen')}</div>
    <div class="abschnitt"><h3>${tx('einstellungen.name')}</h3><div class="feld"><input type="text" id="name" aria-label="${tx('einstellungen.name')}" autocomplete="given-name" value="${esc(P.name)}"></div></div>
    <div class="abschnitt"><h3>${tx('einstellungen.erscheinungsbild')}</h3><div class="wahl" id="thema">${[['hell', tx('einstellungen.hell')], ['dunkel', tx('einstellungen.dunkel')], ['auto', tx('einstellungen.wie_geraet')]].map(([w, l]) => `<button data-w="${w}" class="${E.thema === w ? 'an' : ''}">${l}</button>`).join('')}</div></div>
    ${sprachen.length > 1 ? `<div class="abschnitt"><h3>${tx('einstellungen.sprache')}</h3><div class="wahl" id="sprache">${sprachen.map(s => `<button data-w="${s.code}" lang="${s.code}" class="${s.code === gebiet('code') ? 'an' : ''}">${s.name}</button>`).join('')}</div></div>` : ''}
    <div class="abschnitt"><h3>${tx('einstellungen.druckausgabe_des_mushaf')}</h3>
      <div class="wahl" id="ausgabe" style="margin-top:10px">${[['v1', tx('einstellungen.druck_1405')], ['v2', tx('einstellungen.druck_1421')]].map(([w, l]) => `<button data-w="${w}" class="${(E.ausgabe || 'v2') === w ? 'an' : ''}">${l}</button>`).join('')}</div>
      <p class="unter" style="margin-top:8px">${tx('einstellungen.beide_madani_drucke_mit_ihren_eigenen')}</p>
    </div>
    <div class="abschnitt"><h3>${tx('einstellungen.was_du_wiederholst')}</h3><div id="auswahl"></div><div class="hinweisbox verdeckt" id="heute-frage" role="status"></div></div>
    <div class="abschnitt"><h3>${tx('einstellungen.laenge_der_abschnitte')}</h3>${modusWahl(E.modus || 'fort', true, true)}</div>
    <div class="abschnitt" id="pensum-block"><h3>${tx('einstellungen.abschnitte_pro_tag')}</h3><p class="unter">${tx('einstellungen.fuer_alle_tage_gleich_oder_pro_wochentag')}</p>
      <div class="auswahl stark"><span>${tx('einstellungen.alle_tage')}</span><span class="schritt" data-s="alle"><button type="button" data-d="-1" aria-label="${tx('start.weniger')}">−</button><b aria-live="polite">${gleich() ? E.pensum[0] : tx('einstellungen.verschieden')}</b><button type="button" data-d="1" aria-label="${tx('start.mehr')}">+</button></span></div>
      <button type="button" class="knopf leise klein" id="tage-einzeln" aria-expanded="${gleich() ? 'false' : 'true'}" style="margin-top:10px">${gleich() ? tx('einstellungen.tage_einzeln') : tx('einstellungen.tage_einzeln_aus')}</button>
      <div class="tagesliste${gleich() ? ' verdeckt' : ''}" style="margin-top:10px">${TAGE.map((w, i) => `<div class="auswahl"><span>${w}</span><span class="schritt" data-s="${i}"><button type="button" data-d="-1" aria-label="${tx('start.weniger')}">−</button><b aria-live="polite">${E.pensum[i] || tx('allg.ruhetag')}</b><button type="button" data-d="1" aria-label="${tx('start.mehr')}">+</button></span></div>`).join('')}</div>
      <p class="unter" style="margin-top:10px" id="dauer">${pensumInfo()}</p></div>
    <div class="abschnitt"><h3>${tx('einstellungen.reihenfolge')}</h3><div class="wahl reihenfolge-wahl" id="reihenfolge">${[['vorwaerts', `${tx('einstellungen.vorwaerts')}<small>${tx('einstellungen.bsp_vorwaerts')}</small>`], ['rueckwaerts', `${tx('einstellungen.rueckwaerts')}<small>${tx('einstellungen.bsp_rueckwaerts')}</small>`], ['zufall', tx('einstellungen.zufaellig')]].map(([w, l]) => `<button data-w="${w}" class="${E.reihenfolge === w ? 'an' : ''}">${l}</button>`).join('')}</div>
      <div id="zufallwahl" class="${E.reihenfolge === 'zufall' ? '' : 'verdeckt'}" style="margin-top:12px"><p class="unter">${tx('einstellungen.bei_mehreren_abschnitten_am_tag')}</p>
        <div class="wahl" id="zufall" style="margin-top:8px">${[['einzeln', tx('einstellungen.verstreute_stellen')], ['block', tx('einstellungen.eine_stelle_am_stueck')]].map(([w, l]) => `<button data-w="${w}" class="${E.zufall === w ? 'an' : ''}">${l}</button>`).join('')}</div>
        <p class="unter" style="margin-top:8px">${tx('einstellungen.jede_hatma_bleibt_vollstaendig_zufaellig')}</p></div></div>
    <div class="abschnitt"><h3>${tx('einstellungen.ablauf_titel')}</h3>
      <div class="wahl" id="ablauf" style="margin-top:10px"><button data-w="vers" class="${E.ablauf === 'ganz' ? '' : 'an'}">${tx('einstellungen.ablauf_vers')}</button><button data-w="ganz" class="${E.ablauf === 'ganz' ? 'an' : ''}">${tx('einstellungen.ablauf_ganz')}</button></div>
      ${optionsListe([tx('einstellungen.ablauf_text')])}</div>
    <div class="abschnitt"><h3>${tx('einstellungen.lesbarkeit')}</h3><p class="unter">${tx('einstellungen.seitengroesse_so_gross_erscheint_die')}</p>
      <div class="wahl" id="seitengroesse" role="group" aria-label="${tx('einstellungen.seitengroesse')}" style="margin-top:10px">${[100, 125, 150].map(w => `<button data-w="${w}" class="${(E.seitenGroesse || 100) === w ? 'an' : ''}">${prozent(w)}</button>`).join('')}</div>
      <p class="unter" style="margin-top:14px">${tx('einstellungen.schriftgroesse_texte_knoepfe_und')}</p>
      <div class="wahl" id="textgroesse" role="group" aria-label="${tx('einstellungen.schriftgroesse')}" style="margin-top:10px">${[[100, tx('einstellungen.normal')], [112, tx('einstellungen.gross')], [125, tx('einstellungen.sehr_gross')]].map(([w, l]) => `<button data-w="${w}" class="${(E.textGroesse || 100) === w ? 'an' : ''}">${l}</button>`).join('')}</div>
      <p class="unter" style="margin-top:14px">${tx('einstellungen.stoppzeichen_text')}</p>
      <div class="wahl stopp-wahl" id="stoppfarbe" role="group" aria-label="${tx('einstellungen.stoppzeichen_titel')}" style="margin-top:10px">${[['6', tx('einstellungen.stopp_6'), ['#8f5410', '#0f6a74']], ['4', tx('einstellungen.stopp_4'), ['#8f5410', '#3b4a9c']], ['2', tx('einstellungen.stopp_2'), ['#a3321f', '#8f5410']], ['3', tx('einstellungen.stopp_3'), ['#17704a', '#8f5410']], ['5', tx('einstellungen.stopp_5'), ['#8a5a1c', '#75654f']], ['aus', tx('einstellungen.stopp_aus'), null]].map(([w, l, f]) => `<button data-w="${w}" class="${stoppWahl() === w ? 'an' : ''}">${f ? `<i style="background:${f[0]}"></i><i style="background:${f[1]}"></i>` : ''}${l}</button>`).join('')}</div>
      <p class="lesbar-probe">${tx('einstellungen.mit_zwei_fingern_kannst_du_ausserdem')}</p></div>
    <div class="abschnitt"><h3>${tx('uebers.titel')}</h3><p class="unter">${tx('uebers.text')}</p>
      <label class="auswahl"><span>${tx('uebers.sprache')}</span><select id="uebers-wahl">${[['aus', tx('einstellungen.aus')], ...UEBERSETZUNGEN.map(c => [c, SPRACHEN.find(s => s.code === c).name])].map(([w, l]) => `<option value="${w}"${(uebersetzungSprache() || 'aus') === w ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <p class="unter" style="margin-top:8px">${tx('uebers.quelle', { link: alsHtml('<a href="https://tanzil.net/trans/" target="_blank" rel="noopener">tanzil.net/trans</a>') })}</p></div>
    <details class="einst-gruppe"><summary>${tx('einstellungen.gruppe_funktionen')}</summary>
    <div class="abschnitt"><h3>${tx('einstellungen.erst_ansehen_dann_pruefen')}</h3><p class="unter">${tx('einstellungen.vor_der_ersten_aya_kannst_du_den')}</p>
      <div class="wahl" id="vorueben" style="margin-top:10px"><button data-w="1" class="${E.vorueben ? 'an' : ''}">${tx('einstellungen.anbieten')}</button><button data-w="0" class="${E.vorueben ? '' : 'an'}">${tx('einstellungen.aus')}</button></div></div>
    <div class="abschnitt"><h3>${tx('einstellungen.hilfe_beim_aufdecken')}</h3><p class="unter">${tx('einstellungen.erstes_wort_zeigt_den_anfang_der_aya')}</p>
      <div class="wahl" id="hilfe" style="margin-top:10px"><button data-w="1" class="${E.hilfe ? 'an' : ''}">${tx('einstellungen.erlaubt')}</button><button data-w="0" class="${E.hilfe ? '' : 'an'}">${tx('einstellungen.aus')}</button></div></div>
    <div class="abschnitt"><h3>${tx('einstellungen.verszeichen_titel')}</h3><p class="unter">${tx('einstellungen.verszeichen_text')}</p>
      <div class="wahl" id="verszeichen" style="margin-top:10px"><button data-w="0" class="${E.vzZu ? '' : 'an'}">${tx('einstellungen.verszeichen_zeigen')}</button><button data-w="1" class="${E.vzZu ? 'an' : ''}">${tx('einstellungen.verszeichen_verdecken')}</button></div></div>
    <div class="abschnitt"><h3>${tx('einstellungen.sofortkorrektur')}</h3><p class="unter">${tx('einstellungen.hattest_du_in_einem_abschnitt_fehler')}</p>
      <div class="wahl" id="sofort" style="margin-top:10px"><button data-w="1" class="${E.sofort !== false ? 'an' : ''}">${tx('einstellungen.an')}</button><button data-w="0" class="${E.sofort !== false ? '' : 'an'}">${tx('einstellungen.aus')}</button></div></div>
    <div class="abschnitt"><h3>${tx('einstellungen.abhoeren_durch_eine_zweite_person')}</h3><p class="unter">${tx('einstellungen.zu_beginn_eines_abschnitts_steht_klein')}</p>
      <div class="wahl" id="abhoeren" style="margin-top:10px"><button data-w="1" class="${E.abhoeren !== false ? 'an' : ''}">${tx('einstellungen.anbieten')}</button><button data-w="0" class="${E.abhoeren !== false ? '' : 'an'}">${tx('einstellungen.aus')}</button></div></div>
    <div class="abschnitt"><h3>${tx('einstellungen.aufdeckzahl_titel')}</h3><p class="unter">${tx('einstellungen.aufdeckzahl_text')}</p>
      <div class="wahl" id="aufdeckzahl" style="margin-top:10px">${[1, 2, 3, 4, 5].map(w => `<button data-w="${w}" class="${(E.aufdeckZahl || 1) === w ? 'an' : ''}">${w}</button>`).join('')}</div></div>
    <div class="abschnitt"><h3>${tx('einstellungen.autorec_titel')}</h3><p class="unter">${tx('einstellungen.autorec_text')}</p>
      <div class="wahl" id="autorec" style="margin-top:10px"><button data-w="1" class="${E.autoAufnahme ? 'an' : ''}">${tx('einstellungen.an')}</button><button data-w="0" class="${E.autoAufnahme ? '' : 'an'}">${tx('einstellungen.aus')}</button></div></div>
    <div class="abschnitt"><h3>${tx('einstellungen.hasanat_titel')}</h3><p class="unter">${tx('einstellungen.hasanat_text')}</p>
      <div class="wahl" id="hasanat" style="margin-top:10px"><button data-w="1" class="${E.hasanat !== false ? 'an' : ''}">${tx('einstellungen.hasanat_zeigen')}</button><button data-w="0" class="${E.hasanat !== false ? '' : 'an'}">${tx('einstellungen.hasanat_ausblenden')}</button></div></div>
    <div class="abschnitt"><h3>${tx('forschung.titel')}</h3><p class="unter">${tx('forschung.text')}</p>
      <div class="wahl" id="forschung" style="margin-top:10px"><button data-w="1" class="${Forschung.an() ? 'an' : ''}">${tx('forschung.schalter_an')}</button><button data-w="0" class="${Forschung.an() ? '' : 'an'}">${tx('forschung.schalter_aus')}</button></div></div>
    <div class="abschnitt"><h3>${tx('recht.titel')}</h3><p class="unter">${rechtsLinks()}</p></div>
    </details>
    <details class="einst-gruppe"><summary>${tx('einstellungen.gruppe_zeit')}</summary>
    <div class="abschnitt"><h3>${tx('einstellungen.pause')}</h3>${pauseHTML()}</div>
    <div class="abschnitt"><h3>${tx('einstellungen.dein_tag_beginnt_um')}</h3><p class="unter">${tx('einstellungen.vorgabe_ist_3_uhr_ein_wird_um_1_uhr')}</p>
      <label class="auswahl" style="margin-top:10px"><span>${tx('einstellungen.tageswechsel')}</span><select id="tagesbeginn">${optionen([0, 1, 2, 3, 4, 5], E.tagesbeginn || 0, x => x ? tx('einstellungen.um_uhr', { x }) : tx('einstellungen.mitternacht'))}</select></label></div>
    <div class="abschnitt"><h3>${tx('einstellungen.taegliche_erinnerung')}</h3><p class="unter">${mitteilungMoeglich ? tx('einstellungen.mitteilung_text') : tx('einstellungen.ohne_server_kann_die_app_selbst_keine')}</p>
      <div class="zeitwahl"><select id="std" aria-label="${tx('einstellungen.stunde')}">${optionen(Array.from({ length: 24 }, (_, i) => i), hh, zwei)}</select><b>:</b><select id="min" aria-label="${tx('einstellungen.minute')}">${optionen(minuten, mm, zwei)}</select><span>${tx('einstellungen.uhr')}</span></div>
      <label class="auswahl" style="margin-top:10px"><span>${tx('einstellungen.anker')}</span><select id="anker">${['', 'fajr', 'zuhr', 'asr', 'maghrib', 'isha', 'schlaf'].map(k => `<option value="${k}"${(E.anker || '') === k ? ' selected' : ''}>${k ? ANKER[k] : tx('einstellungen.anker_ohne')}</option>`).join('')}</select></label>
      <p class="unter" style="margin-top:6px">${mitteilungMoeglich ? tx('einstellungen.anker_text_mitteilung') : tx('einstellungen.anker_text')}</p>
      ${mitteilungMoeglich ? `<button class="knopf ${mitteilungAn() ? 'leise' : 'haupt'}" id="mitteilung" style="margin-top:10px">${mitteilungAn() ? tx('einstellungen.mitteilung_aus') : tx('einstellungen.mitteilung_an')}</button>` : `<button class="knopf leise" id="ics" style="margin-top:10px">${tx('einstellungen.in_den_kalender_eintragen')}</button>`}</div>
    </details>
    <details class="einst-gruppe"><summary>${tx('einstellungen.gruppe_wiederherstellung')}</summary>
    ${NATIV ? '' : `<div class="abschnitt"><h3>${tx('einstellungen.offline')}</h3><p class="unter">${tx('einstellungen.laedt_alle_604_seiten_des_drucks_damit', { a: alsHtml(D.ausgabe === 'v1' ? tx('einstellungen.1405_etwa_48_mb') : tx('einstellungen.1421_etwa_95_mb')) })}</p>
      <p class="offline-stand" id="offline-stand">${tx('einstellungen.gespeicherte_seiten_werden_gezaehlt')}</p><div class="balken verdeckt" id="offline-balken"><div style="width:0%"></div></div>
      <button class="knopf leise" id="offline" style="margin-top:10px">${tx('einstellungen.alle_seiten_speichern')}</button></div>`}
    <div class="abschnitt"><h3>${tx('einstellungen.schnappschuesse')}</h3><p class="unter">${tx('einstellungen.itqan_legt_einmal_am_tag_und_vor')}</p>
      <div style="margin-top:10px">${schnappschussListe()}</div></div>
    <div class="abschnitt"><h3>${tx('einstellungen.quellen')}</h3><p class="unter">${tx('einstellungen.die_schriften_der_mushaf_seiten_drucke')}</p></div>
    <div class="abschnitt"><h3>${tx('einstellungen.neu_beginnen')}</h3><p class="unter">${tx('einstellungen.loescht_dein_profil_auf_diesem_geraet')}</p><button class="knopf schlecht" id="reset" style="margin-top:10px">${tx('einstellungen.profil_loeschen')}</button></div>
    </details>`;
  const dauer = () => app.querySelector('#dauer').innerHTML = pensumInfo();
  app.querySelector('#name').onchange = ev => { P.name = ev.target.value.trim(); if (Z.speichern()) toast(tx('einstellungen.gespeichert')); };
  const wahl = (id, fn) => app.querySelector('#' + id).onclick = ev => { const w = ev.target.dataset.w; if (w == null) return; app.querySelectorAll(`#${id} button`).forEach(b => b.classList.toggle('an', b.dataset.w === w)); fn(w); Z.speichern(); };
  wahl('thema', w => { E.thema = w; themaAnwenden(); });
  // Die Sprache gilt für das Gerät und wird beim Start geladen, deshalb lädt die App nach der Wahl neu
  if (sprachen.length > 1) app.querySelector('#sprache').onclick = ev => {
    const w = ev.target.dataset.w; if (!w || w === gebiet('code')) return;
    spracheMerken(w);
    const u = new URL(location.href); u.searchParams.delete('sprache'); history.replaceState(null, '', u);
    location.reload();
  };
  wahl('seitengroesse', w => { E.seitenGroesse = +w; themaAnwenden(); });
  wahl('textgroesse', w => { E.textGroesse = +w; themaAnwenden(); });
  wahl('stoppfarbe', w => { E.stopp = w; themaAnwenden(); });
  // Die neue Reihenfolge gilt sofort: der Plan von heute wird neu aufgebaut; wer heute schon Abschnitte abgegeben hat, wird einmal gewarnt
  app.querySelector('#reihenfolge').onclick = async ev => {
    const w = ev.target.closest('button')?.dataset.w; if (w == null || w === E.reihenfolge) return;
    const zy = Z.heuteZyklus();
    if (!zy.voll && zy.fertig && !await dialog({ titel: tx('einstellungen.reihenfolge_dialog_titel'), html: `<p>${tx('einstellungen.reihenfolge_dialog_text')}</p>`, ja: tx('einstellungen.reihenfolge_dialog_ja'), gefahr: true })) return;
    E.reihenfolge = w; app.querySelectorAll('#reihenfolge button').forEach(b => b.classList.toggle('an', b.dataset.w === w));
    app.querySelector('#zufallwahl').classList.toggle('verdeckt', w !== 'zufall'); dauer();
    Z.heuteNeuAufbauen(); Z.speichern(); toast(zy.voll ? tx('einstellungen.reihenfolge_ab_morgen') : tx('einstellungen.reihenfolge_sofort'));
  };
  wahl('zufall', w => { E.zufall = w; toast(tx('einstellungen.gilt_ab_dem_naechsten_tagesplan')); });
  wahl('vorueben', w => { E.vorueben = w === '1'; });
  wahl('ausgabe', w => { if (w === E.ausgabe) return; if (E.modus === 'seite') Z.schnappschuss('vor dem Gliederungswechsel'); E.ausgabe = w; Z.speichern(); location.reload(); });
  // Die drei Modi und die Teile im Untermenü sind eine Wahl: markiert ist immer nur der gewählte Knopf in beiden Reihen
  const modusWechsel = w => { app.querySelectorAll('#modus button, #modus-teil button').forEach(b => b.classList.toggle('an', b.dataset.w === w)); if (w === (E.modus || 'fort')) return; Z.schnappschuss('vor dem Gliederungswechsel'); E.modus = w; Z.speichern(); toast(tx('einstellungen.abschnitte_werden_umgestellt')); setTimeout(() => location.reload(), 600); };
  wahl('modus', modusWechsel); wahl('modus-teil', modusWechsel);
  wahl('hilfe', w => { E.hilfe = w === '1'; });
  wahl('verszeichen', w => { E.vzZu = w === '1'; themaAnwenden(); });
  wahl('hasanat', w => { E.hasanat = w === '1'; });
  app.querySelector('#forschung').onclick = async ev => {
    const w = ev.target.dataset.w; if (w == null) return;
    if (w === '1' && !Forschung.an()) { const ja = await dialog({ titel: tx('forschung.dialog_titel'), html: tx('forschung.dialog_text') + tx('forschung.dialog_art9'), ja: tx('forschung.ja') }); if (!ja) return; Forschung.einschalten(Z.P?.erstellt); }
    else if (w === '0' && Forschung.an()) { await Forschung.widerrufen(); toast(tx('forschung.widerrufen')); }
    app.querySelectorAll('#forschung button').forEach(b => b.classList.toggle('an', (b.dataset.w === '1') === Forschung.an()));
  };
  app.querySelector('#uebers-wahl').onchange = ev => { E.uebersetzung = ev.target.value; Z.speichern(); };
  pauseBinden();
  wahl('sofort', w => { E.sofort = w === '1'; });
  wahl('abhoeren', w => { E.abhoeren = w === '1'; });
  wahl('aufdeckzahl', w => { E.aufdeckZahl = +w; });
  wahl('autorec', w => { E.autoAufnahme = w === '1'; });
  wahl('ablauf', w => { E.ablauf = w; toast(tx('einstellungen.ablauf_gilt')); });
  app.querySelector('#tagesbeginn').onchange = ev => { E.tagesbeginn = +ev.target.value; Z.speichern(); toast(tx('einstellungen.gilt_ab_sofort')); };
  app.querySelector('#tage-einzeln').onclick = ev => {
    const zu = app.querySelector('.tagesliste').classList.toggle('verdeckt');
    ev.target.setAttribute('aria-expanded', String(!zu)); ev.target.textContent = zu ? tx('einstellungen.tage_einzeln') : tx('einstellungen.tage_einzeln_aus');
  };
  // Abschnitte pro Tag mit Plus und Minus: „Alle Tage“ setzt jeden Tag, bei verschiedenen Werten zählt der Durchschnitt; ein Tag darf auf 0 (Ruhetag), mindestens ein Tag bleibt
  const pensumZeigen = () => {
    const bl = app.querySelector('#pensum-block');
    bl.querySelectorAll('.schritt').forEach(st => {
      const alleTage = st.dataset.s === 'alle', w = alleTage ? (gleich() ? E.pensum[0] : null) : E.pensum[+st.dataset.s];
      st.querySelector('b').textContent = alleTage ? (gleich() ? w : tx('einstellungen.verschieden')) : (w || tx('allg.ruhetag'));
      const [minus, plus] = st.querySelectorAll('button'); minus.disabled = alleTage ? (w != null && w <= 1) : w <= 0; plus.disabled = w != null && w >= 30;
    });
  };
  let pensumGesagt = false;
  app.querySelector('#pensum-block').onclick = ev => {
    const b = ev.target.closest('button[data-d]'); if (!b) return;
    const st = b.closest('.schritt'), d = +b.dataset.d;
    if (st.dataset.s === 'alle') {
      const pos = E.pensum.filter(v => v > 0), basis = gleich() ? E.pensum[0] : Math.round(pos.reduce((a, c) => a + c, 0) / pos.length);
      E.pensum = Array(7).fill(Math.min(30, Math.max(1, basis + d)));
    } else {
      const i = +st.dataset.s, n = Math.min(30, Math.max(0, E.pensum[i] + d));
      if (n === 0 && E.pensum.filter((v, k) => v > 0 && k !== i).length === 0) { toast(tx('einstellungen.mindestens_ein_tag_braucht_einen_wird')); return; }
      E.pensum[i] = n;
    }
    Z.speichern(); dauer(); pensumZeigen(); erinnerungNeuPlanen();   // Ruhetage bekommen keine Mitteilung
    if (!pensumGesagt) { pensumGesagt = true; toast(tx('einstellungen.pensum_ab_morgen'), 4200); }   // der Plan von heute steht schon
  };
  pensumZeigen();
  // Alles abwählen ist erlaubt (bequem zum Neuwählen); gespeichert wird erst, wenn etwas gewählt ist
  const frage = app.querySelector('#heute-frage');
  const frageZeigen = () => {   // steht auf dem Plan von heute noch Offenes außerhalb der neuen Auswahl, wird angeboten, es zu ersetzen
    const n = Z.heuteAusserhalb().length;
    frage.classList.toggle('verdeckt', !n);
    if (n) frage.innerHTML = `<p>${tx('auswahl.heute_frage', { n })}</p><div class="reihe" style="margin-top:10px"><button type="button" class="knopf haupt klein" data-ja>${tx('auswahl.heute_ersetzen')}</button><button type="button" class="knopf leise klein" data-nein>${tx('auswahl.heute_lassen')}</button></div>`;
  };
  frage.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if ('ja' in b.dataset) { Z.heuteAnBereichAnpassen(); toast(tx('auswahl.heute_angepasst')); }
    frage.classList.add('verdeckt');
  };
  wahlZeichnen(app.querySelector('#auswahl'), sel, s => {
    if (istLeer(s)) return;
    if (istAlles(s)) { E.bereich = null; delete E.auswahl; } else { E.auswahl = zuBereichen(s); E.bereich = zuAbschnitten(s); }
    Z.speichern(); dauer(); frageZeigen();
  }, { leer: tx('auswahl.leer_einst') });
  // Die Ansicht baut sich auch ohne Wechsel der Adresse neu auf (Pause, Abgleich): der Hinweis beim Verlassen ist nur einmal angemeldet
  if (einstVerlassen) removeEventListener('hashchange', einstVerlassen);
  const verlassen = () => { removeEventListener('hashchange', verlassen); if (einstVerlassen === verlassen) einstVerlassen = null; if (istLeer(sel) && !(Array.isArray(E.bereich) && !E.bereich.length)) toast(tx('auswahl.leer_verlassen')); };
  einstVerlassen = verlassen; addEventListener('hashchange', verlassen);
  const zeit = () => { E.erinnerung = `${zwei(app.querySelector('#std').value)}:${zwei(app.querySelector('#min').value)}`; Z.speichern(); mitteilungPlanen(erinnerungInhalt()); };
  app.querySelector('#std').onchange = zeit; app.querySelector('#min').onchange = zeit;
  app.querySelector('#anker').onchange = ev => { E.anker = ev.target.value; Z.speichern(); mitteilungPlanen(erinnerungInhalt()); };
  const mk = app.querySelector('#mitteilung');
  if (mk) mk.onclick = async () => {
    const an = !mitteilungAn(), ok = await mitteilungSchalten(an, erinnerungInhalt());
    if (an && !ok) { toast(tx('einstellungen.mitteilung_verweigert')); return; }
    if (an) toast(tx('einstellungen.mitteilung_ist_an'));
    mk.textContent = mitteilungAn() ? tx('einstellungen.mitteilung_aus') : tx('einstellungen.mitteilung_an'); mk.className = `knopf ${mitteilungAn() ? 'leise' : 'haupt'}`;
    if (ok) app.querySelector('#mitteilung-gesperrt')?.remove();
  };
  // Erlaubnis in den Einstellungen des Geräts entzogen: der Schalter geht aus, ein Satz sagt, wo sie wieder erteilt wird
  if (mk) mitteilungPruefen().then(weg => {
    if (!weg || !mk.isConnected) return;
    mk.textContent = tx('einstellungen.mitteilung_an'); mk.className = 'knopf haupt';
    if (!app.querySelector('#mitteilung-gesperrt')) mk.insertAdjacentHTML('afterend', `<p class="warnung" id="mitteilung-gesperrt" role="status" style="margin-top:8px">${tx('einstellungen.mitteilung_verweigert')}</p>`);
  }).catch(() => {});
  const icsK = app.querySelector('#ics'); if (icsK) icsK.onclick = () => {
    // Feste Kennung je Gerät und steigende Folgenummer: Ein erneut eingetragener Termin ersetzt in den meisten Kalendern den alten
    let k = null; try { k = JSON.parse(localStorage.getItem('itqan-kalender') || 'null'); } catch (e) { k = null; }
    if (!k?.uid) k = { uid: `itqan-wird-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}@itqan.at`, folge: 0 }; else k.folge = (+k.folge || 0) + 1;
    try { localStorage.setItem('itqan-kalender', JSON.stringify(k)); } catch (e) { /* dann entsteht beim nächsten Mal eine neue Kennung */ }
    // Ruhetage stehen nicht im Termin, die Tage einer eingetragenen Pause sind ausgenommen
    const inh = erinnerungInhalt(), aus = [];
    for (const p of P.pausen || []) for (let d = p.von < Z.heute() ? Z.heute() : p.von, i = 0; d <= p.bis && i < 40; d = Z.plusTage(d, 1), i++) aus.push(d);
    herunterladen('Itqan-Wird.ics', kalenderDatei({ zeit: inh.zeit, titel: inh.titel, text: inh.text, adresse: location.href.split('#')[0], uid: k.uid, folge: k.folge, tage: inh.tage, start: Z.heute(), aus }), 'text/calendar');
  };
  // Stand anzeigen, nur fehlende Seiten laden, Abbrüche zählen und „Erneut versuchen“ anbieten
  const stand = app.querySelector('#offline-stand') || document.createElement('p'), balken = app.querySelector('#offline-balken') || document.createElement('div'), ob = app.querySelector('#offline') || document.createElement('button');
  const standZeigen = async () => {
    const da = await gespeicherteSeiten();
    if (!da) { stand.textContent = tx('einstellungen.dieser_browser_kann_keine_seiten'); ob.disabled = true; return null; }
    stand.innerHTML = da.size >= 604 ? tx('einstellungen.alle_604_seiten_sind_gespeichert_itqan') : tx('einstellungen.von_604_seiten_sind_auf_diesem_geraet', { size: da.size });
    ob.textContent = da.size >= 604 ? tx('einstellungen.alle_seiten_gespeichert') : da.size ? tx('einstellungen.fehlende_seiten_speichern') : tx('einstellungen.alle_seiten_speichern');
    ob.disabled = da.size >= 604; return da;
  };
  standZeigen();
  schnappschussBinden(app);
  ob.onclick = async () => {
    const da = await standZeigen(); if (!da) return;
    const fehlt = Array.from({ length: 604 }, (_, i) => i + 1).filter(x => !da.has(x));
    const cache = await caches.open(SEITEN_CACHE);
    ob.disabled = true; balken.classList.remove('verdeckt');
    let fertig = 0, fehler = 0;
    for (let i = 0; i < fehlt.length; i += 6) {
      await Promise.all(fehlt.slice(i, i + 6).map(async x => { try { await cache.add(seitenUrl(x)); } catch (e) { fehler++; } fertig++; }));
      balken.firstElementChild.style.width = (100 * fertig / fehlt.length).toFixed(1) + '%';
      stand.innerHTML = tx('einstellungen.speichere_von_604', { a: da.size + fertig - fehler });
      if (!app.contains(ob)) return;
    }
    balken.classList.add('verdeckt');
    await standZeigen();
    if (fehler) { stand.innerHTML += `<br>${tx('einstellungen.seiten_konnten_nicht_geladen_werden', { fehler })}`; ob.disabled = false; ob.textContent = tx('einstellungen.erneut_versuchen'); }
  };
  app.querySelector('#reset').onclick = async () => {
    const ok = await dialog({ titel: tx('einstellungen.profil_wirklich_loeschen'), html: `<p>${tx('einstellungen.dein_fortschritt_auf_diesem_geraet_wird')}</p>`, ja: tx('allg.loeschen'), gefahr: true });
    if (!ok) return;
    // Ohne Schnappschuss (Speicher voll, Stand beschädigt) wird nur nach einer zweiten, ausdrücklichen Bestätigung gelöscht
    let gesichert = false; try { gesichert = Z.schnappschuss('vor dem Löschen'); } catch (e) { fehlerMerken(e, 'reset'); }
    if (!gesichert && !await dialog({ titel: tx('einstellungen.ohne_schnappschuss_titel'), html: `<p>${tx('einstellungen.ohne_schnappschuss_text')}</p>`, ja: tx('allg.loeschen'), gefahr: true })) return;
    // Angemeldet: abmelden (Alis Wunsch A6). Was noch im Ausgang liegt, geht vorher ans Konto, der Stand dort bleibt.
    // Ohne Abmeldung holte der nächste Abgleich das Profil sofort wieder vom Konto zurück. Bei der Einrichtung meldet man sich neu an.
    if (Ab.status().angemeldet) { try { await Ab.abmelden(); } catch (e) { fehlerMerken(e, 'reset-konto'); } }
    profilEntfernen();
    location.hash = '#sprachwahl';
  };
}

// ---------- Lehreransicht ----------
function schuelerLaden() { try { const l = JSON.parse(localStorage.getItem('itqan-schueler') || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function schuelerSpeichern(l) { try { localStorage.setItem('itqan-schueler', JSON.stringify(l)); } catch (e) { toast(tx('schuelerspeichern.speicher_voll')); } }
async function lehrer() {
  const lauf = zeigeNr;
  navSetzen('profil');
  // Abgelegte Schülerdateien werden vor der Anzeige streng geprüft (auch solche aus älteren Versionen); was nicht besteht, wird nicht gezeichnet
  const gut = x => { try { return !!x && typeof x === 'object' && !!Z.profilPruefen(x.profil); } catch (e) { return false; } };
  const alle = schuelerLaden().map((x, nr) => (x && typeof x === 'object' ? { ...x, nr } : x)), liste = alle.filter(gut), uebersprungen = alle.length - liste.length;
  // Schülerdateien aus der anderen Gliederung (Anfänger/Fortgeschritten, ältere Fassung) für die Anzeige umrechnen
  const alt = {};
  for (const x of liste) { const g = x.profil.gliederung || 'fort-1'; if (g !== D.gliederung && !alt[g]) { try { alt[g] = await Z.gliederungLaden(g); } catch (e) {} } }
  const karten = liste.map((x, i) => {
    const kopie = Z.ergaenzen(JSON.parse(JSON.stringify(x.profil)));
    return Z.mitProfil(kopie, () => {
    if (kopie.gliederung !== D.gliederung && alt[kopie.gliederung]) Z.gliederungUmstellen(alt[kopie.gliederung], D.gliederung, false);
    const s = x.profil.summe, q = sicherAnteil(s);
    const kf = Z.khatmaFortschritt(), schwach = Z.schwaechste(3);
    const juz = Array.from({ length: 30 }, (_, j) => {
      const seiten = Array.from({ length: (j < 29 ? juzStart(j + 2) : 605) - juzStart(j + 1) }, (_, k) => juzStart(j + 1) + k);
      const w = seiten.map(Z.seitenStufe).filter(v => v != null);
      return w.length ? (0.12 + 0.88 * (w.reduce((a, b) => a + b, 0) / w.length) / 4.6).toFixed(2) : null;
    });
    return `<div class="abschnitt"><div class="kopfzeile"><h3>${esc(x.profil.name || tx('lehrer.ohne_namen'))}</h3><button class="textlink" data-weg="${x.nr}">${tx('lehrer.entfernen')}</button></div>
      <p class="unter">${tx('lehrer.rang', { n: Z.rangJetzt() >= 0 ? Z.RAENGE[Z.rangJetzt()].n : tx('rangkarte.noch_kein_rang') })} · ${tx('lehrer.stand', { a: new Date(x.exportiert).toLocaleDateString(gebiet('datum')) })} · ${tx('lehrer.markierte_fehlerstellen', { n: Object.keys(x.profil.fstellen || {}).length })}${x.echt ? '' : ` · <b style="color:var(--schlechtT)">${tx('lehrer.datei_wurde_veraendert')}</b>`}</p>
      <div class="zahlen"><div class="zahl"><b>${zahl(+x.profil.kette?.n || 0)}</b><span>${tx('allg.kette')}</span></div><div class="zahl"><b>${prozent(q)}</b><span>${tx('allg.ayat_sicher')}</span></div><div class="zahl"><b>${prozent(Math.floor(kf.anteil * 100))}</b><span>${tx('lehrer.hatma', { a: (+x.profil.zyklus?.khatma || 0) + 1 })}</span></div></div>
      <div class="licht-seiten" role="img" aria-label="${tx('lehrer.lichtkarte_der_30_agza_von_30_mit_uebung', { n: juz.filter(o => o != null).length })}" style="grid-template-columns:repeat(30,1fr);gap:2px">${juz.map(o => `<button tabindex="-1" aria-hidden="true" class="${o == null ? 'aus' : ''}" style="aspect-ratio:1/2;${o ? 'opacity:' + o : ''}"></button>`).join('')}</div>
      <p class="unter" style="margin-top:10px">${kopie.einst.modus === 'anf' ? `${tx('lehrer.uebt_im_anfaenger_modus')} ` : kopie.einst.modus === 'seite' ? `${tx('lehrer.uebt_in_ganzen_seiten')} ` : istTeil(kopie.einst.modus) ? `${tx('lehrer.uebt_in_teilen', { art: teilName(kopie.einst.modus) })} ` : ''}${schwach.length ? `${tx('lehrer.schwach')} ${schwach.map(({ id }) => `${abschnittName(D.A[id])} (${esc(D.A[id].titel)})`).join(' · ')}` : tx('lehrer.noch_keine_wiederholungen')}</p></div>`;
  }); }).join('');
  if (!ansichtGilt(lauf)) return;
  app.innerHTML = `<button class="zurueck" data-ziel="#profil">${zurueckPfeil}${tx('allg.profil')}</button>
    <div class="marke">${tx('lehrer.lehreransicht')}<small>${tx('lehrer.deine_schueler_schicken_dir_ihre')}</small></div>
    <button class="knopf haupt" id="import" style="margin:18px 0">${tx('lehrer.profildateien_hinzufuegen')}</button>
    ${uebersprungen ? `<p class="warnung">${tx('lehrer.uebersprungen', { n: uebersprungen })} <button class="textlink" id="weg-defekt">${tx('lehrer.entfernen')}</button></p>` : ''}
    ${karten || `<p class="leer">${tx('lehrer.noch_keine_schueler_fuege_die_itqan')}</p>`}`;
  app.querySelector('#import').onclick = async () => {
    const texte = await dateiWaehlen(true); let n = 0;
    const l = schuelerLaden();
    for (const t of texte) {
      try {
        const r = await Z.importDatei(t);
        const i = l.findIndex(x => x?.profil?.erstellt === r.profil.erstellt && x.profil.name === r.profil.name);
        if (i >= 0) l[i] = r; else l.push(r); n++;
      } catch (e) {}
    }
    schuelerSpeichern(l); toast(tx('lehrer.profile_uebernommen', { n })); if (ansichtGilt(lauf)) lehrer();
  };
  const wd = app.querySelector('#weg-defekt'); if (wd) wd.onclick = () => { schuelerSpeichern(schuelerLaden().filter(gut)); lehrer(); };
  app.querySelectorAll('[data-weg]').forEach(b => b.onclick = () => { const l = schuelerLaden(); l.splice(+b.dataset.weg, 1); schuelerSpeichern(l); lehrer(); });
}

// ---------- Start der App ----------
async function starten() {
  await profilSpiegelHolen(Z.PROFIL_SCHLUESSEL);   // Store-App: hat das Betriebssystem den Speicher geleert, kommt das Profil aus der Datei zurück
  Z.laden(); themaAnwenden(); Z.spiegelHakenSetzen(profilSpiegeln);
  // Haken der Logik: gescheitertes Speichern bleibt nicht stumm, Änderungen aus einem anderen Fenster kommen an
  Z.speicherFehlerHakenSetzen(speicherFehlerZeigen);
  Z.fremdeAenderungHakenSetzen(fremdeAenderung);
  addEventListener('storage', ev => {
    const vor = Z.P && [Z.P.gliederung, Z.P.einst.modus, Z.P.einst.ausgabe, gebiet('code')].join();
    if (!Z.speicherEreignis(ev.key)) return;
    fremdeAenderung({ art: Z.P ? 'nachgeladen' : 'geloescht', gliederung: !!Z.P && [Z.P.gliederung, Z.P.einst.modus, Z.P.einst.ausgabe, gebiet('code')].join() !== vor });
  });
  if (Z.ladeMeldung()?.art === 'speicher') speicherFehlerZeigen();
  try {
    await ladeDaten(Z.P?.einst.ausgabe || 'v2', Z.P?.einst.modus || 'fort');
    if (Z.verszeichenStellenUmstellen()) Z.speichern();   // als Fehlerstelle markierte Verszeichen älterer Stände gehören zum letzten Wort
    if (await Z.gliederungAbgleichen()) toast(tx('app.abschnitte_umgestellt_dein_fortschritt'));
    Z.plaeneBereinigen();
    if (Z.P?.einst.bereichJuz) { const j = new Set(Z.P.einst.bereichJuz); Z.P.einst.bereich = D.A.filter(e => j.has(e.juz)).map(e => e.id); delete Z.P.einst.bereichJuz; Z.speichern(); }
    if (Z.P) {   // Auswahl (Āya-Bereiche) ist maßgeblich; ältere Profile bekommen sie aus ihren Abschnitten
      const E = Z.P.einst, vor = JSON.stringify([E.bereich, E.auswahl]);
      if (E.auswahl) E.bereich = zuAbschnitten(ausBereiche(E.auswahl)); else if (E.bereich) E.auswahl = zuBereichen(ausAbschnitten(E.bereich));
      if (E.auswahl && !E.bereich) delete E.auswahl;
      if (JSON.stringify([E.bereich, E.auswahl]) !== vor) Z.speichern();
    }
  }
  catch (e) {
    fehlerMerken(e, 'daten');
    app.innerHTML = `<div class="lade"><div style="text-align:center;padding:0 20px"><p>${tx('app.die_daten_konnten_nicht_geladen_werden')}</p><button type="button" class="knopf haupt klein" id="df-neu" style="margin-top:14px">${tx('app.fehler_neu_laden')}</button></div></div>`;
    app.querySelector('#df-neu').onclick = neuLadenFrisch;
    return;
  }
  Z.tagesSchnappschuss();
  await zeige();
  Ab.starten();
  Ab.ergebnisHakenSetzen(abgleichErgebnis, ansichtRuhig);   // auch der Zeitgeberlauf baut nur in ruhigen Ansichten ein und meldet sein Ergebnis
  kontoZustand = sicher('konto-zustand', () => Ab.status().zustand, '');
  abgleichStill();
  if (Z.P) { try { navigator.storage?.persist?.()?.catch?.(() => {}); } catch (e) { /* nicht überall vorhanden */ } }   // auch für Profile, die geladen statt angelegt wurden
  addEventListener('online', abgleichStill); document.addEventListener('visibilitychange', () => { if (!document.hidden) abgleichStill(); });
  setTimeout(neuigkeitenPruefen, 600);
  setTimeout(art9Bestand, 3500);
  setTimeout(vorratSpeichern, 4000);
  setTimeout(freitagPruefen, 5500);
  // wieder Netz: Seiten in einfacher Schrift bekommen ihre Muṣḥaf-Schrift, der Vorrat wird nachgeholt
  addEventListener('online', () => { schriftAbgleichen().catch(() => {}); vorratSpeichern(); });
  // Solange in ein Feld getippt wird, weicht die Navigation: auf dem iPhone rutscht sie sonst mit der Tastatur über den Inhalt
  const tippfeld = el => !!el?.matches?.('textarea, [contenteditable=""], [contenteditable="true"], input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=file]):not([type=color])');
  const tippt = () => document.documentElement.classList.toggle('tippt', tippfeld(document.activeElement));
  document.addEventListener('focusin', tippt);
  // Die Leiste kommt erst zurück, wenn die Tastatur eingefahren ist (iPhone: sonst hängt sie kurz in der Mitte)
  document.addEventListener('focusout', () => {
    const vv = window.visualViewport; let erledigt = false;
    const los = () => { if (erledigt) return; erledigt = true; vv?.removeEventListener('resize', los); tippt(); };
    if (vv && istTouch()) { vv.addEventListener('resize', los); setTimeout(los, 350); } else setTimeout(los, 0);
  });
  // Band hinter der Statusleiste nur zeigen, wenn gescrollt ist
  const bandPruefen = () => document.documentElement.classList.toggle('gescrollt', scrollY > 4);
  addEventListener('scroll', bandPruefen, { passive: true });
  bandPruefen();
  navFest(nav);   // die untere Leiste prüft ihre Lage selbst und rückt sich zurecht (js/navfest.js)
  Z.abschlussHakenSetzen(Forschung.eintragen); Forschung.starten();   // freiwilliges Lernprotokoll: nur nach Zustimmung
  if (!NATIV && 'serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  // Store-App: tägliche Mitteilung mit aktueller Sprache und Uhrzeit neu planen
  // Wurde die Erlaubnis inzwischen entzogen, geht der Schalter aus (die Einstellungen sagen es); sonst wird neu geplant
  if (NATIV && Z.P && mitteilungAn()) mitteilungPruefen().then(weg => { if (!weg) return mitteilungPlanen(erinnerungInhalt()); }).catch(() => {});
  ganzAltWeg();
  // Tageswechsel, wenn die App über Nacht offen bleibt
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tagPruefen(); });
  addEventListener('focus', tagPruefen); addEventListener('pageshow', tagPruefen);
  const takt = () => { tagPruefen(); setTimeout(takt, 120000); }; setTimeout(takt, 120000);   // auch wenn das Fenster über Mitternacht sichtbar bleibt
}
// Scheitert schon der Start, bleibt der Bildschirm nicht bei „wird geladen“, sondern zeigt den Fehler
starten().catch(e => fehlerAnsicht(e, 'start'));
