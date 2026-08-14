// ============================================================================
// SHUFFLE EMPIRICO PESATO - Burraco
// ============================================================================
// Simula un riffle shuffle reale usando distribuzioni di probabilità
// osservate empiricamente (mescolando mazzi fisici e registrando i risultati),
// invece di un Math.random() uniforme.
//
// ⚠️ TUTTI I DATI NUMERICI IN QUESTO FILE SONO PLACEHOLDER.
// Vanno sostituiti con le tabelle reali (dal PDF che fornirai) mantenendo
// esattamente la stessa struttura {valori, occorrenze}.
// ============================================================================

export interface Carta {
  id: string;
  valore: number;
  seme: string;
  tipo: string;
  dorso: 'rosso' | 'blu';     // 🔴🔵 distingue i due mazzi da 54 (mazzo 1 / mazzo 2)
  colore: 'rosso' | 'nero';   // stampa: Cuori/Quadri = rosso, Fiori/Picche/Jolly-nero = nero
}

export interface TabellaPesata {
  valori: number[];      // es. [1, 2, 3, 5, 8, 9] - SOLO i valori osservati (con "buchi" saltati)
  occorrenze: number[];  // es. [1, 3, 2, 1, 4, 2] - quante volte è uscito ogni valore
}

export interface ConfigShuffle {
  // Punto di taglio iniziale del mazzo (valore = carte nel mucchio "sotto")
  taglioIniziale: TabellaPesata;

  // Dimensione del PRIMO gruppetto di ogni riffle, separata per mucchio di provenienza
  gruppettoInizioSopra: TabellaPesata;
  gruppettoInizioSotto: TabellaPesata;

  // Dimensione dei gruppetti centrali, separata per mucchio di provenienza
  gruppettoCentroSopra: TabellaPesata;
  gruppettoCentroSotto: TabellaPesata;

  // Dimensione dell'ULTIMO gruppetto di ogni riffle, separata per mucchio di provenienza
  gruppettoFineSopra: TabellaPesata;
  gruppettoFineSotto: TabellaPesata;

  // Numero di riffle da eseguire in sequenza
  numeroRiffle: TabellaPesata;

  // Probabilità empirica che il primo gruppetto di un riffle venga da SOPRA
  // (osservato: 5 volte su 7 esperimenti). Il resto (2/7) parte da SOTTO.
  probabilitaPartenzaSopra: number;
}

// ----------------------------------------------------------------------------
// 📊 DATI EMPIRICI REALI
// ----------------------------------------------------------------------------
// Ricavati da 7 esperimenti di mescolamento fisico (PDF CamScanner 09-08-2026,
// trascritti e verificati numero per numero). Vedi elabora-dati.ts per il
// dettaglio della ricostruzione, la separazione per origine (sopra/sotto) e
// la verifica di coerenza (tutti i 7 esperimenti tornano esattamente a 108).
export const CONFIG_DEFAULT: ConfigShuffle = {
  taglioIniziale: {
    valori:     [44, 46, 49, 51, 52],
    occorrenze: [1,   1,  3,  1,  1],
  },

  gruppettoInizioSopra: {
    valori:     [6, 8, 9, 12, 18],
    occorrenze: [1, 1, 1, 1,  1],
  },
  gruppettoInizioSotto: {
    valori:     [2, 3],
    occorrenze: [1, 1],
  },

  gruppettoCentroSopra: {
    valori:     [1,  2,  3,  4,  5, 6, 7, 8, 9, 10, 17],
    occorrenze: [41, 38, 20, 10, 6, 6, 2, 1, 1, 1,  1],
  },
  gruppettoCentroSotto: {
    valori:     [1,  2,  3,  4,  5, 6, 8, 9],
    occorrenze: [38, 41, 28, 12, 5, 2, 1, 1],
  },

  gruppettoFineSopra: {
    valori:     [3, 5, 14],
    occorrenze: [1, 1, 1],
  },
  gruppettoFineSotto: {
    valori:     [2, 4, 9, 14],
    occorrenze: [1, 1, 1, 1],
  },

  numeroRiffle: {
    valori:     [3, 4, 5, 6, 7, 8, 9, 10, 11],
    occorrenze: [1, 2, 3, 5, 6, 3, 1, 1, 1], // 7 resta il valore più frequente
  },

  // Dato empirico: 5 esperimenti su 7 partivano da SOPRA, 2 da SOTTO
  probabilitaPartenzaSopra: 5 / 7,
};

// ----------------------------------------------------------------------------
// 🎲 Pool consumabile: una tabella pesata che si esaurisce mano a mano che si
// pesca (senza reinserimento). Quando è vuoto, si ricarica da capo.
// ----------------------------------------------------------------------------
export class PoolConsumabile {
  private valoriRestanti: number[] = [];
  private readonly tabellaOriginale: TabellaPesata;

  constructor(tabella: TabellaPesata) {
    this.tabellaOriginale = tabella;
    this.ricarica();
  }

  private ricarica(): void {
    this.valoriRestanti = [];
    for (let i = 0; i < this.tabellaOriginale.valori.length; i++) {
      const valore = this.tabellaOriginale.valori[i];
      const occorrenze = this.tabellaOriginale.occorrenze[i];
      for (let k = 0; k < occorrenze; k++) {
        this.valoriRestanti.push(valore);
      }
    }
    // mescola il pool prima di iniziare a pescare
    for (let i = this.valoriRestanti.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.valoriRestanti[i], this.valoriRestanti[j]] = [this.valoriRestanti[j], this.valoriRestanti[i]];
    }
  }

  /** Pesca e CONSUMA un valore dal pool. Si ricarica automaticamente se vuoto. */
  estrai(): number {
    if (this.valoriRestanti.length === 0) {
      this.ricarica();
    }
    return this.valoriRestanti.pop()!;
  }
}

// ----------------------------------------------------------------------------
// 🎲 Estrazione pesata "una tantum" (non consumabile) — utile per il taglio
// iniziale e il numero di riffle, che si pescano una sola volta per chiamata
// e non hanno bisogno di stato persistente tra estrazioni.
// ----------------------------------------------------------------------------
export function estraiValorePesato(tabella: TabellaPesata): number {
  const pool: number[] = [];
  for (let i = 0; i < tabella.valori.length; i++) {
    const valore = tabella.valori[i];
    const occorrenze = tabella.occorrenze[i];
    for (let k = 0; k < occorrenze; k++) {
      pool.push(valore);
    }
  }

  if (pool.length === 0) {
    throw new Error('Tabella pesata vuota: impossibile estrarre un valore.');
  }

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const indice = Math.floor(Math.random() * pool.length);
  return pool[indice];
}

// ----------------------------------------------------------------------------
// ✂️ Taglio iniziale del mazzo in due mucchi
// ----------------------------------------------------------------------------
function tagliaMazzo(mazzo: Carta[], config: ConfigShuffle): { sopra: Carta[]; sotto: Carta[] } {
  const carteSotto = estraiValorePesato(config.taglioIniziale);
  // Convenzione dati: il valore di taglio rappresenta le carte del mucchio SOTTO,
  // quindi il mucchio SOPRA prende il resto dall'inizio del mazzo.
  const sopra = mazzo.slice(0, mazzo.length - carteSotto);
  const sotto = mazzo.slice(mazzo.length - carteSotto);
  return { sopra, sotto };
}

// ----------------------------------------------------------------------------
// 🔀 Un singolo riffle shuffle (taglio + intreccio alternato pesato)
// ----------------------------------------------------------------------------
// Ogni riffle usa pool FRESCHI (consumabili) per inizio/centro/fine, così i
// valori pescati durante quel riffle non si ripetono finché il pool non è
// esaurito e si ricarica.
function riffleUnico(mazzo: Carta[], config: ConfigShuffle): Carta[] {
  let { sopra, sotto } = tagliaMazzo(mazzo, config);
  const risultato: Carta[] = [];

  const poolInizioSopra = new PoolConsumabile(config.gruppettoInizioSopra);
  const poolInizioSotto = new PoolConsumabile(config.gruppettoInizioSotto);
  const poolCentroSopra = new PoolConsumabile(config.gruppettoCentroSopra);
  const poolCentroSotto = new PoolConsumabile(config.gruppettoCentroSotto);
  const poolFineSopra = new PoolConsumabile(config.gruppettoFineSopra);
  const poolFineSotto = new PoolConsumabile(config.gruppettoFineSotto);

  let mucchioCorrente: 'sopra' | 'sotto' = Math.random() < config.probabilitaPartenzaSopra ? 'sopra' : 'sotto';
  let indiceGruppetto = 0;

  while (sopra.length > 0 || sotto.length > 0) {
    const mucchioAttivo = mucchioCorrente === 'sopra' ? sopra : sotto;
    const mucchioAltro = mucchioCorrente === 'sopra' ? sotto : sopra;

    if (mucchioAttivo.length === 0) {
      // il mucchio corrente è esaurito, l'altro chiude tutto insieme
      risultato.push(...mucchioAltro);
      break;
    }

    // È l'ultimo gruppetto possibile se, dopo questo, uno dei due mucchi
    // resterà comunque vuoto al giro successivo: lo verifichiamo a posteriori
    // (non possiamo saperlo con certezza a priori data la natura variabile
    // delle dimensioni pescate), quindi trattiamo come "fine" il gruppetto
    // quando il mucchio ALTRO è già vuoto o il mucchio attivo è l'ultimo a
    // esaurirsi. In pratica: usiamo "fine" quando è il primo gruppetto E
    // contemporaneamente l'ultimo (mazzo con un solo mucchio popolato), o
    // quando il mucchio attivo sta per esaurirsi in questo giro.
    const eIlPrimo = indiceGruppetto === 0;
    const eProbabilmenteUltimo = mucchioAltro.length === 0;

    let dimensioneGruppetto: number;
    if (eProbabilmenteUltimo) {
      dimensioneGruppetto = mucchioCorrente === 'sopra' ? poolFineSopra.estrai() : poolFineSotto.estrai();
    } else if (eIlPrimo) {
      dimensioneGruppetto = mucchioCorrente === 'sopra' ? poolInizioSopra.estrai() : poolInizioSotto.estrai();
    } else {
      dimensioneGruppetto = mucchioCorrente === 'sopra' ? poolCentroSopra.estrai() : poolCentroSotto.estrai();
    }

    // Se il valore estratto eccede il rimanente, il gruppetto si chiude con la rimanenza.
    dimensioneGruppetto = Math.min(dimensioneGruppetto, mucchioAttivo.length);

    const gruppetto = mucchioAttivo.splice(0, dimensioneGruppetto);
    risultato.push(...gruppetto);

    indiceGruppetto++;
    mucchioCorrente = mucchioCorrente === 'sopra' ? 'sotto' : 'sopra';
  }

  return risultato;
}

// ----------------------------------------------------------------------------
// 🌟 Shuffle completo: N riffle in sequenza
// ----------------------------------------------------------------------------
export function shuffleEmpirico(mazzoIniziale: Carta[], config: ConfigShuffle = CONFIG_DEFAULT): Carta[] {
  const numeroRiffle = estraiValorePesato(config.numeroRiffle);

  let mazzo = [...mazzoIniziale];
  for (let i = 0; i < numeroRiffle; i++) {
    mazzo = riffleUnico(mazzo, config);
  }

  return mazzo;
}

// ----------------------------------------------------------------------------
// ✂️ Taglio semplice (senza intreccio) — usato nella fase di sorteggio
// ----------------------------------------------------------------------------
// A differenza di tagliaMazzo() (che divide in due mucchi da intrecciare
// nel riffle), questo taglio è un singolo spostamento di blocco: le prime N
// carte vengono spostate in fondo al mazzo, senza alcun intreccio. N è
// scelto casualmente su TUTTO il range del mazzo (1 a lunghezza-1), non
// limitato ai valori empirici del taglio iniziale del riffle.
export function tagliaSemplice(mazzo: Carta[]): Carta[] {
  if (mazzo.length < 2) return [...mazzo];
  const n = 1 + Math.floor(Math.random() * (mazzo.length - 1)); // 1..length-1
  return [...mazzo.slice(n), ...mazzo.slice(0, n)];
}

// ----------------------------------------------------------------------------
// 🃏 Costruzione del mazzo "come da nuovo incellofanato"
// ----------------------------------------------------------------------------
// Asso→Re per ogni seme, poi i due jolly in fondo (rosso e nero) — salvo
// che la variante scelta li escluda (es. alcune varianti giocano senza
// jolly, mazzo da 104 carte invece di 108). Due mazzi da 54/52, distinti dal
// dorso (rosso/blu).
export function costruisciMazzoOrdinato(includiJolly: boolean = true): Carta[] {
  const semi = ['Cuori', 'Quadri', 'Fiori', 'Picche'];
  const mazzo: Carta[] = [];
  let cardId = 0;

  const dorsi: Array<'rosso' | 'blu'> = ['rosso', 'blu'];

  for (const dorso of dorsi) {
    for (const seme of semi) {
      const colore: 'rosso' | 'nero' = (seme === 'Cuori' || seme === 'Quadri') ? 'rosso' : 'nero';
      for (let valore = 1; valore <= 13; valore++) {
        mazzo.push({
          id: `c-${cardId++}`,
          valore,
          seme,
          tipo: valore === 2 ? 'Pinella' : 'Normale',
          dorso,
          colore,
        });
      }
    }
    // due jolly per mazzo da 54: uno stampato rosso, uno stampato nero (27+27 per mazzo)
    // — esclusi se la variante non li usa (mazzo da 52 per mazzo, 104 totali)
    if (includiJolly) {
      mazzo.push({ id: `j-${cardId++}`, valore: 0, seme: 'Jolly', tipo: 'Jolly', dorso, colore: 'rosso' });
      mazzo.push({ id: `j-${cardId++}`, valore: 0, seme: 'Jolly', tipo: 'Jolly', dorso, colore: 'nero' });
    }
  }

  return mazzo;
}
