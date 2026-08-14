import type { Carta } from './game';

// ============================================================================
// MAPPING CARTA -> FILE SVG
// ============================================================================
// Set aggiornato (12 agosto 2026) — nomenclatura nuova, leggera, uniforme,
// stile convenzione poker standard:
// - Numeriche 2-9:   {valore}{seme}     es. 2C, 7H
// - Dieci:           T{seme}            es. TD, TH   (T = Ten, NON "10")
// - Asso/Figure:     {lettera}{seme}    es. AS, JS, QD, KC
// - Jolly:           1J (rosso), 2J (nero)
// - Dorsi:           1B (rosso), 2B (blu)
// - Semi abbreviati: C=Club(Fiori) D=Diamond(Quadri) H=Heart(Cuori) S=Spade(Picche)
// - Asso = "A", Dieci = "T", Fante = "J", Donna = "Q", Re = "K"
//
// File in public/cards/. L'interfaccia Carta usa seme in italiano e i campi
// dorso/colore per jolly — questo modulo fa da ponte con la nomenclatura dei
// file.
//
// NOTA STORICA: la versione precedente di questo modulo usava una
// nomenclatura diversa (heart_1, king_spade, con ordine invertito per le
// figure) legata a un primo set di SVG più pesante, ora sostituito. Una
// versione intermedia usava "10D" per il dieci — CORRETTO in "TD" (12
// agosto, seconda correzione) per allinearsi alla convenzione poker che il
// set reale usa.

const SEME_A_LETTERA: Record<string, string> = {
  Cuori: 'H',
  Quadri: 'D',
  Fiori: 'C',
  Picche: 'S',
};

const VALORE_A_LETTERA: Record<number, string> = {
  1: 'A',
  10: 'T',
  11: 'J',
  12: 'Q',
  13: 'K',
};

/**
 * Restituisce il nome file (SENZA estensione .svg e senza path) per una
 * data carta, secondo la convenzione uniforme {valore/figura}{seme}.
 */
export function nomeFileCarta(carta: Carta): string {
  if (carta.tipo === 'Jolly') {
    // colore è 'rosso' | 'nero' sull'interfaccia Carta (vedi shuffle.ts)
    return carta.colore === 'rosso' ? '1J' : '2J';
  }

  const lettereSeme = SEME_A_LETTERA[carta.seme];
  if (!lettereSeme) {
    throw new Error(`Seme non riconosciuto per il mapping SVG: ${carta.seme}`);
  }

  // Asso (1), Dieci (10) e figure (11-13) usano una lettera; 2-9 il numero
  const parteValore = VALORE_A_LETTERA[carta.valore] ?? carta.valore.toString();

  return `${parteValore}${lettereSeme}`;
}

/**
 * Restituisce il nome file per il dorso di una carta, in base al campo
 * `dorso` ('rosso' | 'blu') già presente sull'interfaccia Carta.
 */
export function nomeFileDorso(carta: Carta): string {
  return carta.dorso === 'rosso' ? '1B' : '2B';
}

/**
 * Path pubblico completo per il fronte di una carta.
 * I file vivono in public/cards/.
 */
export function pathCartaSvg(carta: Carta): string {
  return `/cards/${nomeFileCarta(carta)}.svg`;
}

/**
 * Path pubblico completo per il dorso di una carta.
 */
export function pathDorsoSvg(carta: Carta): string {
  return `/cards/${nomeFileDorso(carta)}.svg`;
}
