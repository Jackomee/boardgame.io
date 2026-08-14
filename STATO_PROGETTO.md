# Burraco Online — Stato del Progetto

Ultimo aggiornamento: sessione del 9 agosto 2026

## Architettura generale
- **Backend/logica di gioco**: `boardgame.io` (fork installato via pnpm come
  dipendenza normale, non un fork GitHub separato al momento — vedi nota sotto)
- **Frontend**: React + Vite + TypeScript, package manager pnpm
- **Obiettivo finale**: app client-server in rete. I giocatori si registrano,
  vedono i tavoli disponibili (4 posti ciascuno), si siedono in un posto
  libero, e quando il tavolo è completo (4/4) la partita inizia
  automaticamente. Non c'è scelta di mazzo/livello: solo scelta del tavolo.

## Regole di gioco
- Burraco con 108 carte: due mazzi da 54 (13×4 semi + 2 jolly ciascuno)
- Variante specifica (italiano vs reale, ecc.) da definire con precisione più
  avanti — la struttura di base (108 carte, mani, pozzetti, melds, punteggi)
  resta comune a tutte le varianti

## Cosa esiste già nel codice (`game.ts` + `App.tsx`)
✅ Setup base funzionante:
- Creazione mazzo 108 carte (attualmente con Fisher-Yates semplice — **da
  sostituire** con lo shuffle empirico, vedi `SHUFFLE.md`)
- Distribuzione mani da 11 carte per giocatore
- Due pozzetti (gestione speciale per 3 giocatori già presente ma non
  finalizzata)
- Monte scarti con prima carta iniziale

✅ Mosse implementate:
- `pescaCarta` — pesca dal mazzo
- `raccogliScarti` — raccoglie tutto il monte scarti
- `scartaCarta` — scarta una carta e chiude il turno

✅ UI React minimale funzionante:
- Componente carta visivo con simboli/colori
- Board con mazzo, monte scarti, mano del giocatore
- Client boardgame.io forzato su playerID "0" per test locale

## Cosa esiste già — punteggi (`punteggi.ts`)
✅ Implementato e testato (9 agosto 2026):
- `valoreCarta()` — valore singola carta: Jolly 30, Asso 15, pinella (2) 20,
  K-Q-J-10-9-8 = 10, 7-6-5-4-3 = 5
- `eBurraco()` / `eBurracoPulito()` / `eBurracoSporco()` — riconoscimento
  automatico bonus burraco (7+ carte, pulito = no jolly, sporco = con jolly)
- `calcolaPunteggioCombinazione()` — punti carte + bonus burraco (sporco 100,
  pulito 200)
- `calcolaControvalore()` — valore carte rimaste in mano (da sottrarre)
- `calcolaRisultatoMano()` — calcolo completo: combinazioni + bonus chiusura
  (100 punti a chi chiude) − controvalore mano
- `RegoleVariante` — struttura estensibile per bonus futuri (scala reale,
  burraco di jolly puro, ecc.) legati a varianti diverse dallo standard, senza
  dover riscrivere le funzioni di calcolo

## Cosa esiste già — varianti di gioco (`varianti.ts`)
✅ Scheletro architetturale predisposto (10 agosto 2026), regole specifiche
ancora da completare:
- `VarianteGioco` — unifica configurazione mazzo (`includiJolly`), regole di
  punteggio (`RegoleVariante`, con slot per bonus futuri come burraco da
  500/1000 punti), e regole di validazione mosse (tipi di combinazione
  ammessi, blocco raccolta scarti)
- `VARIANTE_BURRACO_ITALIANO` — completa, è la variante standard già
  implementata
- `VARIANTE_TECLA` — **segnaposto**, struttura pronta ma regole reali non
  ancora definite (mazzo senza jolly da confermare, bonus punteggio da
  definire, combinazioni ammesse da chiarire — niente tris, solo scale +
  combinazione speciale di assi, blocco raccolta scarti da specificare)
- `costruisciMazzoOrdinato()` in `shuffle.ts` ora accetta un parametro
  opzionale `includiJolly` (default `true`, retrocompatibile)
- La selezione della variante andrà esposta come opzione in lobby, accanto
  a numero giocatori e punteggio partita (vedi `UI.md`)

## Cosa NON esiste ancora (da fare, in ordine di priorità plausibile)
1. **Shuffle empirico pesato** — codice pronto in `shuffle.ts`, manca solo
   l'integrazione in `game.ts` e i dati reali (vedi `SHUFFLE.md`)
2. **Integrazione punteggi in `game.ts`** — `punteggi.ts` è pronto e testato
   ma non ancora collegato al game state di boardgame.io
3. **Taglio del mazzo da parte dell'utente** (dopo lo shuffle, prima della
   distribuzione) — da verificare se boardgame.io offre qualcosa di simile o
   va costruito come mossa custom
4. **Logica delle combinazioni (melds)** — validazione di scale, tris, ecc.,
   la mossa per calare combinazioni a terra (i punteggi sono già pronti in
   `punteggi.ts`, manca la validazione delle combinazioni valide e la mossa)
5. **Fine mano e ricostruzione del mazzo per la mano successiva** — stack
   specifico descritto in `SHUFFLE.md` (mazzo+scarti, poi mani giocatori, poi
   combinazioni a terra impilate per giocatore)
6. **Gestione tavoli multipli** — attualmente `numPlayers: 2` fisso nel
   Client; il sistema "tavoli da 4 posti, si siede chi vuole, parte quando
   pieno" richiede una revisione della gestione delle sessioni/matchmaking di
   boardgame.io (lobby server), non ancora affrontata
7. **Autenticazione/registrazione giocatori** — non iniziata
8. **Deploy client-server reale** — non iniziato (per ora tutto locale)

## Note tecniche
- Editor: VS Code + Continue.dev + Ollama (vedi `SETUP_DEV.md` per il setup
  completo dell'ambiente AI-assisted)
- Repository: fork personale su GitHub della struttura board-game.io (Giacomo
  menzionava anche un progetto "VTUB board games .io" — nome vero del
  framework probabilmente `boardgame.io`, da verificare se si tratta di un
  fork specifico o della libreria standard via npm/pnpm)

## Prossimo passo concreto quando si riprende
Integrare `shuffleEmpirico()` da `shuffle.ts` dentro il `setup()` di
`game.ts`, sostituendo il Fisher-Yates attuale, e allineare l'interfaccia
`Carta` di `game.ts` con i nuovi campi `dorso` e `colore` introdotti in
`shuffle.ts`.
