import { tx } from './sprache.js';
// Itqān · Versionsnummer und „Was ist neu“. Bei jeder Veröffentlichung: VERSION erhöhen und oben einen Eintrag ergänzen.
export const VERSION = '2.15';
// Nennt der Text einer frisch geholten js/version.js eine andere Version als die, die diese Seite gerade ausführt? Davon hängt der Hinweis
// „Neue Version bereit“ ab. Alles andere (Fehlerseite, leere Antwort) gilt als „nichts Neues“.
export function andereVersion(text) { const m = /export const VERSION = '([^']+)'/.exec(String(text ?? '')); return !!m && m[1] !== VERSION; }

// Adresse für „Rückmeldung senden“. Leer: die Rückmeldung wird über das Teilen-Menü oder als E-Mail ohne Empfänger verschickt.
export const RUECKMELDUNG_AN = 'support@itqan.at';

// Übergangsfunktionen bis zum Start mit eigenem Server und App-Store. Dann beide Schalter auf false:
// sicherungErinnern = Erinnerung ans Sichern auf der Seite Heute, installieren = Karte, Anleitung und Verweis zum Installieren.
// „Profil sichern“ und „Profil laden“ bleiben in jedem Fall.
export const UEBERGANG = { sicherungErinnern: true, installieren: true };

export const NEUIGKEITEN = [
  { v: '2.15', datum: '2026-12-02', titel: tx('version.neu215_titel'), punkte: [
    tx('version.neu215_1'),
    tx('version.neu215_2'),
    tx('version.neu215_3')
  ] },
  { v: '2.14', datum: '2026-12-02', titel: tx('version.neu214_titel'), punkte: [
    tx('version.neu214_1'),
    tx('version.neu214_2')
  ] },
  { v: '2.13', datum: '2026-12-02', titel: tx('version.neu213_titel'), punkte: [
    tx('version.neu213_1'),
    tx('version.neu213_2'),
    tx('version.neu213_3')
  ] },
  { v: '2.12', datum: '2026-12-01', titel: tx('version.neu212_titel'), punkte: [
    tx('version.neu212_1'),
    tx('version.neu212_2'),
    tx('version.neu212_3')
  ] },
  { v: '2.11', datum: '2026-11-24', titel: tx('version.neu211_titel'), punkte: [
    tx('version.neu211_1'),
    tx('version.neu211_2'),
    tx('version.neu211_3')
  ] },
  { v: '2.10', datum: '2026-11-24', titel: tx('version.neu210_titel'), punkte: [
    tx('version.neu210_1'),
    tx('version.neu210_2'),
    tx('version.neu210_3')
  ] },
  { v: '2.09', datum: '2026-11-23', titel: tx('version.neu209_titel'), punkte: [
    tx('version.neu209_1'),
    tx('version.neu209_2')
  ] },
  { v: '2.08', datum: '2026-11-23', titel: tx('version.neu208_titel'), punkte: [
    tx('version.neu208_1'),
    tx('version.neu208_2')
  ] },
  { v: '2.07', datum: '2026-11-23', titel: tx('version.neu207_titel'), punkte: [
    tx('version.neu207_1'),
    tx('version.neu207_2')
  ] },
  { v: '2.06', datum: '2026-11-23', titel: tx('version.neu206_titel'), punkte: [
    tx('version.neu206_1'),
    tx('version.neu206_2')
  ] },
  { v: '2.05', datum: '2026-11-23', titel: tx('version.neu205_titel'), punkte: [
    tx('version.neu205_1'),
    tx('version.neu205_2'),
    tx('version.neu205_3'),
    tx('version.neu205_4')
  ] },
  { v: '2.04', datum: '2026-11-23', titel: tx('version.sprung204_titel'), punkte: [
    tx('version.sprung204_1')
  ] },
  { v: '2.03', datum: '2026-11-23', titel: tx('version.blaettern203_titel'), punkte: [
    tx('version.blaettern203_1'),
    tx('version.blaettern203_2'),
    tx('version.blaettern203_3'),
    tx('version.blaettern203_4')
  ] },
  { v: '2.02', datum: '2026-11-22', titel: tx('version.neu202_titel'), punkte: [
    tx('version.neu202_1'),
    tx('version.neu202_2'),
    tx('version.neu202_3'),
    tx('version.neu202_4'),
    tx('version.neu202_5')
  ] },
  { v: '2.01', datum: '2026-11-22', titel: tx('version.klein201_titel'), punkte: [
    tx('version.klein201_1'),
    tx('version.klein201_2'),
    tx('version.klein201_3'),
    tx('version.klein201_4')
  ] },
  { v: '2.00', datum: '2026-11-22', titel: tx('version.pruef200_titel'), punkte: [
    tx('version.pruef200_1'),
    tx('version.pruef200_2'),
    tx('version.pruef200_3'),
    tx('version.pruef200_4'),
    tx('version.pruef200_5')
  ] },
  { v: '1.99', datum: '2026-11-21', titel: tx('version.modell199_titel'), punkte: [
    tx('version.modell199_1'),
    tx('version.modell199_2'),
    tx('version.modell199_3'),
    tx('version.modell199_4'),
    tx('version.modell199_5')
  ] },
  { v: '1.98', datum: '2026-11-20', titel: tx('version.store98_titel'), punkte: [
    tx('version.store98_1')
  ] },
  { v: '1.97', datum: '2026-11-20', titel: tx('version.wiederherstellen97_titel'), punkte: [
    tx('version.wiederherstellen97_1')
  ] },
  { v: '1.96', datum: '2026-11-20', titel: tx('version.umzug96_titel'), punkte: [
    tx('version.umzug96_1')
  ] },
  { v: '1.95', datum: '2026-11-19', titel: tx('version.kalligrafie95_titel'), punkte: [
    tx('version.kalligrafie95_1')
  ] },
  { v: '1.94', datum: '2026-11-19', titel: tx('version.startbild94_titel'), punkte: [
    tx('version.startbild94_1')
  ] },
  { v: '1.93', datum: '2026-11-19', titel: tx('version.versatz93_titel'), punkte: [
    tx('version.versatz93_1')
  ] },
  { v: '1.92', datum: '2026-11-19', titel: tx('version.lichtkarte92_titel'), punkte: [
    tx('version.lichtkarte92_1')
  ] },
  { v: '1.91', datum: '2026-11-19', titel: tx('version.blaettern91_titel'), punkte: [
    tx('version.blaettern91_1')
  ] },
  { v: '1.90', datum: '2026-11-19', titel: tx('version.diagramm90_titel'), punkte: [
    tx('version.diagramm90_1')
  ] },
  { v: '1.89', datum: '2026-11-19', titel: tx('version.seiten89_titel'), punkte: [
    tx('version.seiten89_1')
  ] },
  { v: '1.88', datum: '2026-11-19', titel: tx('version.vollbild88_titel'), punkte: [
    tx('version.vollbild88_1')
  ] },
  { v: '1.87', datum: '2026-11-19', titel: tx('version.profil87_titel'), punkte: [
    tx('version.profil87_1')
  ] },
  { v: '1.86', datum: '2026-11-19', titel: tx('version.heute86_titel'), punkte: [
    tx('version.heute86_1')
  ] },
  { v: '1.85', datum: '2026-11-19', titel: tx('version.heute85_titel'), punkte: [
    tx('version.heute85_1')
  ] },
  { v: '1.84', datum: '2026-11-19', titel: tx('version.suren_titel'), punkte: [
    tx('version.suren_1')
  ] },
  { v: '1.83', datum: '2026-11-18', titel: tx('version.lichtkompakt_titel'), punkte: [
    tx('version.lichtkompakt_1')
  ] },
  { v: '1.82', datum: '2026-11-18', titel: tx('version.feinschliff_titel'), punkte: [
    tx('version.feinschliff_1')
  ] },
  { v: '1.81', datum: '2026-11-18', titel: tx('version.neulernen_titel'), punkte: [
    tx('version.neulernen_1')
  ] },
  { v: '1.80', datum: '2026-11-18', titel: tx('version.stat_titel'), punkte: [
    tx('version.stat_1')
  ] },
  { v: '1.79', datum: '2026-11-18', titel: tx('version.uebers_titel'), punkte: [
    tx('version.uebers_1'),
    tx('version.uebers_2')
  ] },
  { v: '1.78', datum: '2026-11-18', titel: tx('version.uebmenue_titel'), punkte: [
    tx('version.uebmenue_1'),
    tx('version.uebmenue_2')
  ] },
  { v: '1.77', datum: '2026-11-18', titel: tx('version.einheit_titel'), punkte: [
    tx('version.einheit_1')
  ] },
  { v: '1.76', datum: '2026-11-18', titel: tx('version.ueberschriften_titel'), punkte: [
    tx('version.ueberschriften_1')
  ] },
  { v: '1.75', datum: '2026-11-18', titel: tx('version.heute75_titel'), punkte: [
    tx('version.heute75_1')
  ] },
  { v: '1.74', datum: '2026-11-17', titel: tx('version.menue_titel'), punkte: [
    tx('version.menue_1')
  ] },
  { v: '1.66', datum: '2026-11-17', titel: tx('version.support_titel'), punkte: [
    tx('version.support_1')
  ] },
  { v: '1.65', datum: '2026-11-16', titel: tx('version.konto_titel'), punkte: [
    tx('version.konto_1')
  ] },
  { v: '1.64', datum: '2026-11-16', titel: tx('version.stopp_titel'), punkte: [
    tx('version.stopp_1')
  ] },
  { v: '1.63', datum: '2026-11-16', titel: tx('version.robust_titel'), punkte: [
    tx('version.robust_1')
  ] },
  { v: '1.62', datum: '2026-11-15', titel: tx('version.wach_titel'), punkte: [
    tx('version.wach_1')
  ] },
  { v: '1.61', datum: '2026-11-15', titel: tx('version.takt_titel'), punkte: [
    tx('version.takt_1')
  ] },
  { v: '1.60', datum: '2026-11-13', titel: tx('version.merk_titel'), punkte: [
    tx('version.merk_1')
  ] },
  { v: '1.59', datum: '2026-11-13', titel: tx('version.kopf_titel'), punkte: [
    tx('version.kopf_1')
  ] },
  { v: '1.58', datum: '2026-11-13', titel: tx('version.kette_titel'), punkte: [
    tx('version.kette_1')
  ] },
  { v: '1.57', datum: '2026-11-13', titel: tx('version.quer_titel'), punkte: [
    tx('version.quer_1')
  ] },
  { v: '1.56', datum: '2026-11-13', titel: tx('version.regler_titel'), punkte: [
    tx('version.regler_1')
  ] },
  { v: '1.55', datum: '2026-11-12', titel: tx('version.licht3_titel'), punkte: [
    tx('version.licht3_1')
  ] },
  { v: '1.54', datum: '2026-11-12', titel: tx('version.licht2_titel'), punkte: [
    tx('version.licht2_1')
  ] },
  { v: '1.53', datum: '2026-11-12', titel: tx('version.kurzpunkte_titel'), punkte: [
    tx('version.kurzpunkte_1')
  ] },
  { v: '1.52', datum: '2026-11-12', titel: tx('version.licht_titel'), punkte: [
    tx('version.licht_1')
  ] },
  { v: '1.51', datum: '2026-11-12', titel: tx('version.stimmig_titel'), punkte: [
    tx('version.stimmig_1')
  ] },
  { v: '1.50', datum: '2026-11-12', titel: tx('version.fehler_titel'), punkte: [
    tx('version.fehler_1')
  ] },
  { v: '1.49', datum: '2026-11-12', titel: tx('version.abhaken_titel'), punkte: [
    tx('version.abhaken_1'),
    tx('version.juz_1')
  ] },
  { v: '1.48', datum: '2026-11-12', titel: tx('version.ganz_titel'), punkte: [
    tx('version.ganz_1')
  ] },
  { v: '1.47', datum: '2026-11-12', titel: tx('version.test_titel'), punkte: [
    tx('version.test_1')
  ] },
  { v: '1.46', datum: '2026-11-12', titel: tx('version.karten_titel'), punkte: [
    tx('version.karten_1')
  ] },
  { v: '1.45', datum: '2026-11-12', titel: tx('version.heute_titel'), punkte: [
    tx('version.heute_1')
  ] },
  { v: '1.44', datum: '2026-11-12', titel: tx('version.profil_titel'), punkte: [
    tx('version.profil_1')
  ] },
  { v: '1.43', datum: '2026-11-12', titel: tx('version.gruppen_titel'), punkte: [
    tx('version.gruppen_1')
  ] },
  { v: '1.42', datum: '2026-11-12', titel: tx('version.schritt_titel'), punkte: [
    tx('version.schritt_1')
  ] },
  { v: '1.41', datum: '2026-11-12', titel: tx('version.erklaerung_titel'), punkte: [
    tx('version.erklaerung_1')
  ] },
  { v: '1.40', datum: '2026-11-12', titel: tx('version.schwach_titel'), punkte: [
    tx('version.schwach_1')
  ] },
  { v: '1.39', datum: '2026-11-12', titel: tx('version.langzeit_std_titel'), punkte: [
    tx('version.langzeit_std_1')
  ] },
  { v: '1.38', datum: '2026-11-12', titel: tx('version.herkunft_titel'), punkte: [
    tx('version.herkunft_1')
  ] },
  { v: '1.37', datum: '2026-11-12', titel: tx('version.langzeit_titel'), punkte: [
    tx('version.langzeit_1')
  ] },
  { v: '1.36', datum: '2026-11-12', titel: tx('version.kurz_titel'), punkte: [
    tx('version.kurz_1')
  ] },
  { v: '1.35', datum: '2026-11-12', titel: tx('version.wiedereinstieg_titel'), punkte: [
    tx('version.wiedereinstieg_1')
  ] },
  { v: '1.34', datum: '2026-11-12', titel: tx('version.gezoegern_titel'), punkte: [
    tx('version.gezoegern_1')
  ] },
  { v: '1.33', datum: '2026-11-11', titel: tx('version.einstordnung_titel'), punkte: [
    tx('version.einstordnung_1')
  ] },
  { v: '1.32', datum: '2026-11-11', titel: tx('version.sprachmitte_titel'), punkte: [
    tx('version.sprachmitte_1')
  ] },
  { v: '1.31', datum: '2026-11-11', titel: tx('version.heuteplan_titel'), punkte: [
    tx('version.heuteplan_1')
  ] },
  { v: '1.30', datum: '2026-11-11', titel: tx('version.sprachwahl_titel'), punkte: [
    tx('version.sprachwahl_1')
  ] },
  { v: '1.29', datum: '2026-11-11', titel: tx('version.abwaehlen_titel'), punkte: [
    tx('version.abwaehlen_1')
  ] },
  { v: '1.28', datum: '2026-11-11', titel: tx('version.auswahl_titel'), punkte: [
    tx('version.auswahl_1')
  ] },
  { v: '1.27', datum: '2026-11-11', titel: tx('version.glossar_titel'), punkte: [
    tx('version.glossar_1')
  ] },
  { v: '1.26', datum: '2026-11-11', titel: tx('version.aya_wahl_titel'), punkte: [
    tx('version.aya_wahl_1')
  ] },
  { v: '1.25', datum: '2026-11-11', titel: tx('version.datenquelle_titel'), punkte: [
    tx('version.datenquelle_1')
  ] },
  { v: '1.24', datum: '2026-11-11', titel: tx('version.rechtslinks_titel'), punkte: [
    tx('version.rechtslinks_1')
  ] },
  { v: '1.23', datum: '2026-11-11', titel: tx('version.doppelseite_titel'), punkte: [
    tx('version.doppelseite_1')
  ] },
  { v: '1.22', datum: '2026-11-11', titel: tx('version.sprachen3_titel'), punkte: [
    tx('version.sprachen3_1'),
    tx('version.sprachen3_2')
  ] },
  { v: '1.21', datum: '2026-11-11', titel: tx('version.sprachwahl2_titel'), punkte: [
    tx('version.sprachwahl2_1'),
    tx('version.sprachwahl2_2')
  ] },
  { v: '1.20', datum: '2026-11-11', titel: tx('version.urdu_titel'), punkte: [
    tx('version.urdu_1')
  ] },
  { v: '1.19', datum: '2026-11-11', titel: tx('version.reihenfolge_titel'), punkte: [
    tx('version.sprachwahl19_1'),
    tx('version.reihenfolge_1')
  ] },
  { v: '1.18', datum: '2026-11-11', titel: tx('version.sprachen_titel'), punkte: [
    tx('version.sprachen_1'),
    tx('version.sprachen_2'),
    tx('version.sprachen_3')
  ] },
  { v: '1.17', datum: '2026-11-11', titel: tx('version.hilfe_titel'), punkte: [
    tx('version.hilfe_1'),
    tx('version.hilfe_2'),
    tx('version.hilfe_3')
  ] },
  { v: '1.16', datum: '2026-11-11', titel: tx('version.huelle_titel'), punkte: [
    tx('version.huelle_1'),
    tx('version.huelle_2'),
    tx('version.huelle_3')
  ] },
  { v: '1.15', datum: '2026-11-11', titel: tx('version.ganze_seiten_titel'), punkte: [
    tx('version.ganze_seiten_1'),
    tx('version.ganze_seiten_2'),
    tx('version.ganze_seiten_3')
  ] },
  { v: '1.14', datum: '2026-11-10', titel: tx('version.lernen14_titel'), punkte: [
    tx('version.lernen14_1'),
    tx('version.lernen14_2'),
    tx('version.lernen14_3')
  ] },
  { v: '1.13', datum: '2026-11-10', titel: tx('version.vorlesen_und_markieren_ohne_tippen'), punkte: [
    tx('version.jede_mushaf_seite_gibt_es_jetzt_auch_als'),
    tx('version.das_fehlerwort_laesst_sich_ohne_tippen'),
    tx('version.doppelseite_bei_seitengroesse_125_oder')
  ] },
  { v: '1.12', datum: '2026-11-10', titel: tx('version.fundament_fuer_mehrere_geraete'), punkte: [
    tx('version.unter_der_oberflaeche_fuehrt_itqan_jetzt'),
    tx('version.eine_sicherung_merkt_sich_ihren'),
    tx('version.neu_in_den_einstellungen_quellen_dort'),
    tx('version.bei_den_aehnlichen_stellen_steht_jetzt')
  ] },
  { v: '1.11', datum: '2026-11-10', titel: tx('version.ohne_netz_und_beim_tippen'), punkte: [
    tx('version.ohne_netz_bleibt_der_text_lesbar_fehlt'),
    tx('version.die_seiten_deines_heutigen_wird'),
    tx('version.beim_tippen_in_ein_suchfeld_oder'),
    tx('version.der_tag_beginnt_jetzt_um_3_uhr_ein_wird')
  ] },
  { v: '1.10', datum: '2026-11-10', titel: tx('version.lesbarkeit_und_hilfe'), punkte: [
    tx('version.seitengroesse_100_125_oder_150_die'),
    tx('version.zoomen_mit_zwei_fingern_ist_ueberall'),
    tx('version.besser_lesbar_in_hell_und_dunkel_alle'),
    tx('version.fuer_bildschirmleser_und_tastatur_jeder'),
    tx('version.neu_unter_profil_hilfe_und_glossar_mit')
  ] },
  { v: '1.9', datum: '2026-11-10', titel: tx('version.rueckblick_als_bild'), punkte: [
    tx('version.neu_unter_profil_der_rueckblick_eine'),
    tx('version.teilen_auf_iphone_und_android_direkt_aus'),
    tx('version.jeder_tag_hat_sein_zeichen_erfuellt'),
    tx('version.das_bild_entsteht_auf_deinem_geraet_und')
  ] },
  { v: '1.8', datum: '2026-11-10', titel: tx('version.mutasabihat_nachschlagen'), punkte: [
    tx('version.aehnliche_stellen_unter_profil_sind'),
    tx('version.suche_nach_stelle_2_48_sura_oder'),
    tx('version.unter_jeder_stelle_steht_wie_die'),
    tx('version.neuer_bereich_reihenfolge_81_faelle_in'),
    tx('version.von_den_fehlerstellen_fuehrt_ein_verweis')
  ] },
  { v: '1.7', datum: '2026-11-09', titel: tx('version.suche_und_aehnliche_stellen'), punkte: [
    tx('version.suche_im_ganzen_quran_ohne_vokale_auch'),
    tx('version.aehnliche_stellen_mutasabihat_unter'),
    tx('version.neuer_modus_unterscheiden_nur_die')
  ] },
  { v: '1.6', datum: '2026-11-09', titel: tx('version.klug_planen'), punkte: [
    tx('version.schwache_abschnitte_waehle_in_den'),
    tx('version.ruhetage_pro_wochentag_und_eine_pause'),
    tx('version.neue_auswertung_im_profil_fehlerarten')
  ] },
  { v: '1.5', datum: '2026-11-09', titel: tx('version.feinschliff_der_ueberschriften'), punkte: [
    tx('version.ain_und_hamza_in_der_umschrift'),
    tx('version.grosse_ueberschriften_etwas_enger')
  ] },
  { v: '1.4', datum: '2026-11-09', titel: tx('version.klarere_schrift'), punkte: [
    tx('version.echte_fette_schnitte_statt_kuenstlich'),
    tx('version.sieben_feste_schriftgroessen_statt_31'),
    tx('version.kleinste_beschriftungen_groesser_und')
  ] },
  { v: '1.3', datum: '2026-11-09', titel: tx('version.neues_zeichen'), punkte: [
    tx('version.itqan_hat_ein_neues_schlichtes_zeichen'),
    tx('version.es_ersetzt_die_laterne_auf_dem_home'),
    tx('version.hilfe_beim_aufdecken_heisst_jetzt_erstes'),
    tx('version.das_abhoeren_durch_eine_zweite_person')
  ] },
  { v: '1.2', datum: '2026-11-09', titel: tx('version.verlaesslich_pruefen'), punkte: [
    tx('version.vorige_aya_neu_bewerten_ein_fehltipp'),
    tx('version.doch_kein_fehler_fuehrt_nach_einem'),
    tx('version.angefangene_uebungen_bleiben_gespeichert'),
    tx('version.sofortkorrektur_die_ayat_mit_fehler'),
    tx('version.hilfe_wort_fuer_wort_statt_nur_des'),
    tx('version.eigener_tageswechsel_z_b_um_3_uhr_fuer'),
    tx('version.dezent_jemand_hoert_ab_oeffnet_den_text')
  ] },
  { v: '1.1', datum: '2026-11-09', titel: tx('version.schutz_und_testbetrieb'), punkte: [
    tx('version.profil_sichern_oeffnet_am_handy_das'),
    tx('version.vor_dem_laden_einer_sicherung_siehst_du'),
    tx('version.nach_sieben_tagen_ohne_sicherung'),
    tx('version.schnappschuesse_itqan_legt_taeglich_und'),
    tx('version.anleitung_zum_installieren_auf_dem_home'),
    tx('version.alle_seiten_speichern_zeigt_den_stand'),
    tx('version.versionsnummer_diese_neuigkeiten_und')
  ] },
  { v: '1.0', datum: '2026-11-09', titel: tx('version.ausgangsstand'), punkte: [
    tx('version.stand_der_sicherung_vor_dem_gutachten')
  ] }
];
