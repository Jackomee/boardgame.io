# UI — Burraco Online

Ultimo aggiornamento: 14 agosto 2026

Specifica delle schermate e delle interazioni lato client. Da consultare insieme a `FLUSSO_GIOCO.md` per la logica di gioco sottostante e a `STATO_PROGETTO.md`.

---

## 1. Architettura Styling & Responsive Viewport

- **Foglio di stile unico**: tutti gli stili del gioco sono riuniti in [`src/burraco.css`](file:///Users/giacomorustioni/burraco-agent/burraco-game/src/burraco.css).
- **100% Viewport Coverage**: l'applicazione occupa esattamente `100dvh` / `100vh` e `100vw` con `overflow: hidden` globale, eliminando qualsiasi barra di scorrimento della finestra del browser.
- **Token CSS fluidi (`clamp`)**:
  - Carte standard e ruotate: `--card-w: clamp(44px, 4.3vw, 68px)`, `--card-h: calc(var(--card-w) * 1.4)`.
  - Rapporto d'aspetto proporzionato al set SVG poker vettoriale (240 × 336 px).

---

## 2. Fase di Sorteggio (Iniziale)

- **Specchietto 4 carte estratte sempre visibile**: non viene coperto da alcun popup a tutto schermo.
- **Griglia a 4 colonne** per le carte estratte da Nord, Est, Sud, Ovest con evidenziazione dorata (`.sorteggio-slot-winner`) e corona 👑 per il vincitore.
- **Risoluzione parità**: messaggio di allerta con pulsante per ripetere immediatamente il sorteggio (le carte vengono reinserite e rimescolate).
- **Conferma vincitore**: banner posizionato *sotto* le carte estratte con pulsante per procedere alla distribuzione delle 11 carte e all'apertura del tavolo.

---

## 3. Board di Gioco — Layout a Croce

La board adotta una griglia a croce con visuale soggettiva: **il giocatore-client è sempre in basso (Sud)**, mentre gli altri tre giocatori ruotano in senso orario (Sinistra = Est, Alto = Nord, Destra = Ovest).

```
+-------------------------------------------------------------+
|                        HUD SUPERIORE                        |
+-------------------+---------------------+-------------------+
|                   |     GIOCATORE       |                   |
|                   |       ALTO          |                   |
|                   | (Tasti a Sinistra)  |                   |
+-------------------+---------------------+-------------------+
|     GIOCATORE     |   COMBINAZIONI      |     GIOCATORE     |
|     SINISTRA      |   CALATE LINEE      |      DESTRA       |
| (Carte ruotate    |  (Tua Linea vs      | (Carte ruotate    |
|   di 90°,         |  Linea Avversaria)  |   di 90°,         |
|  Tasti in Basso)  +---------------------+   Tasti in Alto)  |
|                   |  MAZZO | SCARTI | P |                   |
+-------------------+---------------------+-------------------+
|                   |     GIOCATORE       |                   |
|                   |       BASSO         |                   |
|                   |  (Tasti a Destra)   |                   |
+-------------------+---------------------+-------------------+
```

### 3.1 Mani dei Giocatori
- **Nord e Sud (Orizzontali)**: carte affiancate con sovrapposizione orizzontale a ventaglio (`overlapH`), calcolata dinamicamente per gestire da 2 a oltre 25 carte senza rompere il layout.
- **Est ed Ovest (Verticali)**: carte visualizzate **ruotate di 90°** con wrapper dedicato (`.burraco-card-rotated-wrapper`) che riserva nel flusso l'esatta impronta (`larghezza = altezza carta` e `altezza = larghezza carta`), e sovrapposizione verticale dinamica (`overlapV`).
- **Dimensione identica**: tutte le carte di tutti i giocatori hanno la medesima scala.

### 3.2 Posizione dei Pulsanti di Ordinamento (Valore / Seme)
- **Giocatore in Alto**: posizionati **a sinistra** (`a sinistra`).
- **Giocatore in Basso (Client)**: posizionati **a destra** (`a destra`).
- **Giocatore a Sinistra**: posizionati **in basso** (`in basso`).
- **Giocatore a Destra**: posizionati **in alto** (`in alto`).
- I pulsanti offrono toggle rapido per ordinamento discendente (↓) o ascendente (↑).

---

## 4. Centro Tavolo

### 4.1 Riquadri Combinazioni Calate (Fascia Superiore)
- **Sinistra**: *🛡️ La tua linea (Basso + Alto)*
- **Destra**: *⚔️ Linea avversaria (Sinistra + Destra)*
- Riquadri in vetro scuro semitrasparente con bordo dorato (`var(--gold-border)`) e scorrimento verticale indipendente.

### 4.2 Mazzo, Scarti e Pozzetti (Fascia Inferiore)
- **Mazzo**:
  - Carta coperta con effetto rilievo e ombra.
  - **Contatore numerico residuo**: posizionato nell'angolo **in basso a destra, direttamente sovrapposto alla prima carta visibile** del mazzo (`.deck-counter-corner`).
  - Badge pulsante `PESCA` quando è il turno del giocatore attivo.
- **Monte Scarti**:
  - Carte scartate visibili a ventaglio orizzontale.
  - Nessuna etichetta testuale superflua ("Mazzo", "Scarti").
  - Quando vuoto, mostra un alloggiamento sagomato tratteggiato.
  - Click ovunque per raccogliere l'intero monte quando consentito.
- **Pozzetti (P1 e P2)**:
  - Stessa dimensione standard delle altre carte.
  - **Sovrapposizione parziale**: Pozzetto 1 (inferiore, dritto) e Pozzetto 2 (superiore, ruotato di 90°) sovrapposti parzialmente con ombreggiature profonde realistiche (`.pozzetto-card-shadow`).
  - **Tracciamento presa**: quando un pozzetto viene prelevato, l'area mostra il badge informativo:
    `pozzetto raccolto da: [N/S o E/O]` riferito alla prima linea che lo ha raccolto.

---

## 5. Interazioni del Turno

1. **Selezione Carta**:
   - Click su una carta nella mano → si alza (`translateY(-14px)`), riceve bordo dorato e bagliore (`z-index` in primo piano).
   - Secondo click su carta già selezionata (con pesca avvenuta) → esegue lo scarto e conclude il turno.
2. **Pesca dal Mazzo**:
   - Click sul mazzo coperto quando il turno è attivo e non si è ancora pescato.
3. **Raccolta Scarti**:
   - Click sul monte scarti per raccogliere tutte le carte.

---

## 6. Prossime Integrazioni UI

- **Calata Combinazioni**: selezione multipla carte (≥3) e click sulla zona di calata della propria linea.
- **Legatura Carte**: selezione di una o più carte e click sulla combinazione esistente di destinazione.
- **Finestra di Riepilogo Fine Mano / Fine Partita**: splash con conteggio punti carte, bonus burraco (100/200), bonus chiusura (100) e penalità pozzetto (−100).
- **Lobby e Creazione Tavoli**: interfaccia con filtri per numero giocatori (2, 3, 4), punteggio e varianti.
