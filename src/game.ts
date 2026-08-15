import type { Game } from 'boardgame.io';
import { costruisciMazzoOrdinato, shuffleEmpirico, tagliaSemplice } from './shuffle';
import type { Carta, Rng } from './shuffle';
import { determinaVincitoreSorteggio } from './sorteggio';
import { REGOLE_BURRACO_ITALIANO } from './regole-varianti';
import type { RegoleVariante } from './regole-varianti';

// Ri-esportiamo Carta così App.tsx continua a importarlo da qui
// (import type { Carta } from './game'), come prima.
export type { Carta };

export interface PlayerState {
  mano: Carta[];
  haPresoPozzetto: boolean;
  haPescato: boolean;
}

export interface G {
  mazzo: Carta[];
  monteScarti: Carta[];
  pozzetto1: Carta[];
  pozzetto2: Carta[];
  giocatori: { [key: string]: PlayerState };

  // --- Regole della variante attiva per questa partita ---
  // IMPORTANTE: vive dentro G (non come config esterna) perché sia le moves
  // che un futuro ai.enumerate(G, ctx) per il bot ricevono SOLO G e ctx —
  // deve essere l'unica fonte di verità raggiungibile da entrambi. Solo
  // dati puri (vedi regole-varianti.ts), niente funzioni, per restare
  // serializzabile.
  regoleVariante: RegoleVariante;

  // --- Stato della fase di sorteggio (vedi FLUSSO_GIOCO.md sezione 2.1) ---
  carteSorteggio: Record<string, Carta> | null; // 1 carta scoperta per giocatore, durante il sorteggio
  giocatoreDiManoId: string | null; // determinato a fine sorteggio
  sorteggioCompletato: boolean; // true quando il giocatore ha chiuso il popup risultato
}

// ----------------------------------------------------------------------------
// 🔧 Setup — costruisce SOLO il mazzo grezzo mescolato. La distribuzione
// vera (mani + pozzetti + monte scarti) avviene a fine fase sorteggio,
// dopo aver determinato il giocatore di mano — vedi eseguiSorteggio() e la
// move confermaSorteggio().
//
// Variante attiva: Burraco Italiano, fissa per ora (prima versione
// giocabile completa — vedi VARIANTI_DI_GIOCO.md). Quando ci sarà la
// selezione variante in lobby, questo diventerà un parametro di setup.
// ----------------------------------------------------------------------------
const setup = (): G => {
  const regoleVariante = REGOLE_BURRACO_ITALIANO;

  // Il mazzo parte ORDINATO ("nuovo incellofanato", vedi FLUSSO_GIOCO.md
  // sezione 2.1): il primo mescolamento avviene dentro eseguiCicloSorteggio,
  // non qui. Mescolare già in setup() significherebbe che il sorteggio non
  // partirebbe più dal vero mazzo ordinato.
  const mazzoOrdinato = costruisciMazzoOrdinato(regoleVariante.includiJolly);

  const giocatori: { [key: string]: PlayerState } = {};
  // Le mani verranno popolate a fine sorteggio — per ora vuote.

  return {
    mazzo: mazzoOrdinato,
    monteScarti: [],
    pozzetto1: [],
    pozzetto2: [],
    giocatori,
    regoleVariante,
    carteSorteggio: null,
    giocatoreDiManoId: null,
    sorteggioCompletato: false,
  };
};

// ----------------------------------------------------------------------------
// 🎲 Esegue un ciclo di sorteggio: mescola (3-7 riffle) + taglio semplice +
// distribuzione di 1 carta scoperta a testa. Se c'è parità, il chiamante
// (la move) ripete semplicemente richiamando questa funzione di nuovo.
// ----------------------------------------------------------------------------
function eseguiCicloSorteggio(mazzo: Carta[], numPlayers: number, rng: Rng): { mazzoRimanente: Carta[]; carteSorteggio: Record<string, Carta> } {
  let mazzoMescolato = shuffleEmpirico(mazzo, undefined, rng);
  mazzoMescolato = tagliaSemplice(mazzoMescolato, rng);

  const carteSorteggio: Record<string, Carta> = {};
  const mazzoRimanente = [...mazzoMescolato];
  for (let p = 0; p < numPlayers; p++) {
    const carta = mazzoRimanente.shift();
    if (carta) carteSorteggio[p.toString()] = carta;
  }

  return { mazzoRimanente, carteSorteggio };
}

// ----------------------------------------------------------------------------
// 🃏 Distribuzione normale (mani + pozzetti + monte scarti), a partire dal
// mazzo così com'è rimasto dopo il sorteggio (con le 4 carte reinserite e
// rimescolato). Round-robin a partire dal giocatore 0 per ora — la vera
// logica "a partire dal giocatore di mano" (FLUSSO_GIOCO.md sezione 2.6)
// verrà integrata quando affronteremo dealer/taglio in un passo successivo.
// ----------------------------------------------------------------------------
interface StatoDistribuito {
  mazzo: Carta[];
  monteScarti: Carta[];
  pozzetto1: Carta[];
  pozzetto2: Carta[];
  giocatori: { [key: string]: PlayerState };
}

function distribuisci(mazzoMescolato: Carta[], numPlayers: number): StatoDistribuito {
  const carteDaDistribuire = [...mazzoMescolato];

  const giocatori: { [key: string]: PlayerState } = {};
  for (let p = 0; p < numPlayers; p++) {
    giocatori[p.toString()] = {
      mano: carteDaDistribuire.splice(0, 11),
      haPresoPozzetto: false,
      haPescato: false,
    };
  }

  let p1: Carta[] = [];
  let p2: Carta[] = [];
  if (numPlayers === 3) {
    p1 = carteDaDistribuire.splice(0, 11);
    p2 = carteDaDistribuire.splice(0, 18);
  } else {
    p1 = carteDaDistribuire.splice(0, 11);
    p2 = carteDaDistribuire.splice(0, 11);
  }

  const monteScarti: Carta[] = carteDaDistribuire.splice(0, 1);

  return {
    mazzo: carteDaDistribuire,
    monteScarti,
    pozzetto1: p1,
    pozzetto2: p2,
    giocatori,
  };
}

// ----------------------------------------------------------------------------
// 🔀 Reinserisce le carte di sorteggio nel mazzo in posizioni casuali
// distinte (vedi FLUSSO_GIOCO.md sezione 2.2).
// ----------------------------------------------------------------------------
function reinserisciCarteSorteggio(mazzo: Carta[], carteSorteggio: Record<string, Carta>, rng: Rng): Carta[] {
  let risultato = [...mazzo];
  const carte = Object.values(carteSorteggio);

  for (const carta of carte) {
    const posizione = Math.floor(rng() * (risultato.length + 1));
    risultato = [...risultato.slice(0, posizione), carta, ...risultato.slice(posizione)];
  }

  return risultato;
}

export const BurracoGame: Game<G> = {
  name: 'burraco',

  // Seed del PRNG di boardgame.io: rende lo shuffle deterministico e
  // ripetibile (utile in debug e per replay). Cambialo per ottenere una
  // partita con mescolamento diverso. Il framework lo passa a `random`
  // nelle moves (vedi boardgameio-docs/random.md sezione "Seed").
  seed: 42,

  setup: () => setup(),

  phases: {
    sorteggio: {
      start: true,
      moves: {
        // Esegue (o ri-esegue, in caso di parità) un ciclo di sorteggio.
        eseguiSorteggio: ({ G, ctx, random }) => {
          // random di boardgame.io: PRNG seedato dal framework, puro e
          // replicabile lato server (vedi boardgameio-docs/random.md).
          const rng: Rng = () => random.Number();

          // Se questo è un RETRY dopo una parità, le 4 carte del tentativo
          // precedente sono ancora "fuori" dal mazzo (in G.carteSorteggio) e
          // vanno reinserite prima di procedere, altrimenti si perdono e il
          // mazzo si riduce ad ogni retry.
          let mazzoDiPartenza = G.mazzo;
          if (G.carteSorteggio && !G.giocatoreDiManoId) {
            mazzoDiPartenza = reinserisciCarteSorteggio(G.mazzo, G.carteSorteggio, rng);
          }

          const { mazzoRimanente, carteSorteggio } = eseguiCicloSorteggio(mazzoDiPartenza, ctx.numPlayers, rng);
          const risultato = determinaVincitoreSorteggio(carteSorteggio);

          G.mazzo = mazzoRimanente;
          G.carteSorteggio = carteSorteggio;

          if (risultato.vincitorePlayerId !== null) {
            G.giocatoreDiManoId = risultato.vincitorePlayerId;
          }
          // Se c'è parità, giocatoreDiManoId resta null: la UI mostrerà la
          // parità e permetterà di richiamare eseguiSorteggio() di nuovo —
          // che a sua volta reinserirà queste carte prima di ripescare.
        },

        // Chiamata dal click sul popup "Il giocatore di mano è: ...".
        // Reinserisce le carte di sorteggio, rimescola, e distribuisce.
        // Non serve chiamare events.endPhase() esplicitamente: endIf (sotto)
        // controlla automaticamente G.sorteggioCompletato dopo questa move
        // e attiva la transizione a 'gioco' da solo.
        confermaSorteggio: ({ G, ctx, random }) => {
          if (!G.giocatoreDiManoId || !G.carteSorteggio) return;

          const rng: Rng = () => random.Number();

          const mazzoConCarteReinserite = reinserisciCarteSorteggio(G.mazzo, G.carteSorteggio, rng);
          const mazzoRimescolato = shuffleEmpirico(mazzoConCarteReinserite, undefined, rng);

          const statoDistribuito = distribuisci(mazzoRimescolato, ctx.numPlayers);

          G.mazzo = statoDistribuito.mazzo;
          G.monteScarti = statoDistribuito.monteScarti;
          G.pozzetto1 = statoDistribuito.pozzetto1;
          G.pozzetto2 = statoDistribuito.pozzetto2;
          G.giocatori = statoDistribuito.giocatori;
          G.sorteggioCompletato = true;
        },
      },
      endIf: ({ G }) => G.sorteggioCompletato,
      next: 'gioco',
    },

    gioco: {
      turn: {
        onBegin: ({ G, ctx }) => {
          if (G.giocatori[ctx.currentPlayer]) {
            G.giocatori[ctx.currentPlayer].haPescato = false;
          }
        },
      },

      moves: {
        pescaCarta: ({ G, ctx }) => {
          const player = G.giocatori[ctx.currentPlayer];
          if (!player || player.haPescato || G.mazzo.length === 0) return;

          const carta = G.mazzo.shift();
          if (carta) {
            player.mano.push(carta);
            player.haPescato = true;
          }
        },

        raccogliScarti: ({ G, ctx }) => {
          const player = G.giocatori[ctx.currentPlayer];
          if (!player || player.haPescato || G.monteScarti.length === 0) return;

          player.mano.push(...G.monteScarti);
          G.monteScarti = [];
          player.haPescato = true;
        },

        scartaCarta: ({ G, ctx, events }, cardId: string) => {
          const player = G.giocatori[ctx.currentPlayer];
          if (!player || !player.haPescato) return;

          const cardIndex = player.mano.findIndex(c => c.id === cardId);
          if (cardIndex !== -1) {
            const [cartaScartata] = player.mano.splice(cardIndex, 1);
            G.monteScarti.push(cartaScartata);
            events.endTurn();
          }
        },
      },
    },
  },
};
