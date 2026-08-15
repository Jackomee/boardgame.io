// ============================================================================
// VARIANTI DI GIOCO — dati puri, serializzabili, per il motore di gioco
// ============================================================================
// IMPORTANTE: questo oggetto deve vivere dentro G (il game state di
// boardgame.io), perché sia le moves che ai.enumerate(G, ctx) ricevono SOLO
// G e ctx come parametri — non c'è altro modo di far arrivare la
// configurazione di variante al bot. Per questo la struttura contiene SOLO
// dati puri (stringhe, numeri, booleani, array) — MAI funzioni — così resta
// serializzabile per la sincronizzazione multiplayer di boardgame.io.
//
// Le funzioni del motore di riconoscimento (altrove) sono pure: ricevono le
// carte + questo oggetto RegoleVariante come parametro, e restituiscono un
// risultato — non vivono dentro G, solo i DATI di configurazione ci vivono.
//
// Vedi VARIANTI_DI_GIOCO.md per la tabella ufficiale completa da cui questi
// dati sono derivati.
// ============================================================================

export type LivelloAmmesso = 'sporco' | 'semipulito' | 'pulito' | 'super' | 'reale';

export interface SogliaBonus {
  soglia: number; // numero minimo di carte per attivare il bonus
  bonus: number;  // punti bonus (cumulativo con soglie precedenti già raggiunte)
}

export interface RegolaTreRosso {
  attiva: boolean;
  bonusPerBurraco: number;  // punti per ciascun 3 rosso, se la linea ha completato un burraco (Tranca: 100)
  pescataExtra: boolean;    // se true, calare un 3 rosso fa pescare subito una carta extra
}

export interface RegolaTreNero {
  attiva: boolean;
  bloccaRaccoltaProssimoGiocatore: boolean; // se true, scartare un 3 nero obbliga il prossimo a pescare dal mazzo
}

export interface RegoleVariante {
  id: string;   // 'burraco-italiano' | 'classico' | 'reale' | 'stbl' | 'bloccato' | 'tranca'
  nome: string; // per la UI (lobby, badge tavolo, ecc.)

  // --- Mazzo ---
  includiJolly: boolean;

  // --- Combinazioni pari-valore ("Tris/Combinazioni" nella tabella ufficiale) ---
  combinazioniAmmesse: boolean;
  // Valori SEMPRE o SEMPRE-PIÙ-VARIANTE esclusi dalle combinazioni pari-valore.
  // 0 = Jolly, 2 = pinella: esclusi in OGNI variante. Il Tranca aggiunge 3.
  combinazioniValoriEsclusi: number[];
  // Se non-null, restringe le combinazioni SOLO a questi valori (Classico: [1], solo Assi).
  // Se null, tutti i valori sono ammessi tranne quelli in combinazioniValoriEsclusi.
  combinazioniValoriRistretti: number[] | null;
  // Bonus a soglie di quantità, specifico del Classico (Assi): array di
  // {soglia, bonus} — i bonus raggiunti si sommano cumulativamente.
  combinazioniBonusSoglie: SogliaBonus[];

  // --- Scale: quali livelli sono ammessi in questa variante ---
  livelliAmmessi: LivelloAmmesso[];

  // --- Chiusura mano ---
  chiusuraRichiedePulitoOSuperiore: boolean; // se false, basta un burraco qualsiasi (anche sporco)

  // --- Raccolta scarti ---
  scartiBloccati: boolean;

  // --- Carte speciali (oggi solo Tranca, struttura generica per il futuro) ---
  regolaTreRosso: RegolaTreRosso;
  regolaTreNero: RegolaTreNero;
}

// ----------------------------------------------------------------------------
// 📋 Le 6 varianti reali (tabella ufficiale, VARIANTI_DI_GIOCO.md)
// ----------------------------------------------------------------------------

export const REGOLE_BURRACO_ITALIANO: RegoleVariante = {
  id: 'burraco-italiano',
  nome: 'Burraco Italiano (FIBUR)',
  includiJolly: true,
  combinazioniAmmesse: true,
  combinazioniValoriEsclusi: [0, 2],
  combinazioniValoriRistretti: null,
  combinazioniBonusSoglie: [],
  livelliAmmessi: ['sporco', 'semipulito', 'pulito', 'super', 'reale'],
  chiusuraRichiedePulitoOSuperiore: false,
  scartiBloccati: false,
  regolaTreRosso: { attiva: false, bonusPerBurraco: 0, pescataExtra: false },
  regolaTreNero: { attiva: false, bloccaRaccoltaProssimoGiocatore: false },
};

export const REGOLE_BURRACO_CLASSICO: RegoleVariante = {
  id: 'classico',
  nome: 'Burraco Classico',
  includiJolly: false,
  combinazioniAmmesse: true,
  combinazioniValoriEsclusi: [0, 2],
  combinazioniValoriRistretti: [1], // solo Assi
  combinazioniBonusSoglie: [
    { soglia: 4, bonus: 100 },
    { soglia: 8, bonus: 200 }, // cumulativo: a 8 assi, bonus totale 300
  ],
  livelliAmmessi: ['sporco', 'pulito'], // niente semipulito/super/reale
  chiusuraRichiedePulitoOSuperiore: true,
  scartiBloccati: false,
  regolaTreRosso: { attiva: false, bonusPerBurraco: 0, pescataExtra: false },
  regolaTreNero: { attiva: false, bloccaRaccoltaProssimoGiocatore: false },
};

export const REGOLE_BURRACO_STBL: RegoleVariante = {
  id: 'stbl',
  nome: 'Burraco STBL',
  includiJolly: true,
  combinazioniAmmesse: false,
  combinazioniValoriEsclusi: [0, 2],
  combinazioniValoriRistretti: null,
  combinazioniBonusSoglie: [],
  livelliAmmessi: ['sporco', 'semipulito', 'pulito', 'super', 'reale'],
  chiusuraRichiedePulitoOSuperiore: false,
  scartiBloccati: true,
  regolaTreRosso: { attiva: false, bonusPerBurraco: 0, pescataExtra: false },
  regolaTreNero: { attiva: false, bloccaRaccoltaProssimoGiocatore: false },
};

export const REGOLE_BURRACO_BLOCCATO: RegoleVariante = {
  id: 'bloccato',
  nome: 'Burraco Bloccato',
  includiJolly: true,
  combinazioniAmmesse: false,
  combinazioniValoriEsclusi: [0, 2],
  combinazioniValoriRistretti: null,
  combinazioniBonusSoglie: [],
  livelliAmmessi: ['sporco', 'pulito'], // niente semipulito/super/reale
  chiusuraRichiedePulitoOSuperiore: false,
  scartiBloccati: true,
  regolaTreRosso: { attiva: false, bonusPerBurraco: 0, pescataExtra: false },
  regolaTreNero: { attiva: false, bloccaRaccoltaProssimoGiocatore: false },
};

export const REGOLE_BURRACO_REALE: RegoleVariante = {
  id: 'reale',
  nome: 'Burraco Reale',
  includiJolly: false,
  combinazioniAmmesse: false,
  combinazioniValoriEsclusi: [0, 2],
  combinazioniValoriRistretti: null,
  combinazioniBonusSoglie: [],
  livelliAmmessi: ['sporco', 'pulito', 'super', 'reale'], // niente semipulito
  chiusuraRichiedePulitoOSuperiore: true,
  scartiBloccati: false,
  regolaTreRosso: { attiva: false, bonusPerBurraco: 0, pescataExtra: false },
  regolaTreNero: { attiva: false, bloccaRaccoltaProssimoGiocatore: false },
};

export const REGOLE_TRANCA: RegoleVariante = {
  id: 'tranca',
  nome: 'Tranca',
  includiJolly: true,
  combinazioniAmmesse: true,
  combinazioniValoriEsclusi: [0, 2, 3], // in più: mai valore 3
  combinazioniValoriRistretti: null,
  combinazioniBonusSoglie: [],
  livelliAmmessi: ['sporco', 'pulito'], // niente semipulito/super/reale
  chiusuraRichiedePulitoOSuperiore: true,
  scartiBloccati: true,
  regolaTreRosso: { attiva: true, bonusPerBurraco: 100, pescataExtra: true },
  regolaTreNero: { attiva: true, bloccaRaccoltaProssimoGiocatore: true },
};

export const TUTTE_LE_VARIANTI: RegoleVariante[] = [
  REGOLE_BURRACO_ITALIANO,
  REGOLE_BURRACO_CLASSICO,
  REGOLE_BURRACO_STBL,
  REGOLE_BURRACO_BLOCCATO,
  REGOLE_BURRACO_REALE,
  REGOLE_TRANCA,
];

export function trovaRegoleVarianteById(id: string): RegoleVariante | undefined {
  return TUTTE_LE_VARIANTI.find(v => v.id === id);
}
