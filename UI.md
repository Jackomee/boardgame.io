# UI — Burraco Online

Sessione di specifica: 9 agosto 2026

Specifica delle schermate e interazioni lato client. Da leggere insieme a
`FLUSSO_GIOCO.md` per la logica di gioco sottostante.

---

## 1. Splash screen
Logo, versione dell'app, check aggiornamenti.

---

## 2. Lobby (elenco stanze)
- **Sinistra**: elenco delle stanze/tavoli disponibili
- **Destra**: passando sopra una stanza (hover), mostra l'elenco dei player
  loggati che hanno scelto quella stanza

---

## 3. Dentro una stanza — elenco tavoli
- Elenco tavoli, **filtrabile** per:
  - Numero partecipanti: 2, 3, 4
  - Punteggio partita: secca, 501, 1001, 1501, 2001
  - **Variante di gioco**: elenco a nome (es. "Burraco Italiano", "Tecla",
    ecc. — vedi `varianti.ts` per il registro completo; oggi solo "Burraco
    Italiano" ha regole complete, le altre sono segnaposto in sviluppo)
- Ogni tavolo mostra i **punti cardinali** (N, E, S, O) assegnati ai posti
- Il giocatore può sedersi in un posto libero
- Un giocatore può **sempre creare un nuovo tavolo**, specificando numero
  giocatori, punteggio partita, e variante di gioco

---

## 4. Al tavolo, prima dell'inizio partita
- Ogni giocatore seduto dà il proprio **OK** per iniziare
- **Timer con barra del tempo** visibile
- **Tavolo pieno (4/4) + timeout scaduto**: non è più possibile lasciare il
  tavolo senza abbandonare ufficialmente; la partita parte comunque con i
  giocatori presenti
- **Tavolo non pieno + timeout scaduto**: il timer si **resetta**, si
  continua ad aspettare **indefinitamente** (nessun limite massimo, il
  tavolo non si dissolve mai automaticamente)
- **Click su un giocatore seduto** → mostra le sue **statistiche** (per
  decidere se conviene giocare con lui)
- **Click sulla propria posizione** → si lascia il tavolo
- **Colorazione nickname per preferenze** (visibile SOLO a chi ha espresso
  la preferenza, non agli altri):
  - Preferenza negativa → **grassetto rosso**
  - Nessuna preferenza → nero normale
  - Preferenza positiva → **grassetto verde**

---

## 5. Board di gioco — layout generale

### Posizionamento giocatori
- 4 giocatori ai lati dello schermo, secondo i punti cardinali assegnati dal
  tavolo
- **Il giocatore-client è sempre mostrato in basso** — la board "ruota"
  visivamente in base a chi sta guardando, mantenendo però i punti cardinali
  reali assegnati al tavolo
- Ogni giocatore mostra sempre: **avatar, nickname, livello, punto
  cardinale** (non solo in debug — resta visibile anche nella versione
  finale)

### Mano del giocatore-client
- Carte visibili in basso
- Due pulsanti a destra per l'ordinamento: per valore / per seme (toggle
  discendente/ascendente, vedi `FLUSSO_GIOCO.md` sezione 3)

### Centro tavolo — 3 fasce (4 giocatori)
1. **Fascia superiore**: due riquadri —
   - Sinistra: combinazioni calate dalla propria linea
   - Destra: combinazioni calate dalla linea avversaria
2. **Fascia centrale**: mazzo a sinistra (con contatore carte rimaste sopra)
   + monte scarti accanto (si accumula visivamente)
3. **Pozzetti a destra**:
   - Inferiore: dritto
   - Superiore: ruotato 90°, con ombreggiatura
   - Quando un pozzetto viene preso (svuotato dalla posizione), lo spazio
     vuoto mostra la scritta **"pozzetto preso da..."** con l'indicazione
     della coppia (es. N/S o E/O)

### Centro tavolo — caso 3 giocatori (dinamico)
- **Finché non si determina chi gioca da solo**: 3 zone separate nella
  fascia superiore, una per giocatore
- **Determinazione del solista**: avviene automaticamente quando un
  giocatore esaurisce le carte per primo e prende il **pozzetto da 18**
  (evento di gioco, non scelta esplicita)
- **Dopo la determinazione**: le zone diventano 2 — una per il solista, una
  che raggruppa le combinazioni della coppia (i due rimanenti)
- **Prima della determinazione**: nessun giocatore può legare carte alle
  combinazioni degli altri (non è ancora chiaro chi sarà compagno di chi)

---

## 6. Interazioni durante il turno

### Selezione carte
- Click su una o più carte nella mano → si alzano leggermente e si
  illuminano (stato "selezionata")
- **Per scartare**: seleziona 1 carta
- **Per calare**: seleziona almeno 3 carte

### Pescare / Raccogliere
- **Click sul mazzo** → pesca 1 carta
- **Click ovunque sul monte scarti** → raccoglie tutto il monte
- Le carte pescate/raccolte arrivano in mano **scurite** e **non ordinate**
  (si inseriscono senza rispettare l'ordinamento corrente); il giocatore deve
  premere di nuovo i pulsanti di ordinamento se vuole riordinare

### Calare una nuova combinazione
- Seleziona ≥3 carte dalla mano
- **Click nella propria zona di calata** (a centro tavolo) → crea una nuova
  combinazione
- Il giocatore può creare una nuova combinazione anche se le carte
  potrebbero tecnicamente attaccarsi a una combinazione esistente — è una
  scelta libera, non forzata
- Una routine di validazione controlla la legalità della combinazione
  **prima** di confermarla e rimuovere le carte dalla mano
- **Nessun undo**: l'azione è definitiva, click = azione finale, senza
  popup di conferma intermedio

### Legare carte a una combinazione esistente
- Seleziona la/le carta/e dalla mano
- **Click sulla combinazione di destinazione** (propria o del compagno,
  quando consentito) → le carte si aggiungono lì
- Stessa validazione, stessa assenza di undo/conferma

### Scartare
- Con 1 carta selezionata: **click su una zona di scarto dedicata** → la
  carta va ad accumularsi nel monte scarti a centro tavolo

---

## 7. Mockup visivo di riferimento
Un primo mockup HTML statico del tavolo di gioco (feltro verde, bordo in
legno, retro carte bordeaux con cornice dorata) è stato realizzato il 9
agosto 2026 — vedi `tavolo-mockup.html`. Da usare come riferimento visivo
quando si costruiranno i componenti React reali (palette colori, texture,
disposizione delle zone). Non è un componente funzionante, solo statico.

---

## 8. Finestre di riepilogo e informazione

### 8.1 Fine mano (splash riassuntivo)
Mostrato al termine di ogni mano (non della partita, se si gioca a punteggio
e si continua):
- Avatar + nickname dei giocatori, raggruppati **a coppie** (linea A da una
  parte, linea B dall'altra)
- Punteggio della mano per ciascuna linea

### 8.2 Fine partita
Stessa struttura visiva della fine mano, con dati aggiuntivi:
- Avatar + nickname a coppie (come sopra)
- **Assegnazione della vittoria** (quale linea/giocatore ha vinto)
- **Punteggio-livello assegnato** a ciascun giocatore (l'esito di
  `calcolaScambioPunti()` — vedi `FLUSSO_GIOCO.md` sezione 9.2)
- **Rapporto punteggi** (la differenza di Match Points che ha determinato la
  fascia Victory Points)

**Nota implementativa**: fine mano e fine partita possono condividere lo
stesso componente UI, cambiando solo il set di dati passato (in fine mano
manca vittoria/punteggio-livello/rapporto, che compaiono solo a fine
partita).

### 8.3 Finestra info giocatore
Cliccando sull'**icona di un giocatore, da qualsiasi punto dell'app** (non
solo al tavolo), si apre una finestra con tutte le sue statistiche (livello,
punteggio, vittorie/sconfitte, affidabilità, ecc. — vedi `Giocatore` in
`giocatore.ts`).

### 8.4 Finestra modifica dati utente
Permette di modificare i propri dati (nickname, email, avatar — vedi
`Giocatore` in `giocatore.ts`).

---

## 9. Layout tavolo — partita a 2 giocatori
Con soli 2 giocatori, il tavolo occupa **solo le posizioni Nord e Sud**. Le
posizioni Est e Ovest esistono visivamente (lo spazio nel layout resta) ma
restano **vuote di informazioni** — nessun giocatore, nessun avatar/dato
mostrato lì.

---

## 10. Monetizzazione — banner pubblicitari (idea, da approfondire)
Strategia di lancio: app gratuita, monetizzata con banner pubblicitari e
successivamente tornei (eventualmente a pagamento — verificare con un
consulente legale la normativa italiana ADM se si prevede un montepremi in
denaro reale, prima di procedere in quella direzione).

**Posizionamento banner sul tavolo di gioco**: i riquadri delle zone di
calata (sezione 5, "fascia superiore") sono vuoti a inizio mano, prima che
qualcuno cali la prima combinazione. In questa finestra di tempo morto, lo
spazio del riquadro può mostrare uno spot pubblicitario, che lascia
automaticamente il posto alla zona di calata reale non appena la prima
combinazione viene calata da quella linea.
- **Rotazione degli spot**: a tempo (ogni N secondi) durante l'attesa, oppure
  fissa per l'intera mano — da decidere in base al modello di vendita degli
  spazi pubblicitari (quanti inserzionisti, formato di vendita) quando si
  affronterà seriamente il tema del business model. Non ancora deciso.
- Banner probabilmente presenti anche in lobby e nelle schermate di fine
  mano/fine partita (schermate di "stacco" dal tavolo, meno invasive lì).

## 12. Effetti sonori (da fornire da Giacomo)
Solo effetti puntuali, niente musica di fondo continua. Requisiti file:
formato .mp3 o .ogg, durata sotto 2s per azioni base / 3-4s per eventi
speciali, volume normalizzato tra i file, nomi descrittivi.

Elenco suoni da mappare (Giacomo fornirà i file, poi si integrano nel
codice):
- **Azioni base**: pesca dal mazzo, raccogli scarti, click/selezione carta,
  scarta carta
- **Calate**: cala combinazione, lega carta a combinazione esistente
- **Eventi speciali**: burraco sporco, burraco pulito, chiusura mano,
  penalità pozzetto non preso, taglio del mazzo, shuffle/rimescolamento
- **Fine partita**: vittoria, sconfitta

## 13. Aspetti ancora da specificare (prossime sessioni)
- **Set SVG carte custom**: Giacomo ha un set di illustrazioni SVG proprie
  (non lo standard francese) per le carte, inclusi jolly e due dorsi
  (rosso/blu, coerenti con `dorso` in `shuffle.ts`). Da integrare nel mockup
  e nei componenti React al posto delle carte disegnate via CSS. Decidere se
  tenerle come SVG (preferibile per nitidezza a ogni dimensione) o convertirle
  in PNG, in base a come sono fatte (effetti/texture complesse potrebbero
  rendere meglio come raster)
- Stile visivo generale (colori, font, tema grafico complessivo)
- Animazioni e transizioni (pesca, calata, scarto, cambio turno)
- Feedback visivo per "è il turno di un altro giocatore" (chi è attivo ora)
- Comportamento responsive (mobile vs desktop) — il progetto usa React/Vite,
  da capire se il target è solo desktop o anche mobile
- Notifiche/toast per eventi (es. "combinazione non valida", "non puoi
  scartare quella carta ora", warning sui vincoli di chiusura descritti in
  `FLUSSO_GIOCO.md` sezione 4)
- Schermata di fine mano / fine partita (come si presenta il conteggio)
