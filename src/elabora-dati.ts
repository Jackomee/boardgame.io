// ============================================================================
// ELABORAZIONE DATI EMPIRICI - Shuffle Burraco
// ============================================================================
// Dati trascritti a mano dal PDF fornito (CamScanner 09-08-2026).
// Ogni esperimento: taglio (SOTTO/SOPRA), sequenza di gruppetti alternati.
// Convenzione: il primo gruppetto viene da SOPRA, TRANNE quando il primo
// valore della colonna SOPRA è una riga/trattino (esperimenti 4 e 6): in quel
// caso il primo gruppetto viene da SOTTO.
// ============================================================================

interface EsperimentoGrezzo {
  sotto: number;
  sopra: number;
  sequenzaSotto: number[];
  sequenzaSopra: number[];
  partenzaDaSotto: boolean; // true se il primo gruppetto viene da SOTTO (eccezione)
}

const ESPERIMENTI: EsperimentoGrezzo[] = [
  {
    sotto: 46, sopra: 62,
    sequenzaSotto: [4, 2, 2, 4, 2, 1, 2, 3, 3, 2, 3, 1, 8, 9],
    sequenzaSopra: [8, 1, 3, 2, 2, 2, 2, 1, 4, 1, 17, 2, 1, 2, 14],
    partenzaDaSotto: false,
  },
  {
    sotto: 49, sopra: 59,
    sequenzaSotto: [3, 2, 2, 2, 4, 1, 4, 3, 5, 3, 2, 3, 3, 6, 2, 4],
    sequenzaSopra: [12, 1, 1, 3, 3, 1, 2, 6, 2, 2, 6, 3, 1, 4, 2, 10],
    partenzaDaSotto: false,
  },
  {
    sotto: 44, sopra: 64,
    sequenzaSotto: [3, 1, 1, 1, 4, 3, 2, 3, 3, 3, 2, 3, 2, 5, 1, 3, 1, 1, 2],
    sequenzaSopra: [18, 1, 1, 3, 1, 6, 1, 4, 2, 4, 3, 1, 5, 7, 2, 1, 1, 1, 2],
    partenzaDaSotto: false,
  },
  {
    sotto: 51, sopra: 57,
    sequenzaSotto: [2, 1, 3, 1, 2, 1, 3, 1, 1, 1, 2, 3, 4, 2, 2, 3, 1, 3, 1, 2, 1, 5, 4, 1, 1],
    sequenzaSopra: [6, 1, 3, 2, 1, 2, 2, 1, 1, 1, 2, 2, 5, 1, 1, 1, 1, 1, 6, 1, 1, 6, 3, 3, 3],
    partenzaDaSotto: true,
  },
  {
    sotto: 49, sopra: 59,
    sequenzaSotto: [1, 1, 2, 3, 2, 1, 1, 2, 2, 2, 2, 2, 3, 5, 1, 4, 2, 1, 3, 9],
    sequenzaSopra: [6, 3, 2, 2, 5, 4, 1, 2, 2, 1, 5, 1, 3, 9, 1, 3, 2, 1, 4, 2],
    partenzaDaSotto: false,
  },
  {
    sotto: 49, sopra: 59,
    sequenzaSotto: [3, 1, 4, 3, 1, 5, 2, 3, 4, 1, 1, 2, 6, 1, 4, 2, 2, 2, 2],
    sequenzaSopra: [5, 2, 2, 7, 1, 2, 2, 8, 3, 2, 2, 4, 5, 1, 2, 1, 3, 2, 5],
    partenzaDaSotto: true,
  },
  {
    sotto: 52, sopra: 56,
    sequenzaSotto: [1, 2, 3, 1, 1, 3, 2, 2, 1, 4, 2, 2, 2, 3, 1, 1, 1, 2, 2, 2, 14],
    sequenzaSopra: [9, 2, 2, 1, 2, 4, 2, 3, 1, 3, 4, 3, 1, 3, 3, 3, 2, 4, 1, 2, 1],
    partenzaDaSotto: false,
  },
];

// ----------------------------------------------------------------------------
// Ricostruzione della sequenza intrecciata reale (alternando sotto/sopra)
// ----------------------------------------------------------------------------
function ricostruisciSequenza(esp: EsperimentoGrezzo): number[] {
  const sequenza: number[] = [];
  let daSotto = esp.partenzaDaSotto;
  let iSotto = 0;
  let iSopra = 0;

  while (iSotto < esp.sequenzaSotto.length || iSopra < esp.sequenzaSopra.length) {
    if (daSotto) {
      if (iSotto < esp.sequenzaSotto.length) {
        sequenza.push(esp.sequenzaSotto[iSotto++]);
      }
    } else {
      if (iSopra < esp.sequenzaSopra.length) {
        sequenza.push(esp.sequenzaSopra[iSopra++]);
      }
    }
    daSotto = !daSotto;
  }

  return sequenza;
}

// ----------------------------------------------------------------------------
// Verifica di coerenza: la somma della sequenza deve dare sotto+sopra
// ----------------------------------------------------------------------------
console.log('=== Verifica coerenza somme ===');
ESPERIMENTI.forEach((esp, i) => {
  const sequenza = ricostruisciSequenza(esp);
  const somma = sequenza.reduce((a, b) => a + b, 0);
  const atteso = esp.sotto + esp.sopra;
  const ok = somma === atteso;
  console.log(`Esperimento ${i + 1} (${esp.sotto}/${esp.sopra}): somma sequenza = ${somma}, atteso = ${atteso} ${ok ? '✅' : '❌ MISMATCH'}`);
  if (!ok) {
    console.log(`  Sequenza: [${sequenza.join(', ')}]`);
  }
});

// ----------------------------------------------------------------------------
// Estrazione: taglio iniziale, primo gruppetto, ultimo gruppetto, centrali
// ----------------------------------------------------------------------------
const tagli: number[] = [];
const primiGruppetti: number[] = [];
const ultimiGruppetti: number[] = [];
const gruppettiCentrali: number[] = [];

ESPERIMENTI.forEach(esp => {
  tagli.push(esp.sotto); // registriamo il valore "sotto" come punto di taglio (per convenzione)

  const sequenza = ricostruisciSequenza(esp);
  if (sequenza.length === 0) return;

  primiGruppetti.push(sequenza[0]);
  if (sequenza.length > 1) {
    ultimiGruppetti.push(sequenza[sequenza.length - 1]);
  }
  if (sequenza.length > 2) {
    gruppettiCentrali.push(...sequenza.slice(1, -1));
  }
});

// ----------------------------------------------------------------------------
// Costruzione tabelle di frequenza {valori, occorrenze}
// ----------------------------------------------------------------------------
function costruisciTabella(dati: number[]): { valori: number[]; occorrenze: number[] } {
  const conteggio = new Map<number, number>();
  for (const v of dati) {
    conteggio.set(v, (conteggio.get(v) || 0) + 1);
  }
  const valoriOrdinati = [...conteggio.keys()].sort((a, b) => a - b);
  return {
    valori: valoriOrdinati,
    occorrenze: valoriOrdinati.map(v => conteggio.get(v)!),
  };
}

console.log('\n=== Tabella TAGLIO INIZIALE (valore "sotto") ===');
console.log(JSON.stringify(costruisciTabella(tagli), null, 2));

console.log('\n=== Tabella PRIMO GRUPPETTO (gruppettoInizio) ===');
console.log(JSON.stringify(costruisciTabella(primiGruppetti), null, 2));

console.log('\n=== Tabella ULTIMO GRUPPETTO (gruppettoFine/cesarini) ===');
console.log(JSON.stringify(costruisciTabella(ultimiGruppetti), null, 2));

console.log('\n=== Tabella GRUPPETTI CENTRALI (gruppettoCentro) ===');
console.log(JSON.stringify(costruisciTabella(gruppettiCentrali), null, 2));

console.log('\n=== Riepilogo conteggi ===');
console.log('N. esperimenti:', ESPERIMENTI.length);
console.log('N. valori taglio:', tagli.length);
console.log('N. primi gruppetti:', primiGruppetti.length);
console.log('N. ultimi gruppetti:', ultimiGruppetti.length);
console.log('N. gruppetti centrali:', gruppettiCentrali.length);
