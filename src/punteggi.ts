// ============================================================================
// PUNTEGGI - Burraco
// ============================================================================
// Calcolo del valore in punti delle carte, delle combinazioni calate a terra
// (con bonus burraco sporco/pulito), del bonus di chiusura mano, e del
// controvalore delle carte rimaste in mano a fine mano.
// ============================================================================

import type { Carta } from './shuffle';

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
// 🏛️ Combinazioni calate a terra
// ----------------------------------------------------------------------------
export type TipoCombinazione = 'scala' | 'tris' | 'altro'; // estensibile

export interface Combinazione {
  id: string;
  carte: Carta[];
  tipo: TipoCombinazione;
}

// Una combinazione è "burraco" quando raggiunge 7 o più carte.
// È "pulito" se nessuna carta è un Jolly, "sporco" se contiene almeno un Jolly.
export function eBurraco(combinazione: Combinazione): boolean {
  return combinazione.carte.length >= 7;
}

export function eBurracoPulito(combinazione: Combinazione): boolean {
  return eBurraco(combinazione) && !combinazione.carte.some(c => c.tipo === 'Jolly');
}

export function eBurracoSporco(combinazione: Combinazione): boolean {
  return eBurraco(combinazione) && combinazione.carte.some(c => c.tipo === 'Jolly');
}

// ----------------------------------------------------------------------------
// 🎛️ Regole di variante — bonus configurabili, estensibili in futuro
// ----------------------------------------------------------------------------
// Ogni variante di gioco (Burraco Italiano, Tecla, ecc.) ha il proprio
// oggetto RegoleVariante. Oggi sono popolati solo i bonus standard; i campi
// opzionali sottostanti sono predisposti per varianti future (es. "burraco
// da 500/1000 punti") e restano `undefined` finché non vengono specificati
// — calcolaPunteggioCombinazione li ignora se assenti.
export interface RegoleVariante {
  nome: string; // es. "Burraco Italiano", "Tecla" — mostrato in lobby

  bonusBurracoSporco: number;
  bonusBurracoPulito: number;
  bonusChiusuraMano: number;

  // 🔧 Bonus opzionali per varianti future — da riempire quando le regole
  // specifiche di ciascuna variante saranno definite in dettaglio.
  bonusBurraco500?: number; // es. burraco con caratteristiche specifiche da 500 punti
  bonusBurraco1000?: number; // es. burraco con caratteristiche specifiche da 1000 punti
  bonusScalaReale?: number;
}

export const REGOLE_STANDARD: RegoleVariante = {
  nome: 'Burraco Italiano',
  bonusBurracoSporco: 100,
  bonusBurracoPulito: 200,
  bonusChiusuraMano: 100,
};

// ----------------------------------------------------------------------------
// 🧮 Punteggio di una singola combinazione (somma carte + eventuale bonus burraco)
// ----------------------------------------------------------------------------
export function calcolaPunteggioCombinazione(
  combinazione: Combinazione,
  regole: RegoleVariante = REGOLE_STANDARD
): number {
  const puntiCarte = combinazione.carte.reduce((tot, c) => tot + valoreCarta(c), 0);

  let bonus = 0;
  if (eBurracoPulito(combinazione)) {
    bonus = regole.bonusBurracoPulito;
  } else if (eBurracoSporco(combinazione)) {
    bonus = regole.bonusBurracoSporco;
  }

  return puntiCarte + bonus;
}

// ----------------------------------------------------------------------------
// 🧮 Punteggio totale di tutte le combinazioni calate a terra da un giocatore
// ----------------------------------------------------------------------------
export function calcolaPunteggioCombinazioni(
  combinazioni: Combinazione[],
  regole: RegoleVariante = REGOLE_STANDARD
): number {
  return combinazioni.reduce((tot, combo) => tot + calcolaPunteggioCombinazione(combo, regole), 0);
}

// ----------------------------------------------------------------------------
// 🧮 Controvalore: punti (negativi) delle carte rimaste in mano a fine mano
// ----------------------------------------------------------------------------
// Le carte rimaste in mano si "pagano": il loro valore va sottratto dal
// punteggio del giocatore/squadra.
export function calcolaControvalore(carteInMano: Carta[]): number {
  return carteInMano.reduce((tot, c) => tot + valoreCarta(c), 0);
}

// ----------------------------------------------------------------------------
// 🏆 Punteggio finale di un giocatore/squadra per una mano
// ----------------------------------------------------------------------------
export interface RisultatoMano {
  puntiCombinazioni: number;
  controvaloreMano: number;   // valore delle carte rimaste in mano (da sottrarre)
  bonusChiusura: number;      // 0 se non ha chiuso, altrimenti regole.bonusChiusuraMano
  totale: number;
}

export function calcolaRisultatoMano(
  combinazioni: Combinazione[],
  carteInMano: Carta[],
  haChiuso: boolean,
  regole: RegoleVariante = REGOLE_STANDARD
): RisultatoMano {
  const puntiCombinazioni = calcolaPunteggioCombinazioni(combinazioni, regole);
  const controvaloreMano = calcolaControvalore(carteInMano);
  const bonusChiusura = haChiuso ? regole.bonusChiusuraMano : 0;

  const totale = puntiCombinazioni - controvaloreMano + bonusChiusura;

  return { puntiCombinazioni, controvaloreMano, bonusChiusura, totale };
}
