/**
 * combinazioni.ts - Motore di validazione e gestione combinazioni (Melds) per Burraco Italiano
 *
 * Supporta:
 * - Validazione Scale (sequenze dello stesso seme da 3 a 14 carte)
 * - Gestione Pinelle naturali (valore 2 del seme) vs Pinelle/Jolly usati come matta
 * - Validazione Tris / Gruppi (stesso valore, semi diversi, max 1 matta)
 * - Riconoscimento Burraco (>= 7 carte), Burraco Pulito vs Burraco Sporco
 * - Aggiunta / Legatura di carte a combinazioni già calate (attaccaCarte)
 * - Calcolo punteggio delle combinazioni
 */

import type { Carta, Seme, Valore } from './shuffle';
import { valoreCarta } from './punteggi';

export type TipoCombinazione = 'scala' | 'tris';

export interface Combinazione {
  id: string;
  tipo: TipoCombinazione;
  seme?: Seme;            // Presente nelle scale
  valoreTris?: Valore;    // Presente nei tris
  carte: Carta[];         // Carte ordinate secondo la sequenza di gioco
  eBurraco: boolean;      // carte.length >= 7
  eBurracoPulito: boolean;// 7+ carte senza matta o con pinella naturale
  eBurracoSporco: boolean;// 7+ carte con matta (jolly o pinella estranea/sostitutiva)
  valorePunti: number;    // Punti totali comprensivi di bonus Burraco
}

// ----------------------------------------------------------------------------
// 🔍 Utility di analisi carte
// ----------------------------------------------------------------------------

export function isJolly(c: Carta): boolean {
  return c.tipo === 'Jolly';
}

export function isPinella(c: Carta): boolean {
  return c.tipo === 'Normale' && c.valore === 2;
}

export function isMatta(c: Carta): boolean {
  return isJolly(c) || isPinella(c);
}

// ----------------------------------------------------------------------------
// 🃏 Validazione Combinazioni (Scale e Tris)
// ----------------------------------------------------------------------------

export interface EsitoValidazione {
  valida: boolean;
  tipo?: TipoCombinazione;
  seme?: Seme;
  valoreTris?: Valore;
  carteOrdinate?: Carta[];
  errore?: string;
}

/**
 * Valida un array di carte selezionate per verificare se formano una scala o un tris valido.
 */
export function validaCombinazione(carte: Carta[]): EsitoValidazione {
  if (!carte || carte.length < 3) {
    return { valida: false, errore: 'Una combinazione deve contenere almeno 3 carte.' };
  }

  // 1. Tentativo di validazione come Tris / Gruppo dello stesso valore
  const esitoTris = validaTris(carte);
  if (esitoTris.valida) {
    return esitoTris;
  }

  // 2. Tentativo di validazione come Scala (Sequenza dello stesso seme)
  const esitoScala = validaScala(carte);
  if (esitoScala.valida) {
    return esitoScala;
  }

  return {
    valida: false,
    errore: esitoScala.errore || esitoTris.errore || 'Le carte selezionate non formano né una scala né un tris valido.',
  };
}

/**
 * Valida se le carte formano un Tris/Gruppo (stesso valore, semi diversi, max 1 matta).
 */
function validaTris(carte: Carta[]): EsitoValidazione {
  let matte: Carta[] = [];
  let normali: Carta[] = [];

  for (const c of carte) {
    if (isMatta(c)) {
      matte.push(c);
    } else {
      normali.push(c);
    }
  }

  // Massimo 1 matta consentita in un tris
  if (matte.length > 1) {
    return { valida: false, errore: 'Un tris non può contenere più di una matta (Jolly o Pinella).' };
  }

  if (normali.length < 2) {
    return { valida: false, errore: 'Un tris deve contenere almeno 2 carte naturali dello stesso valore.' };
  }

  // Tutte le carte normali devono avere lo stesso valore nominale
  const targetValore = normali[0].valore;
  const tuttiStessoValore = normali.every(c => c.valore === targetValore);
  if (!tuttiStessoValore) {
    return { valida: false, errore: 'Tutte le carte naturali del tris devono avere lo stesso valore.' };
  }

  // Non possono esserci più di 4 carte di semi diversi (o duplicati compatibili con 2 mazzi, max 8 carte)
  if (carte.length > 8) {
    return { valida: false, errore: 'Un gruppo dello stesso valore non può superare 8 carte.' };
  }

  // Ordina mettendo le carte normali prima e l'eventuale matta alla fine
  const carteOrdinate = [...normali, ...matte];

  return {
    valida: true,
    tipo: 'tris',
    valoreTris: targetValore,
    carteOrdinate,
  };
}

/**
 * Valida se le carte formano una Scala (sequenza crescente dello stesso seme, max 1 matta).
 */
function validaScala(carte: Carta[]): EsitoValidazione {
  if (carte.length > 14) {
    return { valida: false, errore: 'Una scala non può superare 14 carte.' };
  }

  // Identifica i semi delle carte normali (escluse le matte)
  const semiPresenti = new Set<Seme>();
  carte.forEach(c => {
    if (c.tipo === 'Normale' && c.valore !== 2) {
      semiPresenti.add(c.seme);
    }
  });

  // Se ci sono pinelle, controlliamo anche i loro semi se non ci sono altre carte
  if (semiPresenti.size === 0) {
    carte.forEach(c => {
      if (c.tipo === 'Normale') semiPresenti.add(c.seme);
    });
  }

  if (semiPresenti.size === 0) {
    return { valida: false, errore: 'Una scala deve contenere carte di un seme definito.' };
  }

  if (semiPresenti.size > 1) {
    return { valida: false, errore: 'Tutte le carte della scala devono appartenere allo stesso seme.' };
  }

  const semeScala = Array.from(semiPresenti)[0];

  // Proviamo le possibili configurazioni:
  // L'Asso può valere 1 (basso, prima del 2) o 14 (alto, dopo il Re)
  const configurazioneValida = trovaMiglioreSequenzaScala(carte, semeScala);

  if (configurazioneValida) {
    return {
      valida: true,
      tipo: 'scala',
      seme: semeScala,
      carteOrdinate: configurazioneValida,
    };
  }

  return {
    valida: false,
    errore: 'La sequenza numerica della scala non è valida o presenta troppi buchi/matte.',
  };
}

/**
 * Cerca un ordinamento valido per una scala, gestendo Asso alto/basso e matta.
 */
function trovaMiglioreSequenzaScala(carte: Carta[], seme: Seme): Carta[] | null {
  // Prova interpretazione Asso basso (1..13)
  const seqBassa = verificaSequenzaConAsso(carte, seme, false);
  if (seqBassa) return seqBassa;

  // Prova interpretazione Asso alto (2..14, dove Asso = 14)
  const seqAlta = verificaSequenzaConAsso(carte, seme, true);
  if (seqAlta) return seqAlta;

  return null;
}

interface CartaConPosizione {
  carta: Carta;
  valorePosizionale: number; // 1..14
  eMatta: boolean;
}

function verificaSequenzaConAsso(carte: Carta[], seme: Seme, assoAlto: boolean): Carta[] | null {
  // Separiamo matte e carte naturali
  const carteNaturali: CartaConPosizione[] = [];
  const matteDisponibili: Carta[] = [];

  for (const c of carte) {
    if (c.tipo === 'Jolly') {
      matteDisponibili.push(c);
    } else if (c.tipo === 'Normale') {
      if (c.valore === 2) {
        // La pinella dello stesso seme potrebbe essere naturale O matta.
        // Se non abbiamo ancora un 2 naturale e la pinella è del seme, proviamo a considerarla naturale.
        if (c.seme === seme) {
          carteNaturali.push({ carta: c, valorePosizionale: 2, eMatta: false });
        } else {
          matteDisponibili.push(c);
        }
      } else if (c.valore === 1 && assoAlto) {
        carteNaturali.push({ carta: c, valorePosizionale: 14, eMatta: false });
      } else {
        if (c.seme !== seme) return null;
        carteNaturali.push({ carta: c, valorePosizionale: c.valore, eMatta: false });
      }
    }
  }

  // Massimo 1 matta libera ammessa
  if (matteDisponibili.length > 1) {
    return null;
  }

  // Verifica che non ci siano duplicati tra le carte naturali nella stessa scala
  const valoriVisti = new Set<number>();
  for (const c of carteNaturali) {
    if (valoriVisti.has(c.valorePosizionale)) {
      // Se c'è un duplicato (es. due 2 di cuori), una delle due pinelle deve diventare matta
      if (c.valorePosizionale === 2 && matteDisponibili.length === 0) {
        matteDisponibili.push(c.carta);
      } else {
        return null;
      }
    } else {
      valoriVisti.add(c.valorePosizionale);
    }
  }

  // Rimuovi dalle carte naturali la pinella convertita in matta se necessario
  const naturaliFiltrati = carteNaturali.filter(c => !matteDisponibili.includes(c.carta));
  naturaliFiltrati.sort((a, b) => a.valorePosizionale - b.valorePosizionale);

  if (naturaliFiltrati.length === 0) return null;

  const minVal = naturaliFiltrati[0].valorePosizionale;
  const maxVal = naturaliFiltrati[naturaliFiltrati.length - 1].valorePosizionale;
  const span = maxVal - minVal + 1;

  // Se lo span è troppo grande per le carte a disposizione, la sequenza non è valida
  if (span > carte.length) {
    return null;
  }

  // Verifica i buchi nella sequenza
  let buchi = 0;
  let valoreBuco = -1;
  const valoriNaturali = new Set(naturaliFiltrati.map(c => c.valorePosizionale));

  for (let v = minVal; v <= maxVal; v++) {
    if (!valoriNaturali.has(v)) {
      buchi++;
      valoreBuco = v;
    }
  }

  // Se ci sono più di 1 buco, non possiamo riempirli con 1 sola matta
  if (buchi > 1) {
    return null;
  }

  // Costruisci la sequenza finale ordinata
  const sequenzaFinale: Carta[] = [];
  let mattaUsata = false;

  if (buchi === 1) {
    if (matteDisponibili.length === 0) return null;
    const matta = matteDisponibili[0];

    for (let v = minVal; v <= maxVal; v++) {
      if (v === valoreBuco) {
        sequenzaFinale.push(matta);
        mattaUsata = true;
      } else {
        const c = naturaliFiltrati.find(item => item.valorePosizionale === v);
        if (c) sequenzaFinale.push(c.carta);
      }
    }
  } else {
    // Nessun buco interno: mettiamo le carte naturali
    naturaliFiltrati.forEach(item => sequenzaFinale.push(item.carta));

    // Se abbiamo una matta inutilizzata, possiamo posizionarla in testa (se minVal > 1) o in coda (se maxVal < 14)
    if (matteDisponibili.length > 0) {
      const matta = matteDisponibili[0];
      if (maxVal < (assoAlto ? 14 : 13)) {
        sequenzaFinale.push(matta); // Metti in coda
        mattaUsata = true;
      } else if (minVal > 1) {
        sequenzaFinale.unshift(matta); // Metti in testa
        mattaUsata = true;
      }
    }
  }

  if (matteDisponibili.length > 0 && !mattaUsata) {
    return null;
  }

  return sequenzaFinale.length >= 3 ? sequenzaFinale : null;
}

// ----------------------------------------------------------------------------
// 🏗️ Creazione e Analisi Burraco
// ----------------------------------------------------------------------------

/**
 * Calcola se una sequenza o gruppo qualifica come Burraco (>= 7 carte),
 * distinguendo tra Burraco Pulito e Burraco Sporco.
 */
export function analizzaBurraco(
  carte: Carta[],
  tipo: TipoCombinazione,
  semeScala?: Seme
): { eBurraco: boolean; eBurracoPulito: boolean; eBurracoSporco: boolean } {
  const eBurraco = carte.length >= 7;
  if (!eBurraco) {
    return { eBurraco: false, eBurracoPulito: false, eBurracoSporco: false };
  }

  let contieneMatta = false;

  if (tipo === 'tris') {
    contieneMatta = carte.some(c => isMatta(c));
  } else {
    // Nelle scale, una pinella è pulita SOLO se ha lo stesso seme della scala ed è in posizione 2
    // senza un'altra matta.
    const haJolly = carte.some(c => isJolly(c));
    const pinelle = carte.filter(c => isPinella(c));

    if (haJolly) {
      contieneMatta = true;
    } else if (pinelle.length > 1) {
      contieneMatta = true;
    } else if (pinelle.length === 1) {
      const p = pinelle[0];
      // Se la pinella è di seme diverso dalla scala, è sporca
      if (p.tipo === 'Normale' && p.seme !== semeScala) {
        contieneMatta = true;
      } else {
        // Se è del seme della scala, controlliamo se agisce da normale 2 (tra 1 e 3) o da matta altrove
        const indexPinella = carte.findIndex(c => c.id === p.id);
        const cartaPrima = indexPinella > 0 ? carte[indexPinella - 1] : null;
        const cartaDopo = indexPinella < carte.length - 1 ? carte[indexPinella + 1] : null;

        const ePosizioneNaturale =
          (cartaPrima && cartaPrima.tipo === 'Normale' && cartaPrima.valore === 1) ||
          (cartaDopo && cartaDopo.tipo === 'Normale' && cartaDopo.valore === 3);

        if (!ePosizioneNaturale) {
          contieneMatta = true;
        }
      }
    }
  }

  return {
    eBurraco: true,
    eBurracoPulito: !contieneMatta,
    eBurracoSporco: contieneMatta,
  };
}

/**
 * Crea un oggetto Combinazione completo a partire da un array di carte validate.
 */
export function creaCombinazione(id: string, carte: Carta[]): Combinazione | null {
  const validazione = validaCombinazione(carte);
  if (!validazione.valida || !validazione.tipo || !validazione.carteOrdinate) {
    return null;
  }

  const carteOrdinate = validazione.carteOrdinate;
  const statusBurraco = analizzaBurraco(carteOrdinate, validazione.tipo, validazione.seme);

  // Calcolo punti carte
  const puntiCarte = carteOrdinate.reduce((tot, c) => tot + valoreCarta(c), 0);
  let bonus = 0;
  if (statusBurraco.eBurracoPulito) bonus = 200;
  else if (statusBurraco.eBurracoSporco) bonus = 100;

  return {
    id,
    tipo: validazione.tipo,
    seme: validazione.seme,
    valoreTris: validazione.valoreTris,
    carte: carteOrdinate,
    eBurraco: statusBurraco.eBurraco,
    eBurracoPulito: statusBurraco.eBurracoPulito,
    eBurracoSporco: statusBurraco.eBurracoSporco,
    valorePunti: puntiCarte + bonus,
  };
}

// ----------------------------------------------------------------------------
// 🔗 Attaccare / Legare Carte a una Combinazione Esistente
// ----------------------------------------------------------------------------

export interface EsitoAttaccoCarte {
  possibile: boolean;
  combinazioneAggiornata?: Combinazione;
  errore?: string;
}

/**
 * Verifica se una o più carte possono essere attaccate a una combinazione esistente,
 * restituendo la combinazione aggiornata e ricalcolata.
 */
export function puoAttaccareCarte(
  combinazioneEsistente: Combinazione,
  nuoveCarte: Carta[]
): EsitoAttaccoCarte {
  if (!nuoveCarte || nuoveCarte.length === 0) {
    return { possibile: false, errore: 'Nessuna carta selezionata da attaccare.' };
  }

  // Uniamo le carte esistenti con le nuove carte
  const tutteLeCarte = [...combinazioneEsistente.carte, ...nuoveCarte];

  const validazione = validaCombinazione(tutteLeCarte);
  if (!validazione.valida || !validazione.carteOrdinate) {
    return {
      possibile: false,
      errore: validazione.errore || 'Le carte selezionate non possono essere attaccate a questa combinazione.',
    };
  }

  const combinazioneAggiornata = creaCombinazione(combinazioneEsistente.id, tutteLeCarte);
  if (!combinazioneAggiornata) {
    return { possibile: false, errore: 'Impossibile aggiornare la combinazione.' };
  }

  return {
    possibile: true,
    combinazioneAggiornata,
  };
}
