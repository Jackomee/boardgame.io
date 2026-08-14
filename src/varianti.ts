// ============================================================================
// VARIANTI DI GIOCO - Burraco
// ============================================================================
// Una "variante" raggruppa tutte le regole che cambiano da un tipo di
// burraco all'altro (Burraco Italiano, Tecla, ecc.): composizione del mazzo,
// bonus di punteggio, e quali combinazioni/mosse sono permesse.
//
// Oggi implementiamo solo lo SCHELETRO: la struttura dati e i punti di
// estensione. Le regole specifiche di ciascuna variante (oltre allo
// standard) verranno riempite quando saranno definite in dettaglio.
// ============================================================================

import type { RegoleVariante } from './punteggi';
import { REGOLE_STANDARD } from './punteggi';
import type { Combinazione, TipoCombinazione } from './punteggi';

// ----------------------------------------------------------------------------
// 🃏 Configurazione del mazzo per variante
// ----------------------------------------------------------------------------
export interface ConfigMazzoVariante {
  includiJolly: boolean; // false per varianti che giocano senza jolly (mazzo da 104)
}

// ----------------------------------------------------------------------------
// ✅ Regole di validazione mosse per variante
// ----------------------------------------------------------------------------
// Punto di estensione centrale: ogni variante decide quali tipi di
// combinazione sono ammessi, se esistono combinazioni "speciali" (es. solo
// assi), e se la raccolta degli scarti è sempre permessa o soggetta a
// blocchi specifici della variante.
export interface RegoleValidazioneVariante {
  // Tipi di combinazione ammessi in questa variante (es. Tecla potrebbe
  // escludere 'tris' e ammettere solo 'scala' + un tipo speciale per gli assi)
  tipiCombinazioneAmmessi: TipoCombinazione[];

  // true se la raccolta del monte scarti è sempre permessa secondo le
  // regole standard (vedi FLUSSO_GIOCO.md sezione 4); false se questa
  // variante applica blocchi aggiuntivi specifici
  raccoltaScartiSempreLibera: boolean;

  // Hook di validazione aggiuntiva, specifico della variante. Restituisce
  // `true` se la combinazione è valida per questa variante, `false` altrimenti.
  // Le regole GENERALI (sequenza valida, minimo 3 carte, ecc.) restano nel
  // validatore comune (da implementare separatamente) — questo hook serve
  // SOLO per le eccezioni/regole aggiuntive specifiche della variante.
  validazioneAggiuntiva?: (combinazione: Combinazione) => boolean;

  // Hook di validazione per la raccolta scarti, se raccoltaScartiSempreLibera
  // è false. Restituisce `true` se in questo momento la raccolta è permessa.
  // Il tipo di contesto (stato di gioco, mano, ecc.) andrà definito quando
  // implementeremo il validatore vero e proprio.
  validazioneRaccoltaScarti?: (contesto: unknown) => boolean;
}

// ----------------------------------------------------------------------------
// 🎯 Variante completa — unifica mazzo, punteggi, validazione
// ----------------------------------------------------------------------------
export interface VarianteGioco {
  id: string;   // identificatore stabile, es. "burraco-italiano", "tecla"
  nome: string; // nome mostrato in lobby, es. "Burraco Italiano", "Tecla"
  descrizione?: string;

  configMazzo: ConfigMazzoVariante;
  regolePunteggio: RegoleVariante;
  regoleValidazione: RegoleValidazioneVariante;
}

// ----------------------------------------------------------------------------
// 📋 Registro delle varianti disponibili
// ----------------------------------------------------------------------------
// Oggi solo lo standard è completamente definito. Le altre varianti sono
// segnaposto: struttura pronta, regole da riempire quando saranno chiare.

export const VARIANTE_BURRACO_ITALIANO: VarianteGioco = {
  id: 'burraco-italiano',
  nome: 'Burraco Italiano',
  descrizione: 'La variante standard, con jolly e bonus burraco sporco/pulito.',
  configMazzo: {
    includiJolly: true,
  },
  regolePunteggio: REGOLE_STANDARD,
  regoleValidazione: {
    tipiCombinazioneAmmessi: ['scala', 'tris', 'altro'],
    raccoltaScartiSempreLibera: true,
  },
};

// 🔧 SEGNAPOSTO — da completare quando le regole specifiche saranno definite.
// Punti noti da Giacomo, ancora da chiarire in dettaglio:
// - Mazzo senza jolly (104 carte)
// - Bonus punteggio più alti (es. burraco "da 500" e "da 1000")
// - Combinazioni ammesse: niente tris, solo scale + combinazione speciale
//   di soli assi
// - Raccolta scarti bloccata in alcune condizioni (da specificare)
export const VARIANTE_TECLA: VarianteGioco = {
  id: 'tecla',
  nome: 'Tecla',
  descrizione: '⚠️ Variante non ancora completamente definita — segnaposto.',
  configMazzo: {
    includiJolly: false, // da confermare
  },
  regolePunteggio: {
    ...REGOLE_STANDARD,
    nome: 'Tecla',
    // bonusBurraco500 e bonusBurraco1000 da definire
  },
  regoleValidazione: {
    tipiCombinazioneAmmessi: ['scala'], // niente 'tris', da confermare il resto
    raccoltaScartiSempreLibera: false, // da definire la regola di blocco esatta
  },
};

export const VARIANTI_DISPONIBILI: VarianteGioco[] = [
  VARIANTE_BURRACO_ITALIANO,
  VARIANTE_TECLA,
];

export function trovaVarianteById(id: string): VarianteGioco | undefined {
  return VARIANTI_DISPONIBILI.find(v => v.id === id);
}
