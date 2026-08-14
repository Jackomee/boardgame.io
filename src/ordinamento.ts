import type { Carta } from './game';

// ============================================================================
// ORDINAMENTO MANO
// ============================================================================
// Due criteri (valore, seme), ciascuno con toggle discendente/ascendente.
// Le pinelle (2) restano nella loro posizione NATURALE di valore/seme (cioè
// come un normale "2"), non ordinate per il loro valore-punti (20), che
// serve solo per il conteggio finale — vedi FLUSSO_GIOCO.md sezione 3.
// I jolly vengono sempre in fondo nell'ordine per valore (carta più forte),
// e raggruppati a parte nell'ordine per seme.

const ORDINE_SEMI: Record<string, number> = {
  Cuori: 0,
  Quadri: 1,
  Fiori: 2,
  Picche: 3,
};

function chiaveValore(carta: Carta): number {
  // Il Jolly ha valore 0 nei dati grezzi — lo trattiamo come il più alto in
  // ordine "naturale" di gioco (Jolly > Asso > K > ... > 3), così
  // l'ordinamento per valore rispetta la gerarchia di forza delle carte.
  if (carta.tipo === 'Jolly') return 14;
  if (carta.valore === 1) return 13; // Asso: alto, ma sotto il Jolly
  return carta.valore; // pinella (2) resta 2, K/Q/J restano 13/12/11, ecc.
}

function chiaveSeme(carta: Carta): number {
  if (carta.tipo === 'Jolly') return 4; // dopo tutti i semi reali
  return ORDINE_SEMI[carta.seme] ?? 5;
}

export type CriterioOrdinamento = 'valore' | 'seme';
export type DirezioneOrdinamento = 'discendente' | 'ascendente';

export function ordinaMano(
  mano: Carta[],
  criterio: CriterioOrdinamento,
  direzione: DirezioneOrdinamento
): Carta[] {
  const copia = [...mano];

  copia.sort((a, b) => {
    let diff: number;
    if (criterio === 'valore') {
      diff = chiaveValore(a) - chiaveValore(b);
      if (diff === 0) diff = chiaveSeme(a) - chiaveSeme(b); // criterio secondario stabile
    } else {
      diff = chiaveSeme(a) - chiaveSeme(b);
      if (diff === 0) diff = chiaveValore(a) - chiaveValore(b);
    }
    return direzione === 'discendente' ? -diff : diff;
  });

  return copia;
}
