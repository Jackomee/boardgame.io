# Flusso Completo del Gioco — Burraco Online

Sessione di specifica: 9 agosto 2026

Questo documento descrive l'intero ciclo di vita di una partita, dall'iscrizione
del giocatore alla chiusura finale, con tutte le regole discusse e confermate.
Vedi anche `SHUFFLE.md` (algoritmo di mescolamento), `punteggi.ts` /
`giocatore.ts` (moduli di calcolo già implementati e testati).

---

## 1. Iscrizione e Lobby

- Il giocatore si iscrive (DB da simulare per ora, integrazione reale dopo)
- Entra nella **lobby**: vede i tavoli in attesa di completamento, oppure può
  crearne uno nuovo

### Regola di accesso per livello
- Un giocatore di livello **L** può entrare in tavoli di livello **≤ L**
- Se **crea** un tavolo, questo nasce fissato al **suo livello attuale**
- Il livello del tavolo, una volta creato, **resta fisso** per tutta la sua
  vita (non si ricalcola se il creatore sale di livello, né in base a chi si
  siede)

### Filtri/opzioni di creazione tavolo
- **Numero partecipanti**: 2, 3, o 4
- **Modalità partita**:
  - **Partita secca**: una sola smazzata, finisce lì indipendentemente dal
    punteggio
  - **A punteggio**: soglie 505 / 1005 / 1505 / 2005 — la partita finisce
    **appena** una linea/giocatore raggiunge o supera la soglia al termine di
    una smazzata (non si aspetta un numero fisso di mani)

### Posizioni al tavolo
Fisse, indicate in senso orario come punti cardinali: **Nord, Est, Sud,
Ovest**. I ruoli di turno (dealer, giocatore di mano, taglio) ruotano sopra
queste posizioni fisse, mano dopo mano.

---

## 2. Determinazione ruoli — Prima mano della partita

*(Questa procedura vale SOLO per la prima mano. Non si applica in partita
secca dopo la prima mano, perché la partita finisce lì. Vedi sezione 6 per le
mani successive.)*

### 2.1 Sorteggio del giocatore di mano
1. Si parte dal mazzo "nuovo incellofanato" ordinato (108 carte, vedi
   `SHUFFLE.md`)
2. Il computer mescola con `shuffleEmpirico()` (3-9 riffle pesati)
3. Si distribuisce **una carta a testa** a tutti i giocatori seduti
4. Vince chi ha la carta di **valore burraco più alto**: Jolly > pinella (2)
   > Asso > K > Q > J > 10 > 9 > 8 > 7 > 6 > 5 > 4 > 3
5. In caso di **parità**, si ripete il sorteggio (nuova mescolata, nuova
   distribuzione di una carta) finché non c'è un vincitore univoco
6. Il vincitore è il **giocatore di mano**

### 2.2 Reinserimento delle carte del sorteggio
Le carte usate per il sorteggio (una per giocatore) vengono rimesse nel
mazzo, in **posizioni random distinte scelte liberamente in tutto il mazzo**
(nessun vincolo di zona/distribuzione).

### 2.3 Determinazione dealer e taglio
Con i giocatori seduti in senso orario, a partire dal giocatore di mano:
- **Dealer** = il giocatore che sedeva nella posizione **immediatamente
  precedente** al giocatore di mano (senso orario)
- **Taglio/formazione pozzetti** = il giocatore nella posizione **precedente
  al dealer** (quindi due posizioni prima del giocatore di mano)

Esempio con A-B-C-D in senso orario, giocatore di mano = C:
- Dealer = B
- Taglio = A

### 2.4 Mescolamento
Il **dealer** preme il pulsante di rimescolamento: si applica
`shuffleEmpirico()` (3-9 riffle pesati) sul mazzo, che a questo punto **non è
più il mazzo ordinato nuovo** ma quello con le carte del sorteggio già
reinserite casualmente (vedi 2.2).

### 2.5 Taglio e formazione pozzetti
Il giocatore designato al **taglio**:
1. Taglia il mazzo mescolato dal dealer
2. Forma i pozzetti estraendo le carte dal mazzo tagliato:
   - **2 o 4 giocatori**: due pozzetti da **11 carte** ciascuno
   - **3 giocatori**: un pozzetto da **18** e uno da **11**
3. Ordine di formazione: il pozzetto **inferiore per primo**, poi quello
   **superiore** sopra di esso (impilati, non a croce)
4. Il pozzetto **superiore** è sempre il **primo** ad essere preso durante
   il gioco, indipendentemente da quale linea lo prenda

### 2.6 Distribuzione
Il **dealer** distribuisce le carte partendo dal **giocatore di mano**, in
round-robin senso orario. **11 carte a testa**, sempre (anche con 3
giocatori, dove i pozzetti sono 18+11 ma le mani restano da 11).

### 2.7 Disposizione sul tavolo
- **Mazzo**: a sinistra
- **Prima carta del mazzo**: scoperta, accanto al mazzo (inizio del monte
  scarti)
- **Pozzetti**: a destra, impilati (inferiore sotto, superiore sopra)

Il giocatore di mano apre il turno scegliendo tra: prendere la carta scoperta
iniziale, oppure pescare la prima carta coperta dal mazzo (in questo secondo
caso, a fine turno il monte scarti avrà 2 carte: quella iniziale + quella
scartata da lui).

---

## 3. Ordinamento mano (UI)

Ogni giocatore ha due pulsanti per ordinare la propria mano:
- **Ordina per valore**
- **Ordina per seme**

Ogni pulsante è un toggle: primo click → ordine **discendente**, secondo
click → **ascendente**.

La **pinella (2)** si posiziona secondo il suo valore/seme naturale di carta
(cioè come un normale "2"), **non** in base al suo valore-punti (20) che
serve solo per il conteggio finale.

---

## 4. Svolgimento del turno

Ad ogni turno, il giocatore:
1. **Pesca o raccoglie**: prende dal mazzo (1 carta) oppure raccoglie
   **tutto** il monte degli scarti
2. **Eventualmente cala/lega carte**: apre nuove combinazioni o aggiunge
   carte a combinazioni già aperte dalla propria linea
3. **Scarta** una carta per terminare il turno (salvo il caso di chiusura,
   vedi sezione 5)

### Vincoli di validazione sullo scarto finale (IMPORTANTI)
Il sistema deve impedire, PRIMA che l'azione venga confermata:

1. **Restare a zero carte se la linea non ha i requisiti di chiusura**
   (pozzetto preso + almeno un burraco di linea) — vietato sempre,
   indipendentemente dal tipo di carta che resterebbe da scartare
2. **Restare a zero carte scartando una matta** (Jolly o pinella) come
   ultima carta — vietato anche se la linea HA i requisiti; Jolly/pinella
   sono scarti validi in qualsiasi altro momento, mai come chiusura
3. Se un giocatore si trova con **una sola matta in mano** e la linea ha i
   requisiti per chiudere: quel turno deve pescare/raccogliere (tornando a 2
   carte), scartare la matta (scarto valido, non chiude — resta con 1 carta).
   Al turno successivo, se ha una carta normale, potrà chiudere scartandola
   (Asso compreso, è "carta normale" a questo effetto)

---

## 5. Chiusura della mano

### 5.1 Requisiti per poter chiudere (a livello di LINEA, non individuale)
1. La linea ha preso il proprio pozzetto (in qualsiasi momento precedente)
2. La linea ha realizzato almeno un burraco (sporco o pulito), fatto da
   **uno qualsiasi** dei due componenti — non deve averlo fatto
   necessariamente chi chiude

### 5.2 Due modalità di chiusura
- **Al volo**: il giocatore esaurisce le carte **senza scartare** (l'ultima
  carta cala/lega una combinazione). Prende **subito** il pozzetto di
  competenza, scoperto e giocabile nello stesso turno. Il turno **continua**:
  può giocare le carte del pozzetto e deve comunque terminare con uno
  **scarto finale** (rispettando i vincoli della sezione 4).
- **Con scarto**: il giocatore esaurisce le carte scartando l'ultima. La
  linea chiude, ma il gioco **continua per il compagno**: le carte del
  pozzetto preso restano **coperte** (si vede solo il dorso) finché anche il
  **compagno** non esaurisce a sua volta le proprie carte. Solo allora la
  mano termina davvero.

### 5.3 Penalità pozzetto non preso
Se una linea chiude (in qualsiasi modalità) mentre l'**altra linea non ha
ancora preso il proprio pozzetto**, quella linea paga **-100 punti** di
penalità nel conteggio finale.

---

## 6. Rotazione ruoli — Mani successive (solo modalità "a punteggio")

*In partita secca non si applica: la partita finisce dopo l'unica mano.*

Ad ogni nuova mano, i ruoli scalano meccanicamente (niente più sorteggio con
le carte):
- Il **dealer** della mano N+1 = chi era il **giocatore di mano** alla mano N
- Il **giocatore di mano** della mano N+1 = il prossimo giocatore in senso
  orario dopo il vecchio giocatore di mano
- Il **taglio** della mano N+1 = chi era il **dealer** alla mano N

Esempio: mano 1 (A-B-C-D, mano=C, dealer=B, taglio=A) → mano 2: mano=D,
dealer=C, taglio=B.

### Mazzo per la mano successiva
Si ricostruisce il mazzo raccogliendo le carte in questo ordine di stack (dal
fondo verso la cima):
1. Mazzo residuo + monte scarti (inclusa l'ultima carta di chiusura)
2. Sopra: le carte rimaste in mano ai giocatori che non hanno chiuso
3. Sopra ancora: le combinazioni calate a terra, raccolte per linea e
   impilate in ordine

Questo stack passa a `shuffleEmpirico()` come mazzo di partenza per la nuova
mano (si applica il procedimento delle sezioni 2.4-2.6, saltando il sorteggio
del 2.1-2.2 che vale solo per la prima mano).

---

## 7. Stallo e esaurimento del mazzo

### 7.1 Primo esaurimento del mazzo (durante la mano)
Se il mazzo si esaurisce prima che qualcuno chiuda:
1. Si ricicla il **pozzetto superiore** (mescolato) → diventa il nuovo mazzo
2. Se una linea non lo aveva ancora preso, ora **non potrà più farlo** in
   questa mano
3. Il **pozzetto inferiore resta disponibile**: una linea può ancora
   prenderlo normalmente, se non l'ha già fatto

### 7.2 Secondo esaurimento (del mazzo-riciclato-dal-pozzetto-superiore)
1. Si ricicla anche il **pozzetto inferiore** → diventa il nuovo mazzo
2. Da questo punto, **nessuna linea potrà più prendere alcun pozzetto** in
   questa mano

### 7.3 Condizione di stallo vero (stop definitivo)
Il gioco si ferma quando si verifica esattamente: **1 sola carta nel mazzo
pescabile E 1 sola carta nel monte scarti**, nello stesso momento.

Questa condizione **non è legata a un conteggio assoluto di carte residue**,
ma alle scelte pesca/raccogli fatte turno per turno:
- Con **2 carte nel mazzo**: se il giocatore di turno **pesca**, il mazzo
  scende a 1 e, dopo il suo scarto, il monte scarti torna a 1 carta →
  possibile innesco dello stallo al turno successivo. Se invece **raccoglie**
  gli scarti (svuotandoli), il mazzo resta a 2 carte e il gioco continua
  normalmente, "resettando" la sequenza.
- Con **1 carta nel mazzo** e **più di 1 carta negli scarti**: il giocatore
  può ancora raccogliere validamente (prendendo più carte) — il gioco
  continua. Dopo il suo scarto, il monte scarti torna a 1 carta, e **ora** si
  crea la condizione di stallo vera (1 mazzo + 1 scarti).

Fino a un istante prima che questa esatta combinazione si verifichi, il
gioco prosegue normalmente in tutto e per tutto — pesca, raccolta, e
**chiusura resta possibile** se i requisiti (pozzetto + burraco di linea)
sono soddisfatti. Il vincolo si applica solo al turno successivo, quando il
giocatore si troverebbe di fronte alla combinazione bloccata senza mosse
valide.

Allo stallo:
- Si passa **direttamente al conteggio** dei punti
- **Nessun bonus chiusura** (nessuno ha chiuso davvero)
- La **penalità pozzetto non preso resta valida** per chi non l'ha preso
  (sia per riciclo forzato, sia perché non l'ha mai preso durante la mano)

---

## 8. Conteggio a fine mano

Per **ciascuna linea**, indipendentemente:

1. **Punti carte** delle combinazioni calate da entrambi i componenti della
   linea (`valoreCarta()` sommato su tutte le carte di tutte le combinazioni)
2. **+ Bonus burraco** per ogni combinazione che qualifica (sporco 100,
   pulito 200 — vedi `punteggi.ts`, `calcolaPunteggioCombinazione()`)
3. **− Controvalore** delle carte rimaste in mano a **ciascun** componente
   della linea che non ha chiuso (`calcolaControvalore()`)
4. **+ 100** bonus chiusura, se questa linea ha chiuso
5. **− 100** penalità, se questa linea non ha preso il proprio pozzetto
   (indipendentemente da chi ha chiuso)

Il punteggio di linea **può essere negativo**. Questo è già in gran parte
coperto da `calcolaRisultatoMano()` in `punteggi.ts` — manca solo
l'integrazione del parametro penalità-pozzetto (da aggiungere).

---

## 9. Fine partita e scambio punti

### 9.1 Quando finisce la partita
- **Partita secca**: finisce dopo l'unica smazzata, sempre
- **A punteggio**: finisce appena, al termine di una mano, una linea ha
  raggiunto o superato la soglia scelta (505/1005/1505/2005) nel punteggio
  cumulativo di partita

### 9.2 Scambio Victory Points → punti-livello giocatore (partite a 2/4 giocatori, coppie)
1. Si calcola la **differenza** tra i punteggi cumulativi di partita delle
   due linee (sottrazione algebrica semplice, valida anche con punteggi
   negativi)
2. Si usa `trovaVictoryPoints()` sulla tabella ufficiale Federazione Gioco
   Burraco (3 smazzate) per ottenere il V.P. del vincitore
3. Scambio **zero-sum**: vincitore +V.P./10, perdente −V.P./10 (stesso
   valore assoluto, segno opposto) — vedi `calcolaScambioPunti()` in
   `giocatore.ts`
4. **Applicazione per numero di giocatori**:
   - **Partita a 2 giocatori**: il valore calcolato si applica una sola
     volta, al singolo vincitore e al singolo perdente
   - **Partita a 4 giocatori (2 coppie)**: il valore calcolato si applica
     **per intero a ciascuno dei due componenti** della linea (non diviso a
     metà) — così ogni giocatore della coppia vincente riceve lo stesso
     punteggio pro-capite che riceverebbe vincendo in una partita a 2. Non
     serve raddoppiare e poi dividere: si applica lo stesso valore a
     entrambi i componenti della stessa linea.
5. Si applica il risultato a ciascun giocatore con `applicaEsitoPartita()`
   (aggiorna punteggio con clamp a 0, livello, vittorie/sconfitte,
   affidabilità)

### 9.2bis Partite a 3 giocatori — meccanismo diverso
Nella partita a 3 (due in coppia contro un solista), i giocatori sono
**sempre trattati individualmente**, mai a coppia, per il punteggio di
partita e per lo scambio finale:

**Divisione del punteggio di linea (i due in coppia):**
- Ogni mano, il punteggio di linea calcolato con `calcolaRisultatoMano()` va
  **diviso in parti uguali** tra i due componenti della coppia
- Essendo i punti-carta sempre multipli di 5, un totale non divisibile per 2
  in modo pulito lascia un resto di 5 punti indivisibile
- Il resto va assegnato a **uno dei due**, alternando rispetto all'ultima
  volta che si è verificato lo stesso caso per quella stessa coppia (se è la
  prima volta, va di default al primo giocatore) — vedi
  `dividiPuntiCoppia()` in `giocatore.ts`
- Ogni giocatore accumula il proprio punteggio individuale mano dopo mano
  (per i due in coppia: la propria metà+eventuale resto di ogni mano)

**Fine partita:**
- Vince chi **primo** raggiunge/supera il punteggio soglia (modalità a
  punteggio), o chi ha il punteggio individuale più alto dopo l'unica mano
  (partita secca)
- **Niente tabella Victory Points a fasce**: con tre giocatori le
  differenze/percentuali sarebbero sempre troppo simili per uno schema a
  fasce ufficiale pensato per 2 linee
- Si usa invece un **valore fisso**: il vincitore prende **+1.0** punti-
  livello, i due perdenti perdono **−0.5** ciascuno (somma netta zero) — vedi
  `calcolaScambioPunti3Giocatori()` in `giocatore.ts`

### 9.3 Nota per il futuro: tornei
Il regolamento ufficiale ha un sistema di scoring separato per i tornei
(Match Points + Victory Points con gestione ex-aequo, turni Danese/Mitchell,
ecc.) che è concettualmente diverso dal punteggio-livello del singolo
giocatore. Da approfondire quando si arriverà a costruire una eventuale
modalità torneo — **non è lo stesso meccanismo** descritto qui per le
partite singole.

---

## 10. Cosa manca ancora da specificare (prossime sessioni)

> **Aggiornamento 15/08/2026**: l'integrazione tecnica in `game.ts` delle
> fasi, dei turni e delle mosse (sorteggio, pesca, raccolta scarti, presa
> pozzetto, calata/legatura combinazioni, scarto con vincoli, chiusura al
> volo, esaurimento mazzo, stallo, conteggio fine mano, rotazione ruoli,
> fine partita) e la validazione delle combinazioni (`combinazioni.ts`)
> sono ora **implementate**. Vedi `STATO_PROGETTO.md` per lo stato attuale.

Restano da specificare/implementare:

- **Collegamento UI ↔ mosse** in `App.tsx` (zone cliccabili, evidenziazione
  carte appena arrivate, selezione multipla, validazione al click).
- **Scambio Victory Points a fine partita** in `game.ts` (la logica e in
  `giocatore.ts`, va chiamata a fine partita).
- Timeout di connessione (150 secondi, già menzionato per l'affidabilità
  giocatore) — comportamento esatto: cosa succede alla mano/partita in corso
  se un giocatore va in timeout?
- Gestione abbandono volontario a partita in corso (chi subentra? bot? la
  partita si annulla?)
- Sistema di matchmaking/lobby reale (attualmente solo specificato a parole)
