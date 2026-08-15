import type { Game } from 'boardgame.io';
import { costruisciMazzoOrdinato, shuffleEmpirico, tagliaSemplice } from './shuffle';
import type { Carta, Rng } from './shuffle';
import { determinaVincitoreSorteggio } from './sorteggio';
import { REGOLE_BURRACO_ITALIANO } from './varianti';
import type { RegoleVariante } from './varianti';
import type { Combinazione } from './punteggi';

// Ri-esportiamo Carta così App.tsx continua a importarlo da qui
// (import type { Carta } from './game'), come prima.
export type { Carta };

// Carte "appena pescate/raccolte": servono per l'evidenziazione UI (15% piu
// scure) delle carte arrivate in mano questo turno. Vengono azzerate
// all'inizio di ogni turno (onBegin).
export interface PlayerState {
  mano: Carta[];
  carteAppenaArrivate: Carta[];   // pescate o raccolte in questo turno (per highlight UI)
  haPresoPozzetto: boolean;
  haPescato: boolean;             // true dopo pesca o raccolta scarti
  haCalatoQuestoTurno: boolean;    // true se ha calato/legato almeno una combinazione
  haChiuso: boolean;              // true quando il giocatore chiude la propria mano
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

  // --- Combinazioni calate (linee) e stato di gioco ---
  // Le combinazioni sono raggruppate PER LINEA (coppia). A 4 giocatori
  // le linee sono NS (playerID 0,2) e EO (playerID 1,3); a 2 ogni
  // giocatore e una linea; a 3 c'e un solista e una coppia.
  linee: { [lineaId: string]: LineaState };
  // Mappa playerID -> lineaId di appartenenza (es. '0'->'NS').
  mappaGiocatoreLinea: { [playerId: string]: string };
  // Quale pozzetto compete a quale linea: 'pozzetto1' | 'pozzetto2' -> lineaId.
  // Assegnato a inizio gioco: ogni linea prende un pozzetto di competenza.
  pozzettoLinea: { pozzetto1: string | null; pozzetto2: string | null };

  // --- Stato mazzo / stallo ---
  // true se il pozzetto superiore e gia stato riciclato a mazzo (esaurimento).
  pozzettoSuperioreRiciclato: boolean;
  pozzettoInferioreRiciclato: boolean;

  // --- Punteggi ---
  punteggioPartita: { [lineaId: string]: number }; // cumulativo di partita
  punteggioMano: { [lineaId: string]: number };    // dell'ultima mano

  // --- Modalita partita ---
  // 'secca' | punteggio soglia (505/1005/1505/2005)
  modalita: 'secca' | number; // number = soglia a punteggio
  manoCorrente: number; // contatore smazzate
}

// Stato di una linea (coppia): combinazioni calate + tracciamento requisiti.
export interface LineaState {
  combinazioni: Combinazione[];       // tutte le combinazioni calate dalla linea
  haPresoPozzetto: boolean;            // la linea ha preso il proprio pozzetto
  haFattoBurraco: boolean;             // la linea ha calato almeno un burraco (>=7 carte)
  haChiuso: boolean;                   // la linea ha chiuso la mano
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
// ----------------------------------------------------------------------------
// Linee (coppie): mappa playerID -> lineaId e assegnazione pozzetti.
// A 4 giocatori: NS (0,2) vs EO (1,3). A 2: ogni giocatore e una linea.
// A 3: solista (0) + coppia (1,2). Il solista prende il pozzetto da 18.
// ----------------------------------------------------------------------------
export function costruisciLinee(numPlayers: number): {
  linee: { [lineaId: string]: LineaState };
  mappa: { [playerId: string]: string };
  pozzettoLinea: { pozzetto1: string | null; pozzetto2: string | null };
} {
  const lineaVuota = (): LineaState => ({
    combinazioni: [],
    haPresoPozzetto: false,
    haFattoBurraco: false,
    haChiuso: false,
  });

  if (numPlayers === 2) {
    return {
      linee: { '0': lineaVuota(), '1': lineaVuota() },
      mappa: { '0': '0', '1': '1' },
      pozzettoLinea: { pozzetto1: '0', pozzetto2: '1' },
    };
  }
  if (numPlayers === 3) {
    // solista = '0' (prende pozzetto da 18 = pozzetto2), coppia = '1' (1+2)
    return {
      linee: { '0': lineaVuota(), '1': lineaVuota() },
      mappa: { '0': '0', '1': '1', '2': '1' },
      pozzettoLinea: { pozzetto1: '1', pozzetto2: '0' },
    };
  }
  // 4 giocatori: NS (0,2) vs EO (1,3)
  return {
    linee: { NS: lineaVuota(), EO: lineaVuota() },
    mappa: { '0': 'NS', '1': 'EO', '2': 'NS', '3': 'EO' },
    pozzettoLinea: { pozzetto1: 'NS', pozzetto2: 'EO' },
  };
}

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
    linee: {},
    mappaGiocatoreLinea: {},
    pozzettoLinea: { pozzetto1: null, pozzetto2: null },
    pozzettoSuperioreRiciclato: false,
    pozzettoInferioreRiciclato: false,
    punteggioPartita: {},
    punteggioMano: {},
    modalita: 'secca',
    manoCorrente: 0,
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
      carteAppenaArrivate: [],
      haPresoPozzetto: false,
      haPescato: false,
      haCalatoQuestoTurno: false,
      haChiuso: false,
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

// ----------------------------------------------------------------------------
// Helper: linea di un giocatore + requisiti di chiusura + matte
// ----------------------------------------------------------------------------
import { creaCombinazione, puoAttaccareCarte, isJolly, isPinella } from './punteggi';
import { calcolaRisultatoMano } from './punteggi';

function lineaDi(G: G, playerId: string): LineaState | undefined {
  const lineaId = G.mappaGiocatoreLinea[playerId];
  return lineaId ? G.linee[lineaId] : undefined;
}

// Verifica se una linea ha i requisiti per chiudere (pozzetto preso + burraco).
function lineaHaRequisitiChiusura(linea: LineaState): boolean {
  return linea.haPresoPozzetto && linea.haFattoBurraco;
}

// Carta "matta": Jolly o pinella (non scartabile come ultima carta in chiusura).
function eMatta(carta: Carta): boolean {
  return isJolly(carta) || isPinella(carta);
}

// ----------------------------------------------------------------------------
// Helper: esaurimento mazzo -> riciclo pozzetti (FLUSSO_GIOCO.md sezione 7.1/7.2)
// Chiama questo dopo ogni pesca che potrebbe aver svuotato il mazzo.
// ----------------------------------------------------------------------------
function gestisciEsaurimentoMazzo(G: G): void {
  if (G.mazzo.length > 0) return;

  // Primo esaurimento: ricicla pozzetto SUPERIORE (pozzetto2) se non gia fatto.
  if (!G.pozzettoSuperioreRiciclato && G.pozzetto2.length > 0) {
    G.mazzo = shuffleEmpirico(G.pozzetto2);
    G.pozzetto2 = [];
    G.pozzettoSuperioreRiciclato = true;
    // La linea che non aveva ancora preso il pozzetto superiore non potra piu farlo.
    // (Il blocco e implicito: pozzetto2 ora e vuoto.)
    return;
  }
  // Secondo esaurimento: ricicla pozzetto INFERIORE (pozzetto1) se non gia fatto.
  if (!G.pozzettoInferioreRiciclato && G.pozzetto1.length > 0) {
    G.mazzo = shuffleEmpirico(G.pozzetto1);
    G.pozzetto1 = [];
    G.pozzettoInferioreRiciclato = true;
    return;
  }
  // Terzo caso: entrambi esauriti. La condizione di stallo vera viene
  // gestita in eStalloVero() chiamata da endIf del turno.
}

// Stallo vero: 1 carta nel mazzo E 1 carta nel monte scarti (sezione 7.3).
function eStalloVero(G: G): boolean {
  return G.mazzo.length === 1 && G.monteScarti.length === 1;
}

// ----------------------------------------------------------------------------
// Helper: controlla se la mano e finita (tutti i giocatori della/le linea/e
// hanno chiuso, oppure stallo).
// ----------------------------------------------------------------------------
// ----------------------------------------------------------------------------
// Helper: conteggio punteggi a fine mano (FLUSSO_GIOCO.md sezione 8).
// Per ciascuna linea: punti combinazioni + bonus chiusura - controvalore mano
// - penalita pozzetto non preso (100). Aggiorna G.punteggioMano e il cumulativo.
// ----------------------------------------------------------------------------
function calcolaPunteggiFineMano(G: G): void {
  G.punteggioMano = {};
  for (const [lineaId, linea] of Object.entries(G.linee)) {
    // Raccogli le carte residue in mano di tutti i giocatori della linea.
    const carteInMano: Carta[] = [];
    for (const [pid, lid] of Object.entries(G.mappaGiocatoreLinea)) {
      if (lid === lineaId) {
        const ps = G.giocatori[pid];
        if (ps) carteInMano.push(...ps.mano);
      }
    }
    const risultato = calcolaRisultatoMano(
      linea.combinazioni,
      carteInMano,
      linea.haChiuso,
      G.regoleVariante
    );
    let totale = risultato.totale;
    // Penalita pozzetto non preso: -100 (sezione 5.3).
    if (!linea.haPresoPozzetto) totale -= 100;
    G.punteggioMano[lineaId] = totale;
    G.punteggioPartita[lineaId] = (G.punteggioPartita[lineaId] || 0) + totale;
  }
}

// ----------------------------------------------------------------------------
// Helper: la partita e finita? (sezione 9.1)
// Partita secca: finisce dopo la prima mano. A punteggio: quando una linea
// raggiunge/supera la soglia al termine di una mano.
// ----------------------------------------------------------------------------
function partitaFinita(G: G): boolean {
  if (G.modalita === 'secca') return G.manoCorrente >= 1;
  const soglia = G.modalita as number;
  return Object.values(G.punteggioPartita).some(p => p >= soglia);
}

// ----------------------------------------------------------------------------
// Helper: ricostruisce il mazzo per la mano successiva (sezione 6, ordine
// stack: mazzo residuo + scarti, poi carte in mano residue, poi combinazioni).
// Azzera lo stato per la nuova mano mantenendo punteggioPartita e modalita.
// ----------------------------------------------------------------------------
function ricostruiscipPerNuovaMano(G: G, numPlayers: number): void {
  // 1. Raccogli tutte le carte in gioco in ordine di stack.
  const carte: Carta[] = [];
  // mazzo residuo + monte scarti
  carte.push(...G.mazzo);
  carte.push(...G.monteScarti);
  // carte in mano residue
  for (const ps of Object.values(G.giocatori)) carte.push(...ps.mano);
  // combinazioni calate (per linea)
  for (const linea of Object.values(G.linee))
    for (const combo of linea.combinazioni) carte.push(...combo.carte);

  // 2. Rimescola e ridistribuisci (nuovo sorteggio saltato: rotazione ruoli).
  const rng = Math.random; // mano successiva: non c'e sorteggio carte, usa rng di fallback
  let mazzo = shuffleEmpirico(carte, undefined, rng);

  // 3. Ridistribuisci mani + pozzetti + monte scarti (come distribuisci).
  const stato = distribuisci(mazzo, numPlayers);
  G.mazzo = stato.mazzo;
  G.monteScarti = stato.monteScarti;
  G.pozzetto1 = stato.pozzetto1;
  G.pozzetto2 = stato.pozzetto2;
  G.giocatori = stato.giocatori;

  // 4. Reset linee (mantenendo la composizione).
  const { linee, mappa, pozzettoLinea } = costruisciLinee(numPlayers);
  G.linee = linee;
  G.mappaGiocatoreLinea = mappa;
  G.pozzettoLinea = pozzettoLinea;
  G.pozzettoSuperioreRiciclato = false;
  G.pozzettoInferioreRiciclato = false;
  G.punteggioMano = {};
  G.manoCorrente += 1;

  // 5. Rotazione giocatore di mano (prossimo in senso orario).
  // (gestito dal framework via playOrder; qui aggiorniamo solo il riferimento.)
  // Nota: la rotazione ruoli dealer/taglio e implicita nel nuovo ordine.
}

function manoFinita(G: G): boolean {
  if (eStalloVero(G)) return true;

  // A 2 e 3 giocatori: la mano finisce quando l'unica linea che stava chiudendo
  // ha chiuso, e (per 4) il compagno ha esaurito le carte. Per ora, criterio
  // semplificato: la mano finisce quando tutti i giocatori ancora "in gioco"
  // (non haChiuso) sono 0. Lo raffiniamo con la chiusura al volo/con scarto.
  const giocatoriInGioco = Object.entries(G.giocatori).filter(
    ([, ps]) => !ps.haChiuso
  );
  return giocatoriInGioco.length === 0;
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

          // Inizializza le linee (coppie) e l'associazione pozzetto->linea.
          const { linee, mappa, pozzettoLinea } = costruisciLinee(ctx.numPlayers);
          G.linee = linee;
          G.mappaGiocatoreLinea = mappa;
          G.pozzettoLinea = pozzettoLinea;
          // Inizializza i punteggi di partita a 0 per ogni linea.
          G.punteggioPartita = {};
          for (const lineaId of Object.keys(linee)) G.punteggioPartita[lineaId] = 0;

          G.sorteggioCompletato = true;
        },
      },
      endIf: ({ G }) => G.sorteggioCompletato,
      next: 'gioco',
    },

    gioco: {
      turn: {
        onBegin: ({ G, ctx }) => {
          const player = G.giocatori[ctx.currentPlayer];
          if (player) {
            player.haPescato = false;
            player.carteAppenaArrivate = [];
            player.haCalatoQuestoTurno = false;
          }
        },

        // Fine mano: tutti i giocatori hanno chiuso, oppure stallo vero
        // (1 mazzo + 1 scarti). Allo stallo non si assegna bonus chiusura
        // (gestito da calcolaPunteggiFineMano via linea.haChiuso=false).
        endIf: ({ G, ctx }) => (manoFinita(G) ? { next: ctx.currentPlayer } : undefined),
        onEnd: ({ G }) => {
          calcolaPunteggiFineMano(G);
        },
      },

      moves: {
        // --- Pesca dal mazzo (1 carta) ---
        pescaCarta: ({ G, ctx }) => {
          const player = G.giocatori[ctx.currentPlayer];
          if (!player || player.haPescato || G.mazzo.length === 0) return;

          const carta = G.mazzo.shift();
          if (carta) {
            player.mano.push(carta);
            player.carteAppenaArrivate = [carta]; // highlight UI (15% piu scura)
            player.haPescato = true;
            gestisciEsaurimentoMazzo(G);
          }
        },

        // --- Raccogli l'intero monte scarti (standard burraco) ---
        raccogliScarti: ({ G, ctx }) => {
          const player = G.giocatori[ctx.currentPlayer];
          if (!player || player.haPescato || G.monteScarti.length === 0) return;

          const raccolte = [...G.monteScarti];
          player.mano.push(...raccolte);
          player.carteAppenaArrivate = raccolte; // tutte evidenziate come appena arrivate
          G.monteScarti = [];
          player.haPescato = true;
        },

        // --- Prende il pozzetto di competenza della propria linea ---
        // Avviene quando un giocatore esaurisce le carte calando (chiusura al
        // volo) o esplicitamente. La linea deve essere quella di competenza.
        prendiPozzetto: ({ G, ctx }) => {
          const player = G.giocatori[ctx.currentPlayer];
          if (!player) return;
          const linea = lineaDi(G, ctx.currentPlayer);
          if (!linea || linea.haPresoPozzetto) return; // gia preso

          // Determina quale pozzetto compete a questa linea.
          const lineaId = G.mappaGiocatoreLinea[ctx.currentPlayer];
          const ePozzetto1 = G.pozzettoLinea.pozzetto1 === lineaId;
          const ePozzetto2 = G.pozzettoLinea.pozzetto2 === lineaId;
          if (!ePozzetto1 && !ePozzetto2) return;

          const pozzetto = ePozzetto1 ? G.pozzetto1 : G.pozzetto2;
          if (pozzetto.length === 0) return; // gia riciclato/esaurito

          player.mano.push(...pozzetto);
          player.carteAppenaArrivate = [...pozzetto];
          if (ePozzetto1) G.pozzetto1 = [];
          else G.pozzetto2 = [];
          linea.haPresoPozzetto = true;
          player.haPresoPozzetto = true;
        },

        // --- Cala una nuova combinazione (validazione al click) ---
        // carteIds: id delle carte selezionate dalla mano. La validita viene
        // verificata qui con creaCombinazione; se non valida, INVALID move.
        calaCombinazione: ({ G, ctx }, carteIds: string[]) => {
          const player = G.giocatori[ctx.currentPlayer];
          if (!player || !player.haPescato) return;

          const linea = lineaDi(G, ctx.currentPlayer);
          if (!linea) return;

          // Estrai le carte selezionate dalla mano (nell'ordine della mano).
          const carteSelezionate = carteIds
            .map(id => player.mano.find(c => c.id === id))
            .filter((c): c is Carta => c !== undefined);
          if (carteSelezionate.length < 3) return; // min 3 carte

          const idCombinazione = `combo-${ctx.turn}-${linea.combinazioni.length}`;
          const combinazione = creaCombinazione(idCombinazione, carteSelezionate, G.regoleVariante);
          if (!combinazione) return; // non valida -> nessuna modifica

          // Rimuovi le carte dalla mano e registra la combinazione sulla linea.
          const idsSet = new Set(carteIds);
          player.mano = player.mano.filter(c => !idsSet.has(c.id));
          linea.combinazioni.push(combinazione);
          if (combinazione.carte.length >= 7) linea.haFattoBurraco = true;
          player.haCalatoQuestoTurno = true;

          // Chiusura al volo: se la mano e vuota e la linea ha i requisiti,
          // prende automaticamente il pozzetto di competenza e il turno
          // CONTINUA (il giocatore dovra comunque scartare per terminare).
          if (player.mano.length === 0 && lineaHaRequisitiChiusura(linea) && !linea.haPresoPozzetto) {
            const lineaId = G.mappaGiocatoreLinea[ctx.currentPlayer];
            const ePozzetto1 = G.pozzettoLinea.pozzetto1 === lineaId;
            const ePozzetto2 = G.pozzettoLinea.pozzetto2 === lineaId;
            if (ePozzetto1 && G.pozzetto1.length > 0) {
              player.mano.push(...G.pozzetto1);
              player.carteAppenaArrivate = [...G.pozzetto1];
              G.pozzetto1 = [];
              linea.haPresoPozzetto = true;
              player.haPresoPozzetto = true;
            } else if (ePozzetto2 && G.pozzetto2.length > 0) {
              player.mano.push(...G.pozzetto2);
              player.carteAppenaArrivate = [...G.pozzetto2];
              G.pozzetto2 = [];
              linea.haPresoPozzetto = true;
              player.haPresoPozzetto = true;
            }
          }
        },

        // --- Lega carte a una combinazione esistente della propria linea ---
        // combinazioneId: id della combinazione target, carteIds: da legare.
        legaCarta: ({ G, ctx }, combinazioneId: string, carteIds: string[]) => {
          const player = G.giocatori[ctx.currentPlayer];
          if (!player || !player.haPescato) return;

          const linea = lineaDi(G, ctx.currentPlayer);
          if (!linea) return;

          const target = linea.combinazioni.find(c => c.id === combinazioneId);
          if (!target) return;

          const carteSelezionate = carteIds
            .map(id => player.mano.find(c => c.id === id))
            .filter((c): c is Carta => c !== undefined);
          if (carteSelezionate.length === 0) return;

          const esito = puoAttaccareCarte(target, carteSelezionate, G.regoleVariante);
          if (!esito.possibile || !esito.combinazioneAggiornata) return; // non valida

          // Rimuovi le carte dalla mano e sostituisci la combinazione.
          const idsSet = new Set(carteIds);
          player.mano = player.mano.filter(c => !idsSet.has(c.id));
          const idx = linea.combinazioni.findIndex(c => c.id === combinazioneId);
          linea.combinazioni[idx] = esito.combinazioneAggiornata;
          // Aggiorna il flag burraco se e diventato tale.
          if (esito.combinazioneAggiornata.carte.length >= 7) linea.haFattoBurraco = true;
          player.haCalatoQuestoTurno = true;
        },

        // --- Scarta una carta (fine turno) ---
        // Rispetta i vincoli: niente chiusura a 0 carte senza requisiti,
        // niente matta come ultima carta in chiusura.
        scartaCarta: ({ G, ctx, events }, cardId: string) => {
          const player = G.giocatori[ctx.currentPlayer];
          if (!player || !player.haPescato) return;

          const cardIndex = player.mano.findIndex(c => c.id === cardId);
          if (cardIndex === -1) return;

          const cartaScartata = player.mano[cardIndex];
          const rimarrebbero = player.mano.length - 1;
          const linea = lineaDi(G, ctx.currentPlayer);
          const haRequisiti = linea ? lineaHaRequisitiChiusura(linea) : false;

          // Vincolo 1: restare a 0 carte senza requisiti di chiusura -> vietato.
          if (rimarrebbero === 0 && !haRequisiti) return;
          // Vincolo 2: restare a 0 scartando una matta -> vietato sempre.
          if (rimarrebbero === 0 && eMatta(cartaScartata)) return;

          player.mano.splice(cardIndex, 1);
          G.monteScarti.push(cartaScartata);

          // Se dopo lo scarto il giocatore resta a 0 carte e la linea aveva i
          // requisiti, ha chiuso (con scarto).
          if (player.mano.length === 0 && haRequisiti) {
            player.haChiuso = true;
            if (linea) linea.haChiuso = true;
          }

          events.endTurn();
        },

        // --- Inizia la mano successiva (rotazione ruoli + nuovo mazzo) ---
        // Disponibile solo a partita non ancora finita, tra una mano e l'altra.
        nuovaMano: ({ G, ctx }) => {
          if (partitaFinita(G)) return;
          ricostruiscipPerNuovaMano(G, ctx.numPlayers);
          // Resta nella fase 'gioco'; il framework fara ripartire il turno
          // dal prossimo giocatore di mano (rotazione oraria).
        },
      },

      // Fine partita: quando la mano e finita e la partita e finita
      // (secca dopo 1 mano, o soglia raggiunta a punteggio).
      endIf: ({ G, ctx }) => (manoFinita(G) && partitaFinita(G) ? { next: ctx.currentPlayer } : undefined),
    },
  },
};
