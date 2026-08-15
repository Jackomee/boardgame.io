// ============================================================================
// RICONOSCIMENTO COMBINAZIONI (pari valore)
// ============================================================================
// Motore di riconoscimento per le combinazioni "pari valore" (es. più 7 di
// semi diversi calati insieme) — vedi VARIANTI_DI_GIOCO.md per la
// definizione di "Combinazione" vs "Scala" e la tabella ufficiale delle
// varianti.
//
// Principio "stateless": data una lista di carte + le regole della
// variante attiva, il motore restituisce SEMPRE la classificazione più
// favorevole disponibile per quella variante in quel preciso istante — non
// tiene traccia di uno stato precedente. Se le carte cambiano (es. si
// aggiunge un asso a un burraco esistente), si richiama la stessa funzione
// da capo sul nuovo set di carte.
// ============================================================================

import type { Carta } from './shuffle';

// ----------------------------------------------------------------------------
// 🏷️ Livelli di classificazione per le combinazioni pari-valore
// ----------------------------------------------------------------------------
// Ordine dal più alto al più basso — vedi VARIANTI_DI_GIOCO.md: per le
// combinazioni pari-valore il ventaglio è limitato a questi 3 livelli
// (niente semipulito/super/reale, che esistono solo per le scale).
export type LivelloCombinazione = 'pulito' | 'sporco' | 'base' | 'non_valida';

export interface RisultatoRiconoscimentoCombinazione {
  livello: LivelloCombinazione;
  valore: number | null;       // il valore delle carte (es. 7), null se non_valida
  numeroCarteVere: number;
  numeroWildcard: number;
  motivoNonValida?: string;    // solo se livello === 'non_valida', utile per messaggi UI/debug
}

// ----------------------------------------------------------------------------
// 🃏 Determina se una carta è una wildcard IN QUESTO CONTESTO
// ----------------------------------------------------------------------------
// Il Jolly è sempre wildcard. La pinella (2) è wildcard SOLO quando non
// corrisponde al valore che la combinazione richiede — cioè quando viene
// usata per "impersonare" un valore diverso da 2. In una combinazione
// pari-valore di, es., valore 7, una pinella presente sarebbe usata come
// wildcard per rappresentare un "7" (dato che il suo valore reale è 2, non
// corrisponde al valore della combinazione). Se la combinazione È di
// valore 2, la pinella è una carta vera (il "2" è il suo valore naturale),
// non una wildcard.
function eWildcardInCombinazione(carta: Carta, valoreCombinazione: number): boolean {
  if (carta.tipo === 'Jolly') return true;
  if (carta.tipo === 'Pinella') return valoreCombinazione !== 2;
  return false;
}

// ----------------------------------------------------------------------------
// 🎯 Riconoscimento base: dato un set di carte, che livello raggiungono?
// ----------------------------------------------------------------------------
// NOTA: questa funzione determina il livello "oggettivo" massimo che le
// carte giustificano, SENZA ancora filtrare per cosa la variante ammette.
// Il filtro per variante avviene in riconosciCombinazionePerVariante, sotto.
export function riconosciCombinazione(carte: Carta[]): RisultatoRiconoscimentoCombinazione {
  if (carte.length < 3) {
    return {
      livello: 'non_valida',
      valore: null,
      numeroCarteVere: 0,
      numeroWildcard: 0,
      motivoNonValida: 'Servono almeno 3 carte per una combinazione.',
    };
  }

  // Regola generale: una combinazione di soli Jolly non è mai ammessa (i
  // Jolly non hanno un valore reale proprio su cui basare una combinazione).
  const tuttiJolly = carte.every(c => c.tipo === 'Jolly');
  if (tuttiJolly) {
    return {
      livello: 'non_valida',
      valore: null,
      numeroCarteVere: 0,
      numeroWildcard: carte.length,
      motivoNonValida: 'Una combinazione di soli Jolly non è mai ammessa.',
    };
  }

  // Determiniamo il "valore della combinazione" dalla prima carta non-Jolly
  // (i Jolly non hanno un valore reale proprio).
  const cartaConValore = carte.find(c => c.tipo !== 'Jolly');
  if (!cartaConValore) {
    // Non dovrebbe mai accadere qui (il caso tuttiJolly sopra lo intercetta
    // già), ma la guardia resta per sicurezza.
    return {
      livello: 'non_valida',
      valore: null,
      numeroCarteVere: 0,
      numeroWildcard: carte.length,
      motivoNonValida: 'Impossibile determinare il valore: nessuna carta con valore reale presente.',
    };
  }
  const valoreCombinazione = cartaConValore.valore;

  // Regola generale valida in TUTTE le varianti (VARIANTI_DI_GIOCO.md):
  // la combinazione di 2 (pinelle) non è MAI ammessa, in nessuna variante.
  // Le pinelle sono riservate al ruolo di wildcard, non possono formare una
  // combinazione "di se stesse".
  if (valoreCombinazione === 2) {
    return {
      livello: 'non_valida',
      valore: 2,
      numeroCarteVere: 0,
      numeroWildcard: 0,
      motivoNonValida: 'La combinazione di pinelle (valore 2) non è mai ammessa.',
    };
  }

  // Verifica che tutte le carte "vere" (non wildcard in questo contesto)
  // condividano davvero lo stesso valore della combinazione.
  const carteVere = carte.filter(c => !eWildcardInCombinazione(c, valoreCombinazione));
  const carteWildcard = carte.filter(c => eWildcardInCombinazione(c, valoreCombinazione));

  const tutteStessoValore = carteVere.every(c => c.valore === valoreCombinazione);
  if (!tutteStessoValore) {
    return {
      livello: 'non_valida',
      valore: null,
      numeroCarteVere: carteVere.length,
      numeroWildcard: carteWildcard.length,
      motivoNonValida: 'Le carte non condividono tutte lo stesso valore.',
    };
  }

  // Regola del tetto fisico (vedi VARIANTI_DI_GIOCO.md): max 8 carte pulite,
  // max 9 se sporca (8 vere + 1 wildcard) — dato che esistono al massimo 8
  // copie di ciascun valore nel mazzo (2 mazzi × 4 semi).
  if (carteWildcard.length === 0 && carte.length > 8) {
    return {
      livello: 'non_valida',
      valore: valoreCombinazione,
      numeroCarteVere: carteVere.length,
      numeroWildcard: 0,
      motivoNonValida: 'Superato il limite fisico di 8 carte pulite dello stesso valore.',
    };
  }
  if (carteWildcard.length >= 1 && carte.length > 9) {
    return {
      livello: 'non_valida',
      valore: valoreCombinazione,
      numeroCarteVere: carteVere.length,
      numeroWildcard: carteWildcard.length,
      motivoNonValida: 'Superato il limite fisico di 9 carte (8 vere + wildcard) dello stesso valore.',
    };
  }

  // Massimo 1 wildcard "attiva" per combinazione (stessa regola delle
  // scale, vedi VARIANTI_DI_GIOCO.md punto 5). Nelle combinazioni pari-
  // valore, la pinella "naturale" può esistere solo se la combinazione è
  // di valore 2 — in quel caso NON è wildcard (eWildcardInCombinazione
  // l'ha già esclusa da carteWildcard). Quindi qui contiamo solo le
  // wildcard davvero attive.
  if (carteWildcard.length > 1) {
    return {
      livello: 'non_valida',
      valore: valoreCombinazione,
      numeroCarteVere: carteVere.length,
      numeroWildcard: carteWildcard.length,
      motivoNonValida: 'Massimo una wildcard attiva ammessa per combinazione.',
    };
  }

  // Classificazione: pulito se ≥7 carte senza wildcard, sporco se ≥7 con
  // esattamente 1 wildcard, altrimenti "base" (tris o gruppo di 3-6 carte).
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

  return {
    livello,
    valore: valoreCombinazione,
    numeroCarteVere: carteVere.length,
    numeroWildcard: carteWildcard.length,
  };
}

// ----------------------------------------------------------------------------
// 🎛️ Riconoscimento filtrato per variante
// ----------------------------------------------------------------------------
// Applica la regola "classificazione dinamica al livello più alto
// DISPONIBILE per la variante" (vedi VARIANTI_DI_GIOCO.md, note sulla
// tabella ufficiale): se il livello oggettivo (es. "pulito") non è ammesso
// da questa variante per le combinazioni, si retrocede al livello
// immediatamente inferiore ammesso, MAI si rifiuta semplicemente la
// combinazione se un livello base è comunque raggiungibile.
//
// Usa RegoleVariante (regole-varianti.ts) — dati puri, la stessa struttura
// che vive dentro G e che userà anche il bot (ai.enumerate).
import type { RegoleVariante } from './regole-varianti';

export interface RisultatoRiconoscimentoCombinazionePerVariante extends RisultatoRiconoscimentoCombinazione {
  bonusSoglia: number; // bonus extra a soglie di quantità (es. Classico/Assi), 0 se non applicabile
}

export function riconosciCombinazionePerVariante(
  carte: Carta[],
  regole: RegoleVariante
): RisultatoRiconoscimentoCombinazionePerVariante {
  const risultatoBase = riconosciCombinazione(carte);

  // Le combinazioni pari-valore potrebbero non essere ammesse affatto in
  // questa variante (STBL, Bloccato, Reale — vedi tabella ufficiale: "NON
  // VALIDO" senza parentesi, non solo "vale meno").
  if (!regole.combinazioniAmmesse) {
    return {
      ...risultatoBase,
      livello: 'non_valida',
      bonusSoglia: 0,
      motivoNonValida: 'Le combinazioni pari-valore non sono ammesse in questa variante.',
    };
  }

  if (risultatoBase.livello === 'non_valida' || risultatoBase.valore === null) {
    return { ...risultatoBase, bonusSoglia: 0 };
  }

  // Valori sempre/per-variante esclusi (0=Jolly, 2=pinella sempre; il
  // Tranca aggiunge 3). Questo è un controllo aggiuntivo oltre a quello già
  // fatto in riconosciCombinazione per il valore 2 — qui gestiamo anche le
  // esclusioni specifiche di variante come il 3 nel Tranca.
  if (regole.combinazioniValoriEsclusi.includes(risultatoBase.valore)) {
    return {
      ...risultatoBase,
      livello: 'non_valida',
      bonusSoglia: 0,
      motivoNonValida: `Il valore ${risultatoBase.valore} è escluso dalle combinazioni in questa variante.`,
    };
  }

  // Restrizione di valore (es. Classico: solo Assi)
  if (regole.combinazioniValoriRistretti && !regole.combinazioniValoriRistretti.includes(risultatoBase.valore)) {
    return {
      ...risultatoBase,
      livello: 'non_valida',
      bonusSoglia: 0,
      motivoNonValida: `Questa variante ammette combinazioni pari-valore solo per i valori: ${regole.combinazioniValoriRistretti.join(', ')}.`,
    };
  }

  // Retrocessione al livello più alto DISPONIBILE per questa variante.
  // livelliAmmessi usa gli stessi nomi 'sporco'/'pulito' (le combinazioni
  // pari-valore non hanno semipulito/super/reale, quelli sono solo scale).
  let livelloFinale = risultatoBase.livello;
  if (livelloFinale === 'pulito' && !regole.livelliAmmessi.includes('pulito')) {
    livelloFinale = 'base';
  }
  if (livelloFinale === 'sporco' && !regole.livelliAmmessi.includes('sporco')) {
    livelloFinale = 'base';
  }

  // Bonus a soglie di quantità (es. Classico: +100 a 4 Assi, +200 aggiuntivi
  // a 8). Cumulativo: si sommano tutte le soglie raggiunte o superate.
  let bonusSoglia = 0;
  for (const s of regole.combinazioniBonusSoglie) {
    if (carte.length >= s.soglia) {
      bonusSoglia += s.bonus;
    }
  }

  return { ...risultatoBase, livello: livelloFinale, bonusSoglia };
}
