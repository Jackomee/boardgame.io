# Burraco Online — Web App (React + TypeScript + boardgame.io)

Applicazione web moderna per il gioco del **Burraco**, costruita con **React 19**, **Vite**, **TypeScript** e il motore di gioco **boardgame.io**.

---

## 🃏 Caratteristiche Principali

- **Piano di gioco fluido & 100% Responsive**:
  - Si adatta a qualsiasi risoluzione dello schermo (`100dvh` / `100vw`) senza barre di scorrimento della finestra.
  - Layout a croce per 4 giocatori (Alto, Basso, Sinistra, Destra) con visuale centrata sul client.
  - Carte dei giocatori Est ed Ovest visualizzate ruotate di 90° con dimensioni identiche e sovrapposizione dinamica (fanning).
  - Pozzetti sovrapposti con ombreggiatura realistica e tracciamento della raccolta.
  - Contatore numerico delle carte del mazzo sovrapposto nell'angolo in basso a destra della carta coperta.
- **Fase di Sorteggio Iniziale**:
  - Determinazione del giocatore di mano con mazzo mescolato (`shuffleEmpirico`) e taglio semplice.
  - Specchietto a 4 carte sempre visibile e mai coperto da popup bloccanti.
  - Reinserimento casuale delle carte del sorteggio e distribuzione automatica.
- **Set Grafico Vettoriale**:
  - Illustrazioni SVG complete in `public/cards/` con convenzione standard poker (2-9, TD, A, J, Q, K, Jolly, dorsi).
- **Architettura Stili Unificata**:
  - Unico file CSS modulare in `src/burraco.css` con token fluidi e classi semantiche.
- **Regole & Calcolo Punteggi**:
  - Moduli certificati per il calcolo dei punteggi di mano, burrachi puliti/sporchi, penalità e Victory Points federali (`punteggi.ts`, `giocatore.ts`).

---

## 🚀 Avvio del Progetto

Il progetto utilizza **pnpm** come package manager predefinito.

```bash
# Installazione dipendenze
pnpm install

# Avvio del server di sviluppo locale
pnpm run dev

# Build di produzione e verifica tipi TypeScript
pnpm run build

# Linting del codice
pnpm run lint
```

---

## 📁 Struttura del Progetto

```
burraco-game/
├── public/cards/                  # Asset SVG vettoriali delle carte e dei dorsi
├── src/
│   ├── App.tsx                    # Componenti React del tavolo di gioco e del sorteggio
│   ├── burraco.css                # Foglio di stile unico del gioco (layout, feltro, carte)
│   ├── game.ts                    # Game state, fasi (sorteggio, gioco) e mosse boardgame.io
│   ├── carte-svg.ts               # Mapping logico tra Carta e nome file SVG
│   ├── shuffle.ts                 # Algoritmo di mescolamento empirico (riffle pesati) + tipi Carta/Seme/Valore
│   ├── sorteggio.ts                # Logica di comparazione per determinazione giocatore di mano
│   ├── punteggi.ts                 # Calcolo punteggi combinazioni, burraco e smazzata
│   ├── giocatore.ts                # Modello giocatore, statistiche e scambio Victory Points
│   ├── regole-varianti.ts          # Fonte unica RegoleVariante + 6 varianti reali (Italiano, Classico, STBL, Bloccato, Reale, Tranca)
│   ├── combinazioni.ts             # Motore validazione/gestione combinazioni (scale, tris, burraco)
│   ├── riconoscimento-combinazioni.ts # Riconoscimento combinazioni pari-valore per variante
│   ├── elabora-dati.ts              # Ricostruzione dati empirici shuffle
│   ├── ordinamento.ts              # Algoritmi di ordinamento mano (per valore / seme)
│   ├── bot.ts                      # Euristica e intelligenza artificiale per bot (MCTS)
│   └── main.tsx                    # Entry point React
├── FLUSSO_GIOCO.md                 # Specifiche complete sul ciclo di vita della partita
├── UI.md                           # Specifiche di interfaccia grafica e interazioni
├── STATO_PROGETTO.md               # Stato di avanzamento e roadmap delle funzionalità
├── SHUFFLE.md                      # Dettagli matematici e pesi dello shuffle empirico
├── VARIANTI_DI_GIOCO.md            # Specifiche delle varianti supportate
├── Strategia_Bot.md                # Documentazione strategia del bot
└── SETUP_DEV.md                    # Setup ambiente di sviluppo locale
```
