// ============================================================================
// PUNTEGGI - Burraco
// ============================================================================
// Calcolo del valore in punti delle carte, del punteggio delle combinazioni
// calate a terra (usando il motore di riconoscimento pattern qui sotto), del
// bonus di chiusura mano, e del controvalore delle carte rimaste in mano a
// fine mano.
//
// Il TIPO di combinazione (base/sporco/pulito/semipulito/super/reale) e le
// regole di ammissibilità per variante vivono in varianti.ts (RegoleVariante,
// dati puri condivisi con G e con il bot). Questo file si occupa SOLO del
// calcolo punti, non della validazione/ammissibilità delle mosse.
// ============================================================================

import type { Carta } from './shuffle';
import type { RegoleVariante } from './varianti';

// ----------------------------------------------------------------------------
// 🃏 Valore in punti di una singola carta
// ----------------------------------------------------------------------------
export function valoreCarta(carta: Carta): number {
  if (carta.tipo === 'Jolly') return 30;
  if (carta.valore === 1) return 15;       // Asso
  if (carta.tipo === 'Pinella') return 20; // 2 (pinella)
  if (carta.valore >= 8 && carta.valore <= 13) return 10; // 8, 9, 10, J, Q, K
  if (carta.valore >= 3 && carta.valore <= 7) return 5;   // 3, 4, 5, 6, 7
  throw new Error(`Carta non riconosciuta per il calcolo punti: ${JSON.stringify(carta)}`);
}

// ----------------------------------------------------------------------------
// 🏛️ Combinazioni calate a terra (rappresentazione dati)
// ----------------------------------------------------------------------------
export type FamigliaCombinazione = 'scala' | 'pari_valore';

export interface Combinazione {
  id: string;
  carte: Carta[];
  famiglia: FamigliaCombinazione; // "scala" o "pari_valore" — vedi VARIANTI_DI_GIOCO.md
}

// ----------------------------------------------------------------------------
// 🎯 Riconoscimento pari-valore (base/sporco/pulito) — vedi
// riconoscimento-combinazioni originale, ora integrato qui. Il motore delle
// SCALE (contiguità, range assoluti Super/Reale, semipulito) non è ancora
// scritto — quando lo sarà, andrà anch'esso qui o in un modulo dedicato
// importato da qui.
// ----------------------------------------------------------------------------
export type LivelloCombinazione = 'pulito' | 'sporco' | 'base' | 'non_valida';

export interface RisultatoRiconoscimento {
  livello: LivelloCombinazione;
  valore: number | null;
  numeroCarteVere: number;
  numeroWildcard: number;
  bonusSoglia: number; // bonus a soglie di quantità (es. Classico/Assi), 0 se non applicabile
  motivoNonValida?: string;
}

function eWildcardInCombinazione(carta: Carta, valoreCombinazione: number): boolean {
  if (carta.tipo === 'Jolly') return true;
  if (carta.tipo === 'Pinella') return valoreCombinazione !== 2;
  return false;
}

export function riconosciCombinazionePariValore(carte: Carta[]): RisultatoRiconoscimento {
  if (carte.length < 3) {
    return { livello: 'non_valida', valore: null, numeroCarteVere: 0, numeroWildcard: 0, bonusSoglia: 0, motivoNonValida: 'Servono almeno 3 carte per una combinazione.' };
  }

  const tuttiJolly = carte.every(c => c.tipo === 'Jolly');
  if (tuttiJolly) {
    return { livello: 'non_valida', valore: null, numeroCarteVere: 0, numeroWildcard: carte.length, bonusSoglia: 0, motivoNonValida: 'Una combinazione di soli Jolly non è mai ammessa.' };
  }

  const cartaConValore = carte.find(c => c.tipo !== 'Jolly');
  if (!cartaConValore) {
    return { livello: 'non_valida', valore: null, numeroCarteVere: 0, numeroWildcard: carte.length, bonusSoglia: 0, motivoNonValida: 'Impossibile determinare il valore.' };
  }
  const valoreCombinazione = cartaConValore.valore;

  // Regola generale valida in TUTTE le varianti: la combinazione di 2
  // (pinelle) non è mai ammessa (vedi VARIANTI_DI_GIOCO.md).
  if (valoreCombinazione === 2) {
    return { livello: 'non_valida', valore: 2, numeroCarteVere: 0, numeroWildcard: 0, bonusSoglia: 0, motivoNonValida: 'La combinazione di pinelle (valore 2) non è mai ammessa.' };
  }

  const carteVere = carte.filter(c => !eWildcardInCombinazione(c, valoreCombinazione));
  const carteWildcard = carte.filter(c => eWildcardInCombinazione(c, valoreCombinazione));

  const tutteStessoValore = carteVere.every(c => c.valore === valoreCombinazione);
  if (!tutteStessoValore) {
    return { livello: 'non_valida', valore: null, numeroCarteVere: carteVere.length, numeroWildcard: carteWildcard.length, bonusSoglia: 0, motivoNonValida: 'Le carte non condividono tutte lo stesso valore.' };
  }

  // Tetto fisico: max 8 carte pulite, max 9 se sporca (2 mazzi × 4 semi = 8 copie max per valore)
  if (carteWildcard.length === 0 && carte.length > 8) {
    return { livello: 'non_valida', valore: valoreCombinazione, numeroCarteVere: carteVere.length, numeroWildcard: 0, bonusSoglia: 0, motivoNonValida: 'Superato il limite fisico di 8 carte pulite dello stesso valore.' };
  }
  if (carteWildcard.length >= 1 && carte.length > 9) {
    return { livello: 'non_valida', valore: valoreCombinazione, numeroCarteVere: carteVere.length, numeroWildcard: carteWildcard.length, bonusSoglia: 0, motivoNonValida: 'Superato il limite fisico di 9 carte (8 vere + wildcard).' };
  }

  // Massimo 1 wildcard attiva per combinazione
  if (carteWildcard.length > 1) {
    return { livello: 'non_valida', valore: valoreCombinazione, numeroCarteVere: carteVere.length, numeroWildcard: carteWildcard.length, bonusSoglia: 0, motivoNonValida: 'Massimo una wildcard attiva ammessa per combinazione.' };
  }

  const totaleCarte = carte.length;
  const haWildcard = carteWildcard.length === 1;

  let livello: LivelloCombinazione;
  if (totaleCarte >= 7 && !haWildcard) {
    livello = 'pulito';
  } else if (totaleCarte >= 7 && haWildcard) {
    livello = 'sporco';
  } else {
    livello = 'base';
  }

  return { livello, valore: valoreCombinazione, numeroCarteVere: carteVere.length, numeroWildcard: carteWildcard.length, bonusSoglia: 0 };
}

/**
 * Riconoscimento filtrato per variante: applica esclusioni di valore,
 * restrizioni, ammissibilità del tipo, retrocessione al livello più alto
 * disponibile, e calcolo del bonus a soglie (es. Classico/Assi).
 */
export function riconosciCombinazionePariValorePerVariante(
  carte: Carta[],
  regole: RegoleVariante
): RisultatoRiconoscimento {
  const risultatoBase = riconosciCombinazionePariValore(carte);

  if (!regole.combinazioniAmmesse) {
    return { ...risultatoBase, livello: 'non_valida', bonusSoglia: 0, motivoNonValida: 'Le combinazioni pari-valore non sono ammesse in questa variante.' };
  }

  if (risultatoBase.livello === 'non_valida' || risultatoBase.valore === null) {
    return risultatoBase;
  }

  if (regole.combinazioniValoriEsclusi.includes(risultatoBase.valore)) {
    return { ...risultatoBase, livello: 'non_valida', bonusSoglia: 0, motivoNonValida: `Il valore ${risultatoBase.valore} è escluso dalle combinazioni in questa variante.` };
  }

  if (regole.combinazioniValoriRistretti && !regole.combinazioniValoriRistretti.includes(risultatoBase.valore)) {
    return { ...risultatoBase, livello: 'non_valida', bonusSoglia: 0, motivoNonValida: `Questa variante ammette combinazioni pari-valore solo per i valori: ${regole.combinazioniValoriRistretti.join(', ')}.` };
  }

  let livelloFinale = risultatoBase.livello;
  if (livelloFinale === 'pulito' && !regole.livelliAmmessi.includes('pulito')) {
    livelloFinale = 'base';
  }
  if (livelloFinale === 'sporco' && !regole.livelliAmmessi.includes('sporco')) {
    livelloFinale = 'base';
  }

  let bonusSoglia = 0;
  for (const s of regole.combinazioniBonusSoglie) {
    if (carte.length >= s.soglia) bonusSoglia += s.bonus;
  }

  return { ...risultatoBase, livello: livelloFinale, bonusSoglia };
}

// ----------------------------------------------------------------------------
// 🧮 Punteggio di una singola combinazione (somma carte + eventuale bonus)
// ----------------------------------------------------------------------------
// NOTA: oggi gestisce correttamente il calcolo per le combinazioni pari-
// valore (famiglia 'pari_valore'). Il calcolo per le scale userà lo stesso
// principio (somma carte + bonus dipendente dal livello) una volta che il
// motore di riconoscimento scale sarà scritto — punti fermi già validi:
// sporco=100, pulito=200 (bonus fissi, indipendenti dalla famiglia).
const BONUS_PER_LIVELLO: Record<LivelloCombinazione, number> = {
  base: 0,
  sporco: 100,
  pulito: 200,
  non_valida: 0,
};

export function calcolaPunteggioCombinazione(
  combinazione: Combinazione,
  regole: RegoleVariante
): number {
  const puntiCarte = combinazione.carte.reduce((tot, c) => tot + valoreCarta(c), 0);

  let bonus = 0;
  if (combinazione.famiglia === 'pari_valore') {
    const risultato = riconosciCombinazionePariValorePerVariante(combinazione.carte, regole);
    bonus = BONUS_PER_LIVELLO[risultato.livello] + risultato.bonusSoglia;
  }
  // TODO: famiglia 'scala' — da collegare quando il motore scale sarà pronto

  return puntiCarte + bonus;
}

// ----------------------------------------------------------------------------
// 🧮 Punteggio totale di tutte le combinazioni calate a terra da un giocatore
// ----------------------------------------------------------------------------
export function calcolaPunteggioCombinazioni(
  combinazioni: Combinazione[],
  regole: RegoleVariante
): number {
  return combinazioni.reduce((tot, combo) => tot + calcolaPunteggioCombinazione(combo, regole), 0);
}

// ----------------------------------------------------------------------------
// 🧮 Controvalore: punti (negativi) delle carte rimaste in mano a fine mano
// ----------------------------------------------------------------------------
export function calcolaControvalore(carteInMano: Carta[]): number {
  return carteInMano.reduce((tot, c) => tot + valoreCarta(c), 0);
}

// ----------------------------------------------------------------------------
// 🏆 Punteggio finale di un giocatore/squadra per una mano
// ----------------------------------------------------------------------------
export interface RisultatoMano {
  puntiCombinazioni: number;
  controvaloreMano: number;
  bonusChiusura: number;
  totale: number;
}

const BONUS_CHIUSURA_FISSO = 100; // vedi FLUSSO_GIOCO.md sezione 8

export function calcolaRisultatoMano(
  combinazioni: Combinazione[],
  carteInMano: Carta[],
  haChiuso: boolean,
  regole: RegoleVariante
): RisultatoMano {
  const puntiCombinazioni = calcolaPunteggioCombinazioni(combinazioni, regole);
  const controvaloreMano = calcolaControvalore(carteInMano);
  const bonusChiusura = haChiuso ? BONUS_CHIUSURA_FISSO : 0;

  const totale = puntiCombinazioni - controvaloreMano + bonusChiusura;

  return { puntiCombinazioni, controvaloreMano, bonusChiusura, totale };
}

// ----------------------------------------------------------------------------
// Creazione e aggiornamento combinazioni (usate dalle mosse in game.ts)
// ----------------------------------------------------------------------------

/**
 * Valida un array di carte e, se formano una combinazione pari-valore valida
 * per la variante, restituisce l'oggetto Combinazione pronto da calare.
 * Restituisce null se la combinazione non e valida.
 */
export function creaCombinazione(
  id: string,
  carte: Carta[],
  regole: RegoleVariante
): Combinazione | null {
  if (!carte || carte.length < 3) return null;
  const risultato = riconosciCombinazionePariValorePerVariante(carte, regole);
  if (risultato.livello === 'non_valida') return null;
  return {
    id,
    carte: [...carte],
    famiglia: 'pari_valore',
  };
}

export interface EsitoAttaccoCarte {
  possibile: boolean;
  combinazioneAggiornata?: Combinazione;
  errore?: string;
}

/**
 * Verifica se una o piu carte possono essere attaccate a una combinazione
 * esistente (riunisce le carte e ri-valida). Restituisce la combinazione
 * aggiornata se possibile, altrimenti { possibile: false }.
 */
export function puoAttaccareCarte(
  combinazioneEsistente: Combinazione,
  nuoveCarte: Carta[],
  regole: RegoleVariante
): EsitoAttaccoCarte {
  if (!nuoveCarte || nuoveCarte.length === 0) {
    return { possibile: false, errore: 'Nessuna carta selezionata da attaccare.' };
  }
  const tutte = [...combinazioneEsistente.carte, ...nuoveCarte];
  const aggiornata = creaCombinazione(combinazioneEsistente.id, tutte, regole);
  if (!aggiornata) {
    return { possibile: false, errore: 'Le carte non possono essere attaccate a questa combinazione.' };
  }
  return { possibile: true, combinazioneAggiornata: aggiornata };
}

// Utility per riconoscere jolly/pinella/matta (usate da game.ts per i vincoli)
export function isJolly(c: Carta): boolean {
  return c.tipo === 'Jolly';
}
export function isPinella(c: Carta): boolean {
  return c.tipo === 'Pinella';
}
export function isMatta(c: Carta): boolean {
  return isJolly(c) || isPinella(c);
}
