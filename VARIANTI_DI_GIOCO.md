# Varianti di Gioco — Combinazioni, Punteggi, Validazione e Raccolta Scarti

Ultimo aggiornamento: 11 agosto 2026. Questo documento raccoglie tutte le
informazioni sulle combinazioni di punteggio, sulla meccanica "scarti
bloccati" e sui vincoli di validazione che caratterizzano ciascuna variante
di gioco, in attesa di progettare il motore di riconoscimento pattern.
Nulla di questo è ancora implementato nel codice — è raccolta dati, non
ancora architettura (Giacomo ha chiesto esplicitamente di attendere il
quadro completo prima di toccare `punteggi.ts` / `regole-regole-varianti.ts`).

---

## ✅ FONTE DEFINITIVA — Tabella ufficiale delle varianti

Giacomo ha trovato una tabella ufficiale delle regole per variante, che
**sostituisce** una raccolta a voce precedente contenente alcune
incongruenze (es. si era detto erroneamente che nell'Italiano valessero
solo sporco/pulito, mentre in realtà sono ammessi anche Super e Reale).

**Le 6 varianti**: Burraco Classico, Burraco Italiano (FIBUR), Burraco
STBL, Burraco Bloccato, Burraco Reale, Tranca.

### Tabella combinazioni × varianti

| Combinazione | Punti | Classico | Italiano (FIBUR) | STBL | Bloccato | Reale | Tranca |
|---|---|---|---|---|---|---|---|
| Tris / Combinazioni (stesso valore — vedi definizione sotto) | punti-carte | VALIDO | VALIDO | NON VALIDO | NON VALIDO | NON VALIDO | NON VALIDO |
| Scale / Sequenze (stesso seme) | punti-carte | VALIDO | VALIDO | VALIDO | VALIDO | VALIDO | VALIDO |
| Burraco Sporco (7+ carte + wildcard) | 100 | 100 pt | 100 pt | 100 pt | 100 pt | 100 pt (NON sblocca la chiusura) | 100 pt ("Canastra Suja") |
| Burraco Semipulito (8 carte: 7 vere contigue + 1 wildcard — CONFERMATO 11 agosto) | 150 | NON VALIDO (vale 100 pt) | 150 pt | 150 pt | NON VALIDO | NON VALIDO | NON VALIDO |
| Burraco Pulito (7+ carte senza wildcard) | 200 | 200 pt | 200 pt | 200 pt | 200 pt | 200 pt (OBBLIGATORIO per chiudere) | 200 pt ("Canastra Limpa", OBBLIGATORIO) |
| Burraco Super (Scala A-K pulita, 13 carte) | 500 | NON VALIDO (vale 200 pt) | 500 pt | 500 pt | NON VALIDO | 500 pt | NON VALIDO |
| Burraco Reale (Scala A-A pulita, 14 carte) | 1000 | NON VALIDO (vale 200 pt) | 1000 pt | 1000 pt | NON VALIDO | 1000 pt | NON VALIDO |

**Note di lettura importanti**:
- **"NON VALIDO (vale N pt)"**: quella configurazione di carte, se
  costruita, viene comunque riconosciuta e punteggiata, ma al livello
  INFERIORE indicato — NON viene rifiutata dal gioco. Conferma il principio
  di "classificazione dinamica": il motore di riconoscimento assegna sempre
  il livello più alto DISPONIBILE per quella variante, mai il livello
  "oggettivo" massimo delle carte se quella variante non lo prevede
- **"NON VALIDO" senza parentesi** (Tris/Combinazioni in STBL/Bloccato/
  Reale/Tranca): quel TIPO di combinazione non è ammissibile come mossa —
  è un vincolo di validazione mosse, non solo di punteggio
- **Sporco nel Reale**: vale 100 pt come sempre, ma "non sblocca la
  chiusura" — un burraco sporco esiste e conta per il punteggio, ma NON
  soddisfa il requisito minimo per chiudere in questa variante (serve
  pulito o superiore)
- **Pulito obbligatorio** (Reale, Tranca): non basta un burraco qualsiasi
  per chiudere, deve essere specificamente un pulito o superiore

### Composizione mazzo per variante (CONFERMATO da Giacomo l'11 agosto)
- **Senza jolly (104 carte)**: Burraco Classico, Burraco Reale
- **Con jolly (108 carte)**: Burraco Italiano, STBL, Bloccato, Tranca

---

## Definizione di base: "Combinazione" vs "Scala"

Terminologia fissata da Giacomo l'11 agosto: **"Combinazione"** indica
esclusivamente un gruppo di carte dello **stesso valore** (es. più 7 di semi
diversi). **"Scala"** indica una sequenza di carte **contigue dello stesso
seme**. Sono due categorie distinte, non sovrapposte. Nella tabella sopra,
"Tris / Combinazioni" = combinazione per valore uguale.

### Regola del tetto fisico (vincolo del mazzo, vale ovunque le combinazioni sono ammesse)
Essendo 2 mazzi × 4 semi = 8 carte massimo per ciascun valore in gioco:
- **Combinazione pulita** (senza wildcard): massimo **8 carte**
- **Combinazione sporca** (con almeno 1 wildcard): massimo **9 carte** (8
  carte reali + 1 wildcard)

Non è un limite di design ma fisico: non esistono più carte disponibili di
quel valore oltre queste soglie.

### Comportamento dinamico confermato
Una combinazione già calata può essere **estesa** aggiungendo carte
pescate successivamente (es. burraco sporco di 6 assi + 1 pinella-wildcard,
a cui si aggiungono i 2 assi restanti pescati più avanti, arrivando a 9
carte totali). Il tipo/punteggio si ricalcola sempre dallo stato attuale
delle carte (principio "stateless") — nessuna regola speciale aggiuntiva
necessaria, il limite emerge dalla disponibilità fisica delle carte.

### Restrizione di valore per le combinazioni (CONFERMATO da Giacomo l'11 agosto)
Il Burraco Classico ammette le combinazioni per pari-valore, ma
**solo con valore Asso** (confermato valido anche dopo la tabella
ufficiale — la tabella dice semplicemente "VALIDO" in modo generico, ma
questo dettaglio più specifico resta corretto e va applicato). La
combinazione di Assi segue le stesse regole generali di lunghezza (minimo 3
per una combinazione base, minimo 7 per un burraco) — non ha requisiti
particolari propri, restringe solo il pool di valori ammessi a questa
singola variante. Servirà un campo opzionale tipo
`valoriCombinazioneAmmessi?: number[]` in `RegoleValidazioneVariante`
(assente = tutti i valori ammessi, come nelle altre varianti che ammettono
combinazioni).

---

## Carte speciali — regole esclusive del Tranca

Il Tranca ha due regole speciali legate al valore "3". Ci sono 4 copie di
ciascun colore (2 mazzi × 2 semi per colore: Cuori+Quadri per il rosso,
Fiori+Picche per il nero).

### 3 Nero (Fiori o Picche) — scartato
Quando un giocatore **scarta** un 3 nero, il **giocatore successivo** è
obbligato a **pescare dal mazzo** per il suo turno — non può raccogliere
gli scarti, indipendentemente da cosa ci sia nel monte. Blocco di un solo
turno, mirato al giocatore immediatamente successivo. Nessun bonus di
pescata associato (a differenza del 3 rosso, vedi sotto).

### 3 Rosso (Cuori o Quadri) — calato
- Non entra mai in una scala/combinazione normale: va calato **subito a
  inizio turno** in una **pila separata**, dedicata esclusivamente ai 3
  rossi di quella linea
- **Bonus di pescata immediato**: per ogni 3 rosso calato, il giocatore
  pesca subito una carta extra dal mazzo (stile "canasta" classica) —
  avviene nel momento stesso della calata, durante il turno (Fase 2)
- **Conteggio a fine mano**: quando una linea qualsiasi chiude e si passa
  al calcolo punti, PER OGNI 3 rosso nella pila speciale di una linea:
  - **+100 punti** se quella linea ha completato almeno un burraco in
    questa mano
  - **-100 punti** se quella linea NON ha completato nessun burraco in
    questa mano
- Essendo 4 copie disponibili, il massimo teorico per una linea in una
  singola mano è ±400 punti da questa sola regola

---

## Validazione mosse — scheletro del turno

### Le 3 fasi di un turno

**Fase 1 — Pesca/Raccolta (obbligatoria, una delle due)**
- Pesca dal mazzo: sempre disponibile se il mazzo ha carte
- Raccogli scarti:
  - Scarti liberi: sempre disponibile se il monte ha carte
  - Scarti bloccati: disponibile solo se "mano attuale + carta in cima agli
    scarti" forma almeno una combinazione valida (vedi sotto)

**Fase 2 — Calate/legami (opzionale, zero o più volte, con eccezione)**
- Il giocatore può calare nuove combinazioni/scale o legare carte a
  combinazioni esistenti **della propria linea** (MAI a quella avversaria)
- **Se calato un 3 rosso** (Tranca): pescata extra immediata (vedi sopra)
- **Eccezione scarti bloccati**: se si è appena raccolto in Fase 1, la
  prima calata di questa fase deve essere esattamente la combinazione che
  ha reso valida la raccolta — vincolo obbligatorio, non facoltativo

**Fase 3 — Scarto finale (obbligatoria, salvo chiusura al volo)**
- Blocchi noti da `FLUSSO_GIOCO.md`: non restare a 0 carte se la linea non
  ha requisiti di chiusura; non chiudere scartando una matta
- Se la variante richiede "pulito o superiore" per chiudere (Reale,
  Tranca — vedi tabella sopra): verificare che almeno una combinazione della
  linea soddisfi quel requisito, un burraco sporco qualsiasi non basta
- **Se scartato un 3 nero** (Tranca): il giocatore successivo sarà
  obbligato a pescare dal mazzo (blocco raccolta scarti per un turno)

### Meccanica "scarti bloccati" (dettaglio)
- Solo l'**ultima carta scartata** è visibile; le carte sottostanti nel
  monte sono coperte e non consultabili
- La **raccolta è permessa solo se** esiste almeno una combinazione valida
  formabile con: le carte in **mano** al giocatore + quella **singola
  carta visibile** in cima al monte. Le carte coperte sottostanti NON
  partecipano a questo calcolo — sono irrilevanti per decidere se la
  raccolta è permessa
- Se **non esiste** nessuna combinazione possibile con la carta in cima, la
  raccolta è bloccata per quel turno (il giocatore deve pescare dal mazzo)
- Se **esistono più combinazioni possibili**, la scelta di quale calare è
  **libera del giocatore** — il sistema verifica solo che ne esista almeno
  una, non ne impone una specifica
- Se la raccolta viene effettuata, il giocatore prende **tutto il monte
  scarti** (comprese le carte coperte sottostanti)
- **Vincolo sulla mossa successiva**: una volta raccolto, il giocatore è
  obbligato a calare immediatamente la combinazione che ha reso valida la
  raccolta
- Questo vincolo si applica **sempre**, senza eccezioni

### Regole di legalità per combinazioni/scale (indipendenti dal turno)

1. **Legami solo alla propria linea** — non si può mai aggiungere carte a
   una combinazione della linea avversaria
2. **Nessuna riorganizzazione** — una combinazione calata è fissa nella sua
   struttura; si può solo ESTENDERE aggiungendo carte, non smontare o
   dividere in più combinazioni
3. **Estensione delle scale in entrambe le direzioni**: si può aggiungere
   sia in coda (avanti) che all'inizio (indietro) di una scala esistente
4. **Inserimento interno consentito**: si può inserire una carta vera
   anche in mezzo a una scala esistente, tipicamente per "liberare" una
   wildcard dal suo ruolo di sostituta (che può eventualmente
   riposizionarsi altrove nella stessa sequenza — es. la pinella che torna
   al suo valore naturale)
5. **Massimo 1 wildcard ATTIVA per scala** (che sta sostituendo un valore
   mancante). La pinella nella sua posizione naturale NON viene contata in
   questo limite (non è wildcard in quel contesto) — quindi una scala può
   avere contemporaneamente 1 wildcard attiva + 1 pinella naturale, senza
   violare il massimo
6. **Legare a una combinazione esistente è possibile in qualsiasi turno
   successivo, ENTRO la stessa mano** (non attraverso mani/smazzate
   diverse — a fine mano tutte le combinazioni vengono raccolte e
   rimescolate nello stack mazzo+scarti+mani+combinazioni descritto in
   `FLUSSO_GIOCO.md` sezione 6, quindi cessano di esistere)

### Nota architetturale
Tutte queste verifiche (Fase 1/2/3, legalità combinazioni) condividono lo
stesso motore di riconoscimento pattern di base (dato un insieme di carte,
che tipo di combinazione forma, se lo forma), ma vengono applicate in
momenti diversi del turno con scopi diversi (validare prima di calare,
prima di chiudere, prima di raccogliere scarti bloccati). L'architettura
dovrà isolare bene il motore di riconoscimento base dai punti di
applicazione specifici, per evitare duplicazione di logica o incongruenze.

---

## Concetti chiave per il futuro motore di riconoscimento

1. **Wildcard non è una proprietà fissa della carta**: il Jolly è SEMPRE
   wildcard, senza eccezioni. La pinella (2) è wildcard SOLO quando sta
   "sostituendo" un valore diverso dal proprio nella sequenza; se si trova
   nella sua posizione naturale (come "2" vero in una scala che passa di
   lì), NON è wildcard. La classificazione sporco/pulito di una pinella
   dipende dal contesto della combinazione in cui si trova, non dalla
   carta in sé.

2. **Classificazione dinamica, non tracciata come stato**: quando si
   aggiungono carte a una combinazione esistente, il tipo/punteggio deve
   essere RICALCOLATO da zero ogni volta, non tracciato con transizioni di
   stato esplicite. Approccio proposto: una funzione di analisi che valuta
   le carte attuali con uno switch a cascata dal punteggio più alto al più
   basso disponibile PER QUELLA VARIANTE (es. prova "reale" → poi "super"
   → ... → poi "combinazione base"), assegnando automaticamente la
   classificazione più favorevole ammessa. Stateless: la funzione guarda
   solo lo stato attuale delle carte + le regole della variante attiva.

3. **Range di valori specifico, non solo contiguità generica**: Super e
   Reale richiedono che la scala coincida con un range esatto di valori
   (A→K, A→K→A), non semplicemente "N carte consecutive qualsiasi". Il
   motore di riconoscimento dovrà verificare sia la contiguità sia
   l'ancoraggio ai valori assoluti richiesti.

4. **L'Asso a doppio ruolo nel "Reale"**: la sequenza A-2-3-...-K-A tratta
   l'Asso sia come valore più basso che più alto. Il sistema attuale di
   valori numerici lineari (`valore: 1` per Asso, `13` per Re) non gestisce
   automaticamente questa "chiusura circolare" — servirà un caso speciale
   nella logica di riconoscimento.

---

## Prossimo passo
Progettare e scrivere il motore di riconoscimento pattern delle
combinazioni (probabile nuovo modulo, es. `riconoscimento-combinazioni.ts`),
che sostituirà/estenderà le attuali `eBurraco()`/`eBurracoSporco()`/
`eBurracoPulito()` in `punteggi.ts` (oggi basate solo su lunghezza e
presenza Jolly, insufficienti per le nuove combinazioni). Il risultato di
questo motore alimenterà sia la validazione mosse (`regole-regole-varianti.ts`,
`regoleValidazione`) sia il calcolo punteggio finale.

**Nota**: NON aggiornare ancora `punteggi.ts` o `regole-regole-varianti.ts` con questi
dati — Giacomo ha chiesto esplicitamente di attendere che tutte le
possibilità siano chiarite prima di toccare il codice. Questo documento è
la raccolta completa in attesa di quella sessione di progettazione.
