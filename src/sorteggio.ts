import type { Carta } from './shuffle';

// ============================================================================
// SORTEGGIO INIZIALE — determinazione del giocatore di mano
// ============================================================================
// Vedi FLUSSO_GIOCO.md sezione 2.1: si distribuisce una carta scoperta a
// testa, vince chi ha il valore-burraco più alto (Jolly > pinella > Asso >
// K > ... > 3). In caso di parità tra due o più giocatori, si ripete
// l'intera operazione.

// Gerarchia di forza per il sorteggio: più alto il numero, più forte la
// carta. Jolly > Pinella (2) > Asso > K > Q > J > 10 > ... > 3, secondo la
// gerarchia già definita in FLUSSO_GIOCO.md sezione 2.1.
function forzaCartaSorteggio(carta: Carta): number {
  if (carta.tipo === 'Jolly') return 15;
  if (carta.tipo === 'Pinella') return 14;
  if (carta.valore === 1) return 13; // Asso, subito sotto la pinella
  if (carta.valore === 13) return 12; // K
  if (carta.valore === 12) return 11; // Q
  if (carta.valore === 11) return 10; // J
  return carta.valore - 1; // 10 -> 9, 9 -> 8, ... 3 -> 2 (tutti sotto le figure)
}

export interface RisultatoSorteggio {
  carte: Record<string, Carta>; // playerID -> carta scoperta
  vincitorePlayerId: string | null; // null se parità, va ripetuto
  parimerito: string[]; // playerID dei giocatori in parità, vuoto se c'è un vincitore netto
}

/**
 * Determina il vincitore del sorteggio dato un set di carte, una per
 * giocatore. Restituisce il vincitore se univoco, altrimenti la lista dei
 * giocatori in parità (da usare per ripetere il sorteggio).
 */
export function determinaVincitoreSorteggio(carte: Record<string, Carta>): RisultatoSorteggio {
  const playerIds = Object.keys(carte);
  const forze = playerIds.map(id => ({ id, forza: forzaCartaSorteggio(carte[id]) }));

  const forzaMassima = Math.max(...forze.map(f => f.forza));
  const vincitoriPossibili = forze.filter(f => f.forza === forzaMassima).map(f => f.id);

  if (vincitoriPossibili.length === 1) {
    return { carte, vincitorePlayerId: vincitoriPossibili[0], parimerito: [] };
  }

  return { carte, vincitorePlayerId: null, parimerito: vincitoriPossibili };
}
