# Burraco Online — Stato del Progetto

Ultimo aggiornamento: 14 agosto 2026

## Architettura generale
- **Backend / logica di gioco**: `boardgame.io` (dipendenza pnpm)
- **Frontend**: React 19 + Vite + TypeScript, package manager `pnpm`
- **Styling**: Foglio di stile unico modulare [`src/burraco.css`](file:///Users/giacomorustioni/burraco-agent/burraco-game/src/burraco.css) con token fluidi, responsive design e viewport 100% senza scrollbar
- **Set Carte**: illustrazioni SVG vettoriali in `public/cards/` con convenzione poker standard gestite da [`src/carte-svg.ts`](file:///Users/giacomorustioni/burraco-agent/burraco-game/src/carte-svg.ts)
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
- Distribuzione 11 carte per giocatore (4 giocatori)
- Formazione di due pozzetti (11 carte ciascuno; predisposizione per pozzetto da 18 a 3 giocatori)
- Monte scarti con prima carta scoperta iniziale
- Mosse implementate:
  - `pescaCarta`: pesca dal mazzo coperto
  - `raccogliScarti`: raccoglie l'intero monte scarti
  - `scartaCarta`: scarto di una carta dalla mano e passaggio del turno (`events.endTurn()`)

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

### 3. Punteggi e Calcoli (`punteggi.ts`)
✅ **Regolamento Federale implementato**:
- `valoreCarta()`: Jolly 30, Pinella (2) 20, Asso 15, Figure/10/9/8 = 10, 7..3 = 5
- `eBurraco()`, `eBurracoPulito()` (200 pt), `eBurracoSporco()` (100 pt)
- `calcolaPunteggioCombinazione()`, `calcolaControvalore()` (carte in mano da detrarre)
- `calcolaRisultatoMano()`: totale combinazioni + chiusura (100 pt) − penalità pozzetto (−100 pt) − carte residue

### 4. Varianti di Gioco (`varianti.ts`)
✅ `VARIANTE_BURRACO_ITALIANO` (standard) e scheletro estensibile per varianti future (`VARIANTE_TECLA`, ecc.).

### 5. Bot e Strategia (`bot.ts`, `Strategia_Bot.md`)
✅ Documentazione strategica dettagliata ed euristica bot predisposta per le decisioni di gioco.

---

## Cosa NON esiste ancora (prossimi passi)

1. **Logica di calata e legatura combinazioni (Melds)**:
   - Validazione delle scale (sequenze dello stesso seme) e combinazioni (tris/quartine).
   - Regole di posizionamento delle matte (jolly e pinelle) e vincoli di sostituzione pinella/jolly.
   - Mossa `calaCombinazione` e `legaCarta` nel game state di `game.ts`.
2. **Integrazione completa punteggi e fine mano in `game.ts`**:
   - Chiusura della mano (al volo vs con scarto), verifica dei requisiti di linea (burraco realizzato + pozzetto preso).
   - Chiamata a `calcolaRisultatoMano()` e aggiornamento del punteggio partita cumulativo.
3. **Ricostruzione del mazzo e rotazione ruoli per le mani successive** (modalità a punteggio).
4. **Lobby & Matchmaking multigiocatore** (client-server).

---

## Comandi di sviluppo
- **Avvio ambiente di sviluppo**: `pnpm run dev`
- **Build / validazione tipi**: `pnpm run build`
- **Linter**: `pnpm run lint`
