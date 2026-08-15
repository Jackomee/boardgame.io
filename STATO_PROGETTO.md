# Burraco Online — Stato del Progetto

Ultimo aggiornamento: 15 agosto 2026

## Architettura generale
- **Backend / logica di gioco**: `boardgame.io` (dipendenza pnpm)
- **Frontend**: React 19 + Vite + TypeScript, package manager `pnpm`
- **Styling**: Foglio di stile unico modulare `src/burraco.css` con token fluidi, responsive design e viewport 100% senza scrollbar
- **Set Carte**: illustrazioni SVG vettoriali in `public/cards/` con convenzione poker standard gestite da `src/carte-svg.ts`
- **Obiettivo finale**: app client-server in rete con tavoli da 4 posti (anche 2 e 3 giocatori), gestione lobby, punteggi e varianti di gioco

---

## Cosa esiste già nel codice

### 1. Logica di Gioco e Fasi (`game.ts`, `shuffle.ts`, `sorteggio.ts`)
✅ **Fase Sorteggio**:
- Mazzo iniziale ordinato mescolato con `shuffleEmpirico()` (riffle pesati) + `tagliaSemplice()`
- Estrazione di 1 carta scoperta per ciascun giocatore
- Determinazione automatica del giocatore di mano con gestione parità (retry)
- Reinserimento casuale delle carte del sorteggio nel mazzo e rimescolamento prima della distribuzione
- Transizione pulita alla fase di gioco normale (`endIf: G.sorteggioCompletato`)

✅ **Fase Gioco & Setup Tavolo**:
- Distribuzione 11 carte per giocatore (2, 3 e 4 giocatori)
- Formazione di due pozzetti (11 carte ciascuno; pozzetto da 18 a 3 giocatori)
- Monte scarti con prima carta scoperta iniziale
- Mosse implementate:
  - `pescaCarta`: pesca 1 carta dal mazzo coperto
  - `raccogliScarti`: raccoglie l'intero monte scarti (in blocco, standard burraco)
  - `prendePozzetto`: prende il pozzetto di competenza della propria linea
  - `calaCombinazione`: valida e cala una nuova combinazione sulla propria linea
  - `legaCarta`: attacca carte a una combinazione esistente della propria linea
  - `scartaCarta`: scarto di una carta con vincoli (niente chiusura a 0 senza requisiti, niente matta come ultima carta) e passaggio del turno (`events.endTurn()`)
  - `nuovaMano`: ricostruisce il mazzo e ruota i ruoli per la mano successiva

✅ **Linee (coppie) e stato di gioco**:
- Composizione automatica delle linee: NS (player 0,2) vs EO (player 1,3) a 4 giocatori; singole a 2; solista+coppia a 3 (`costruisciLinee()`)
- Combinazioni calate raggruppate per linea, mappa giocatore→linea, associazione pozzetto→linea
- Tracciamento requisiti di chiusura per linea: `haPresoPozzetto`, `haFattoBurraco`, `haChiuso`
- `PlayerState.carteAppenaArrivate`: carte pescate/raccolte nel turno corrente (per evidenziazione UI)

✅ **Meccaniche avanzate**:
- **Chiusura al volo**: esaurendo le carte calando con i requisiti di linea, presa automatica del pozzetto e turno che continua fino allo scarto finale
- **Esaurimento mazzo**: riciclo pozzetto superiore poi inferiore (FLUSSO_GIOCO.md sezione 7.1/7.2)
- **Stallo vero**: condizione 1 mazzo + 1 scarti → fine mano senza bonus chiusura (7.3)
- **Conteggio fine mano**: `calcolaRisultatoMano()` + penalità pozzetto non preso (−100) per linea, chiamato in `onEnd` del turno
- **Fine partita**: `partitaFinita()` (secca dopo 1 mano / soglia a punteggio 505/1005/1505/2005) con `endIf` della fase gioco

### 2. UI e Tavolo di Gioco Reattivo (`App.tsx`, `burraco.css`)
✅ **Adattamento Viewport 100% (Zero barre di scorrimento)**:
- Layout a croce (Alto, Basso, Sinistra, Destra e Centro) che scala fluidamente su qualsiasi risoluzione schermo (desktop, laptop, tablet, 4K).
- Barra superiore HUD compatta con indicatore pulsante del turno attivo e istruzioni.

✅ **Mani dei Giocatori & Carte**:
- Dimensioni standard uniformi (`--card-w`, `--card-h`) per tutti i giocatori (N, S, E, O) e per i pozzetti.
- **Est ed Ovest (Sinistra e Destra)**: carte visualizzate ruotate di 90° con container dedicato (`.burraco-card-rotated-wrapper`) che preserva l'esatta impronta nel layout.
- **Sovrapposizione dinamica (Fanning)**: le carte in mano si sovrappongono a ventaglio in modo fluido (orizzontale o verticale), permettendo di gestire anche 20+ carte senza mandare a capo il layout.
- **Pulsanti di ordinamento (Valore / Seme con toggle ↑/↓)** posizionati strategicamente per ciascun giocatore:
  - Giocatore in Alto: **a sinistra**
  - Giocatore in Basso: **a destra**
  - Giocatore a Sinistra: **in basso**
  - Giocatore a Destra: **in alto**

✅ **Area Centrale**:
- Due ampie zone per le combinazioni calate di linea (*La tua linea* e *Linea avversaria*) con scroll interno indipendente.
- **Mazzo**: carta coperta con contatore numerico (`G.mazzo.length`) posizionato in basso a destra sopra la prima carta visibile, con badge animato `PESCA` al turno del giocatore.
- **Monte Scarti**: accumulo a ventaglio orizzontale privo di etichette superflue, con alloggiamento sagomato quando vuoto.
- **Pozzetti**: identica dimensione standard, parzialmente sovrapposti (P1 sotto dritto, P2 sopra ruotato 90°) con ombreggiature profonde realistiche e badge `pozzetto raccolto da: [N/S o E/O]` che indica la coppia che lo ha prelevato.

✅ **Schermata di Sorteggio**:
- Specchietto delle 4 carte estratte **sempre visibile e mai coperto da popup**.
- Banner di proclamazione vincitore e pulsante di avvio partita integrati direttamente sotto le carte.

⚠️ **Collegamento UI mosse (in corso)**:
- Le mosse di gioco (`calaCombinazione`, `legaCarta`, `prendePozzetto`, ecc.) sono implementate nel game state ma non ancora collegate ai controlli click in `App.tsx`. L'adattamento della UI per il modello di interazione click (carte appena arrivate evidenziate, selezione multipla, click su zona scarti/linea) è il prossimo passo.

### 3. Punteggi e Calcoli (`punteggi.ts`, `giocatore.ts`)
✅ **Regolamento Federale implementato**:
- `valoreCarta()`: Jolly 30, Pinella (2) 20, Asso 15, Figure/10/9/8 = 10, 7..3 = 5
- `eBurraco()`, `eBurracoPulito()` (200 pt), `eBurracoSporco()` (100 pt)
- `calcolaPunteggioCombinazione()`, `calcolaControvalore()` (carte in mano da detrarre)
- `calcolaRisultatoMano()`: totale combinazioni + chiusura (100 pt) − controvalore carte residue
- `giocatore.ts`: tabella Victory Points federale, `calcolaScambioPunti()`, `calcolaScambioPunti3Giocatori()`, `dividiPuntiCoppia()`, `applicaEsitoPartita()`

### 4. Varianti di Gioco (`regole-varianti.ts`)
✅ 6 varianti reali come dati serializzabili (fonte unica di verità per `RegoleVariante`):
- `REGOLE_BURRACO_ITALIANO`, `REGOLE_BURRACO_CLASSICO`, `REGOLE_BURRACO_STBL`, `REGOLE_BURRACO_BLOCCATO`, `REGOLE_BURRACO_REALE`, `REGOLE_TRANCA`
- Ogni variante definisce: mazzo (jolly sì/no), combinazioni ammesse, valori esclusi/ristretti, livelli di scala ammessi, regole di chiusura, blocco scarti, regole del 3 (Tranca)
- `punteggi.ts` reimporta `RegoleVariante` e `REGOLE_STANDARD` da qui (unificazione completata).

### 5. Motore Combinazioni (`combinazioni.ts`, `riconoscimento-combinazioni.ts`)
✅ Validazione e gestione combinazioni:
- `validaCombinazione()`, `creaCombinazione()`, `puoAttaccareCarte()`
- Scale (sequenze stesso seme), tris/gruppi (stesso valore, semi diversi, max 1 matta)
- Riconoscimento Burraco (≥7 carte), pulito vs sporco, posizionamento matte

### 6. Bot e Strategia (`bot.ts`, `Strategia_Bot.md`)
✅ Documentazione strategica dettagliata ed euristica bot predisposta per le decisioni di gioco (12 valutatori, integrazione MCTSBot).

---

## Cosa NON esiste ancora (prossimi passi)

1. **Collegamento UI ↔ mosse di gioco** in `App.tsx`: zone cliccabili (mazzo, scarti, propria linea), evidenziazione carte appena arrivate (15% più scure), selezione multipla con carta alzata+illuminata, validazione al click sulla zona di destinazione.
2. **Scambio Victory Points a fine partita** in `game.ts`: integrazione di `calcolaScambioPunti()` / `calcolaScambioPunti3Giocatori()` e `applicaEsitoPartita()` (la logica è in `giocatore.ts`, va chiamata a fine partita).
3. **Timeout di connessione** (150 secondi) — comportamento alla mano/partita in corso se un giocatore va in timeout.
4. **Gestione abbandono volontario** a partita in corso (chi subentra? bot? la partita si annulla?).
5. **Lobby & Matchmaking multigiocatore** (client-server reale, server boardgame.io).

---

## Comandi di sviluppo
- **Avvio ambiente di sviluppo**: `pnpm run dev`
- **Build / validazione tipi**: `pnpm run build`
- **Linter**: `pnpm run lint`
