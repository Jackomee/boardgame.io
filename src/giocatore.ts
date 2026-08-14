// ============================================================================
// GIOCATORE - Burraco
// ============================================================================
// Profilo giocatore, sistema di progressione livello, calcolo dello scambio
// punti a fine partita (basato sulla tabella ufficiale Victory Points della
// Federazione Gioco Burraco, 3 smazzate), affidabilità, preferenze verso
// altri giocatori.
// ============================================================================

// ----------------------------------------------------------------------------
// 👤 Profilo giocatore
// ----------------------------------------------------------------------------
export type PreferenzaGiocatore = 'neutro' | 'preferito' | 'evitato';

export interface Giocatore {
  id: string;
  nickname: string;
  email: string;
  avatar: string; // path/id di un avatar predefinito, oppure URL del crop caricato

  punteggioLivello: number; // parte da 0, non scende mai sotto zero
  livello: number;          // derivato da punteggioLivello

  vittorieTotali: number;
  sconfitteTotali: number;

  partiteTotali: number;         // include abbandoni/timeout
  partiteCompletateBene: number; // NON abbandonate né terminate per timeout
  affidabilita: number;          // percentuale 0-100, deriva da partiteCompletateBene/partiteTotali

  preferenze: Record<string, PreferenzaGiocatore>; // chiave = id altro giocatore
}

export function creaGiocatoreNuovo(id: string, nickname: string, email: string, avatar: string): Giocatore {
  return {
    id,
    nickname,
    email,
    avatar,
    punteggioLivello: 0,
    livello: 0,
    vittorieTotali: 0,
    sconfitteTotali: 0,
    partiteTotali: 0,
    partiteCompletateBene: 0,
    affidabilita: 100,
    preferenze: {},
  };
}

// ----------------------------------------------------------------------------
// 📈 Formula del livello: soglia cumulativa per salire da L a L+1 = 10 + 5*L
// ----------------------------------------------------------------------------
// livello 0 -> 1: 10 punti totali
// livello 1 -> 2: +15 (10+5*1) => soglia cumulativa 25
// livello 2 -> 3: +20 (10+5*2) => soglia cumulativa 45
// livello 3 -> 4: +25 (10+5*3) => soglia cumulativa 70
// ...
export function sogliaCumulativaPerLivello(livello: number): number {
  if (livello <= 0) return 0;
  let soglia = 0;
  for (let l = 0; l < livello; l++) {
    soglia += 10 + 5 * l;
  }
  return soglia;
}

export function calcolaLivelloDaPunteggio(punteggio: number): number {
  let livello = 0;
  while (punteggio >= sogliaCumulativaPerLivello(livello + 1)) {
    livello++;
  }
  return livello;
}

// ----------------------------------------------------------------------------
// 🏆 Tabella ufficiale Victory Points — Federazione Gioco Burraco (3 smazzate)
// ----------------------------------------------------------------------------
// Fasce sulla differenza di Match Points (punti-mano) tra vincitore e perdente.
// Il valore riportato è il V.P. del VINCITORE; per lo scambio zero-sum usiamo
// questo stesso valore anche per il perdente, con segno opposto (vedi sotto).
export interface FasciaVictoryPoints {
  differenzaMin: number;
  differenzaMax: number; // Infinity per l'ultima fascia
  victoryPointsVincitore: number;
}

export const TABELLA_VICTORY_POINTS: FasciaVictoryPoints[] = [
  { differenzaMin: 0, differenzaMax: 50, victoryPointsVincitore: 10 },
  { differenzaMin: 55, differenzaMax: 150, victoryPointsVincitore: 11 },
  { differenzaMin: 155, differenzaMax: 250, victoryPointsVincitore: 12 },
  { differenzaMin: 255, differenzaMax: 350, victoryPointsVincitore: 13 },
  { differenzaMin: 355, differenzaMax: 500, victoryPointsVincitore: 14 },
  { differenzaMin: 505, differenzaMax: 650, victoryPointsVincitore: 15 },
  { differenzaMin: 655, differenzaMax: 800, victoryPointsVincitore: 16 },
  { differenzaMin: 805, differenzaMax: 1000, victoryPointsVincitore: 17 },
  { differenzaMin: 1005, differenzaMax: 1250, victoryPointsVincitore: 18 },
  { differenzaMin: 1255, differenzaMax: 1500, victoryPointsVincitore: 19 },
  { differenzaMin: 1505, differenzaMax: Infinity, victoryPointsVincitore: 20 },
];

export function trovaVictoryPoints(differenzaMatchPoints: number): number {
  const differenzaAbs = Math.abs(differenzaMatchPoints);
  const fascia = TABELLA_VICTORY_POINTS.find(
    f => differenzaAbs >= f.differenzaMin && differenzaAbs <= f.differenzaMax
  );
  if (!fascia) {
    throw new Error(`Nessuna fascia trovata per differenza ${differenzaMatchPoints}`);
  }
  return fascia.victoryPointsVincitore;
}

// ----------------------------------------------------------------------------
// 🔁 Scambio punti-livello a fine partita (zero-sum)
// ----------------------------------------------------------------------------
// punti-livello vincitore = +V.P./10
// punti-livello perdente  = -V.P./10  (esattamente lo stesso valore, segno opposto)
//
// Per partite a 2 (coppie): differenzaMatchPoints = MP coppia A - MP coppia B
// Per partite a 3 giocatori: stesso meccanismo ma sui punteggi INDIVIDUALI
// (non più dimezzato per chi era in coppia — variante decisa: rapporto tra
// singoli giocatori)
export interface EsitoScambioPunti {
  victoryPoints: number;
  puntiLivelloVincitore: number;
  puntiLivelloPerdente: number;
}

export function calcolaScambioPunti(matchPointsVincitore: number, matchPointsPerdente: number): EsitoScambioPunti {
  const differenza = matchPointsVincitore - matchPointsPerdente;
  const victoryPoints = trovaVictoryPoints(differenza);
  const scambio = victoryPoints / 10;

  return {
    victoryPoints,
    puntiLivelloVincitore: scambio,
    puntiLivelloPerdente: -scambio,
  };
}

// ----------------------------------------------------------------------------
// 🔁 Scambio punti-livello — partita a 3 giocatori individuali
// ----------------------------------------------------------------------------
// La tabella Victory Points a fasce (pensata per 2 linee) non è adatta: con
// tre giocatori le percentuali/differenze sarebbero sempre molto vicine.
// Si usa invece un valore fisso: il vincitore (chi raggiunge per primo il
// punteggio di fine partita, o ha il punteggio più alto in partita secca)
// prende +VALORE_FISSO_VINCITORE_3P, i due perdenti si dividono la perdita
// in parti uguali, così la somma netta dello scambio è zero.
export const VALORE_FISSO_VINCITORE_3P = 1.0;

export interface EsitoScambioPunti3Giocatori {
  puntiLivelloVincitore: number;
  puntiLivelloPerdenti: number; // valore identico per entrambi i perdenti
}

export function calcolaScambioPunti3Giocatori(): EsitoScambioPunti3Giocatori {
  return {
    puntiLivelloVincitore: VALORE_FISSO_VINCITORE_3P,
    puntiLivelloPerdenti: -VALORE_FISSO_VINCITORE_3P / 2,
  };
}

// ----------------------------------------------------------------------------
// ➗ Divisione punti di coppia — partita a 3 (i due in linea contro il solista)
// ----------------------------------------------------------------------------
// Il punteggio di linea (calcolaRisultatoMano) va diviso in parti uguali tra
// i due componenti della coppia. Essendo i punti-carta sempre multipli di 5,
// un totale non divisibile per 2 in modo pulito lascia un resto di 5 punti
// indivisibile: va assegnato a UNO dei due, alternando rispetto all'ultima
// volta in cui si è verificato lo stesso caso per quella stessa coppia.
export interface DivisionePuntiCoppia {
  puntiGiocatoreA: number;
  puntiGiocatoreB: number;
  restoAssegnatoA: boolean; // true se il resto (se presente) è andato ad A questa volta
}

export function dividiPuntiCoppia(
  puntiTotaliLinea: number,
  ultimoRestoAssegnatoAdA: boolean | null // null se non si è mai verificato un resto per questa coppia
): DivisionePuntiCoppia {
  const segno = puntiTotaliLinea < 0 ? -1 : 1;
  const assoluto = Math.abs(puntiTotaliLinea);

  const meta = Math.floor(assoluto / 2);
  const resto = assoluto - meta * 2; // 0 se divisibile per 2, altrimenti 5 (dato che i punti sono multipli di 5)

  if (resto === 0) {
    return {
      puntiGiocatoreA: segno * meta,
      puntiGiocatoreB: segno * meta,
      restoAssegnatoA: false,
    };
  }

  // Alterna: se l'ultima volta il resto è andato ad A, questa volta va a B, e viceversa.
  // Se non si è mai verificato prima (null), assegniamo ad A come default di partenza.
  const restoVaAdA = ultimoRestoAssegnatoAdA === null ? true : !ultimoRestoAssegnatoAdA;

  return {
    puntiGiocatoreA: segno * (meta + (restoVaAdA ? resto : 0)),
    puntiGiocatoreB: segno * (meta + (!restoVaAdA ? resto : 0)),
    restoAssegnatoA: restoVaAdA,
  };
}

// ----------------------------------------------------------------------------
// 🎯 Applicazione dell'esito partita al profilo giocatore
// ----------------------------------------------------------------------------
export type EsitoPartita = 'vittoria' | 'sconfitta';
export type MotivoFinePartita = 'completata' | 'abbandono_volontario' | 'timeout';

export function applicaEsitoPartita(
  giocatore: Giocatore,
  esito: EsitoPartita,
  puntiLivelloDaApplicare: number, // già calcolato con calcolaScambioPunti, con segno corretto
  motivoFine: MotivoFinePartita
): Giocatore {
  const nuovoPunteggio = Math.max(0, giocatore.punteggioLivello + puntiLivelloDaApplicare);
  const nuovoLivello = calcolaLivelloDaPunteggio(nuovoPunteggio);

  const partiteTotali = giocatore.partiteTotali + 1;
  const completataBene = motivoFine === 'completata';
  const partiteCompletateBene = giocatore.partiteCompletateBene + (completataBene ? 1 : 0);
  const affidabilita = (partiteCompletateBene / partiteTotali) * 100;

  return {
    ...giocatore,
    punteggioLivello: nuovoPunteggio,
    livello: nuovoLivello,
    vittorieTotali: giocatore.vittorieTotali + (esito === 'vittoria' ? 1 : 0),
    sconfitteTotali: giocatore.sconfitteTotali + (esito === 'sconfitta' ? 1 : 0),
    partiteTotali,
    partiteCompletateBene,
    affidabilita,
  };
}

// ----------------------------------------------------------------------------
// 🤝 Preferenze verso altri giocatori
// ----------------------------------------------------------------------------
export function impostaPreferenza(
  giocatore: Giocatore,
  idAltroGiocatore: string,
  preferenza: PreferenzaGiocatore
): Giocatore {
  return {
    ...giocatore,
    preferenze: {
      ...giocatore.preferenze,
      [idAltroGiocatore]: preferenza,
    },
  };
}

export function getPreferenza(giocatore: Giocatore, idAltroGiocatore: string): PreferenzaGiocatore {
  return giocatore.preferenze[idAltroGiocatore] ?? 'neutro';
}
