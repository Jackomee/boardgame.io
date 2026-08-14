# Strategia Bot

## 1. Obiettivo del documento
    - spiegare come il bot prende le decisioni
    - non contiene le regole del Burraco.
    - Contiene solamente l'intelligenza strategica.

## 2. Principi architetturali

## 2.1 Separazione delle responsabilità
Il bot non implementa le regole del Burraco.
Il controllo della legalità delle mosse è delegato esclusivamente al motore di gioco.
Il bot riceve dal motore solamente l'elenco delle mosse legalmente eseguibili e concentra la propria logica esclusivamente sulla scelta della strategia migliore.
Questo evita duplicazioni di codice e garantisce la presenza di un'unica implementazione delle regole del gioco.

## 2.2 Unica fonte della verità
Ogni informazione deve avere un solo proprietario.
Le regole del gioco appartengono al motore di gioco.
Lo stato della mano appartiene al modello della partita.
Le decisioni appartengono esclusivamente al motore strategico del bot.
Nessuna informazione deve essere duplicata.

## 2.3 Decisione basata sulla valutazione
Il bot non prende decisioni attraverso una lunga sequenza di istruzioni "if-then".
Ogni azione possibile viene valutata mediante un insieme di criteri strategici.
Il risultato finale è ottenuto assegnando un punteggio ad ogni azione.
L'azione con il valore complessivo più elevato sarà quella scelta dal bot.

## 2.4 Le priorità dipendono dalla fase della mano
Le decisioni non sono assolute.
La stessa azione può assumere importanza diversa in funzione della fase della mano.

Esempio:
- prima del pozzetto
- dopo il pozzetto
- burraco già realizzato
- avversario vicino alla chiusura

Ogni valutazione deve quindi essere contestualizzata.

## 2.5 Il bot deve possedere memoria
Le decisioni non possono essere prese considerando esclusivamente la situazione corrente.
Il bot mantiene una memoria degli eventi osservati durante l'intera mano.
La memoria influenza continuamente la valutazione delle azioni disponibili.

## 2.6 Le strategie devono poter collaborare
Ogni criterio strategico produce una valutazione indipendente.
La decisione finale nasce dalla combinazione delle valutazioni provenienti da tutti i criteri applicabili.
Le strategie non devono annullarsi a vicenda ma contribuire alla costruzione della decisione finale.

    - unica fonte della verità (Single Source of Truth)
    - il bot non implementa le regole del gioco
    -le regole vengono richieste al motore di gioco
    - il bot genera solo mosse legali
    - il bot è modulare
    - ogni decisione deve poter essere spiegata
    - se cambia una regola del Burraco, dovrà essere modificata in un solo punto del programma.

## 2.7 Adattamento dinamico
Il bot non mantiene rigidamente la stessa strategia per tutta la mano.
Le valutazioni devono adattarsi continuamente in funzione dell'evoluzione della partita.
Situazioni di stallo o cambiamenti dello stato del tavolo possono modificare automaticamente il peso attribuito ai diversi criteri strategici.

## 2.8 Modularità
Ogni criterio strategico deve essere implementato come componente indipendente.
Nuove strategie potranno essere aggiunte senza modificare il funzionamento delle strategie già esistenti.
Il sistema dovrà poter crescere nel tempo mantenendo la stessa architettura.

## 2.9 Principio della spiegabilità
Se il bot prende una decisione, io devo essere sempre in grado di capire perché l'ha presa.

## 3. Architettura del processo decisionale
Il motore decisionale del bot segue un processo suddiviso in fasi ben definite.
Ogni fase ha uno scopo preciso e produce un risultato che costituisce l'ingresso della fase successiva.
Questo approccio consente di mantenere il sistema modulare, facilmente estendibile e semplice da analizzare.

Il processo decisionale è composto dalle seguenti fasi:

1. Acquisizione dello stato corrente della mano.
2. Aggiornamento della memoria del bot.
3. Individuazione della fase strategica della partita.
4. Generazione di tutte le azioni legalmente eseguibili.
5. Valutazione indipendente di ogni azione da parte dei diversi criteri strategici.
6. Combinazione delle valutazioni e applicazione delle sinergie.
7. Calcolo del punteggio complessivo di ogni azione.
8. Selezione dell'azione con il punteggio più elevato.
9. Esecuzione della mossa e aggiornamento dello stato interno del bot.

## 3.1 Diagramma del processo decisionale
           Stato della mano
                   │
                   ▼
      Aggiornamento memoria
                   │
                   ▼
    Identificazione della fase
                   │
                   ▼
      Generazione mosse legali
                   │
                   ▼
      Valutazione strategica
         (criteri indipendenti)
                   │
                   ▼
      Applicazione sinergie
                   │
                   ▼
        Calcolo punteggi
                   │
                   ▼
      Selezione migliore mossa
                   │
                   ▼
      Esecuzione della mossa
                   │
                   ▼
      Aggiornamento memoria

## 3.2 Rappresentazione dello stato
Prima di effettuare qualsiasi valutazione, il bot costruisce una rappresentazione completa dello stato corrente della mano.

Questa rappresentazione comprende:

- le carte possedute;
- le combinazioni presenti sul tavolo;
- le carte osservate durante la mano;
- le carte raccolte dagli avversari;
- le carte raccolte dal compagno;
- lo stato del pozzetto;
- il numero di carte possedute da ciascun giocatore;
- il contatore di stallo;
- ogni altra informazione utile alla valutazione strategica.

Tutte le decisioni successive vengono prese esclusivamente sulla base di questa rappresentazione.


## 4. Memoria della mano

## 4.1 Obiettivo
Il bot non prende decisioni basandosi esclusivamente sullo stato corrente del tavolo.
Durante l'intera mano mantiene una memoria degli eventi osservati, utilizzando tali informazioni per migliorare la valutazione delle azioni disponibili.
La memoria viene inizializzata all'inizio di ogni mano e viene completamente azzerata all'inizio della mano successiva.

Le informazioni memorizzate rappresentano esclusivamente fatti osservabili e non supposizioni.
    Tutto ciò che il bot deve ricordare:
    - carte viste
    - carte raccolte dagli avversari
    - carte raccolte dal compagno
    - carte presenti sul tavolo
    - burraco degli avversari
    - burraco della coppia
    - carte uscite definitivamente
    - contatore di stallo

## 4.2 Informazioni memorizzate

Il bot mantiene memoria delle seguenti informazioni:

- carte presenti nella propria mano;
- carte raccolte dal compagno mediante gli scarti;
- carte raccolte dagli avversari mediante gli scarti;
- tutte le combinazioni presenti sul tavolo;
- burraco realizzati da entrambe le coppie;
- stato del pozzetto;
- numero di carte possedute da ciascun giocatore;
- ordine di gioco;
- contatore di stallo;
- cronologia sintetica delle ultime azioni rilevanti.

## 4.3 Disponibilità delle carte
Durante la mano il bot aggiorna continuamente la disponibilità teorica delle carte.
Ogni carta osservata modifica la probabilità di completamento delle combinazioni in corso.
Le strategie devono tenere conto non soltanto delle carte possedute, ma anche delle carte ormai non più disponibili.


# 5. Contesto strategico della partita

## 5.1 Obiettivo
Le decisioni del bot dipendono dalla fase della mano in cui si trova.
Prima di valutare qualsiasi azione, il motore strategico determina lo stato corrente della partita.
Lo stato della partita influenza il peso attribuito ai diversi criteri strategici e permette al bot di adattare il proprio comportamento all'evoluzione della mano.

## 5.2 Stato della coppia

Il motore deve conoscere almeno le seguenti informazioni:

- pozzetto non ancora preso;
- pozzetto preso dal bot;
- pozzetto preso dal compagno;
- burraco non ancora realizzato;
- almeno un burraco realizzato;
- possibilità di chiusura.

## 5.3 Stato degli avversari

Per ciascun avversario il bot valuta:

- numero di carte residue;
- distanza stimata dal pozzetto;
- pozzetto già preso;
- probabilità di chiusura;
- burraco già realizzati.

Queste informazioni modificano il comportamento strategico del bot.

## 5.4 Livello di urgenza
Il bot determina un livello di urgenza strategica.

L'urgenza aumenta quando:

- gli avversari sono prossimi al pozzetto;
- gli avversari sono vicini alla chiusura;
- la coppia è in ritardo;
- il tempo strategico a disposizione diminuisce.

L'urgenza modifica il peso attribuito alle varie strategie.

## 5.5 Stato di stallo
Il bot mantiene un indicatore dello stallo della mano.
Lo stallo rappresenta una situazione nella quale la strategia adottata non produce progressi significativi.
Il contatore aumenta progressivamente in assenza di miglioramenti.
Al crescere dello stallo il bot modifica gradualmente la valutazione delle proprie strategie, favorendo comportamenti alternativi come la raccolta degli scarti o il cambiamento del piano di gioco.

## 5.6 Transizioni di stato
nessun pozzetto
        │
        ▼
pozzetto preso
        │
        ▼
burraco realizzato
        │
        ▼
fase di chiusura


# 6. Obiettivi strategici

## 6.1 Obiettivo
Il bot non prende decisioni casuali né applica regole isolate.
Ogni decisione è orientata al raggiungimento di uno o più obiettivi strategici.
Gli obiettivi rappresentano il risultato che il bot cerca di ottenere nella fase corrente della mano.
L'importanza di ciascun obiettivo varia dinamicamente in funzione del contesto strategico.

## 6.2 Obiettivi permanenti

I seguenti obiettivi rappresentano principi strategici sempre validi.

Essi contribuiscono continuamente alla valutazione delle azioni disponibili.

- favorire il risultato della propria coppia;
- evitare di favorire gli avversari;
- mantenere la massima flessibilità strategica;
- valorizzare le informazioni memorizzate;
- coordinare il proprio gioco con quello del compagno;
- massimizzare il valore complessivo della mano;
- preservare le opportunità future quando non comportano un sacrificio strategico eccessivo.

## 6.3 Obiettivi di fase

In funzione dello stato della mano, il motore strategico attiva differenti obiettivi prioritari.

Tra questi:

- prendere il pozzetto;
- prendere il pozzetto al volo;
- realizzare il primo burraco;
- migliorare un burraco esistente;
- preparare la chiusura;
- chiudere la mano;
- rallentare la chiusura avversaria.

## 6.4 Obiettivi di fase

inizio mano
↓
Obiettivo principale:
Prendere il pozzetto
↓
pozzetto preso
↓
Obiettivo principale:
Realizzare almeno un burraco
↓
burraco fatto
↓
Obiettivo principale:
Preparare la chiusura
↓
avversario vicino alla chiusura
↓
Attivazione di strategie difensive

## 6.5 Obiettivi concorrenti
Più obiettivi possono essere contemporaneamente attivi.
Ogni azione può contribuire al raggiungimento di uno o più obiettivi.
La decisione finale nasce dalla combinazione dei contributi forniti da ciascun obiettivo.

## 6.6 Catena degli Obiettivi
Contesto della mano
↓
Obiettivi attivi
↓
Valutatori indipendenti
↓
Punteggi
↓
Sinergie
↓
Decisione finale

# 7. Generazione degli scenari

## 7.1 Obiettivo
Il compito di questa fase consiste nel produrre l'insieme completo delle azioni legalmente eseguibili nello stato corrente della mano.
In questa fase non viene effettuata alcuna valutazione strategica.
Tutte le azioni generate sono considerate equivalenti fino all'inizio della fase di valutazione.

## 7.2 Separazione dalla strategia
La generazione delle mosse è completamente indipendente dalla strategia.
Il generatore produce esclusivamente le azioni consentite dalle regole del gioco.
La scelta della migliore azione è demandata esclusivamente al motore di valutazione descritto nei capitoli successivi.

## 7.3 Tipologie di azioni

Le azioni generate possono comprendere, a titolo esemplificativo:

- pescare dal tallone;
- raccogliere gli scarti;
- calare nuove combinazioni;
- estendere combinazioni esistenti;
- utilizzare jolly o pinelle;
- sostituire una wild card;
- scartare una carta;
- chiudere la mano.

## 7.4 Rappresentazioni delle Azioni
Ogni azione potrebbe essere un oggetto:

Azione
tipo
descrizione
carte coinvolte
stato risultante
punteggio
motivazione

## 7.5 Possibile flusso
Stato attuale
↓
Genero tutte le azioni
↓
Ogni azione produce uno stato futuro
↓
I valutatori esaminano gli stati futuri
↓
Scelgo lo stato migliore
↓
Eseguo l'azione che lo genera

# 8. Sistema di valutazione

## 8.1 Obiettivo
Il sistema di valutazione ha il compito di determinare il valore strategico di ciascuna azione candidata.
La valutazione non viene effettuata da un unico algoritmo monolitico, ma dalla collaborazione di un insieme di valutatori indipendenti, ciascuno specializzato nell'analisi di uno specifico aspetto strategico del gioco.
Il valore finale di un'azione nasce dalla combinazione dei giudizi espressi dai singoli valutatori.

## 8.2 Valutatori indipendenti
Ogni valutatore rappresenta una competenza strategica autonoma.
I valutatori operano in modo indipendente, osservando le stesse azioni candidate ma analizzandole secondo criteri differenti.
Essi non conoscono il funzionamento interno degli altri valutatori e non prendono decisioni.
Il loro unico compito consiste nell'esprimere una valutazione relativa al proprio ambito di competenza.

## 8.3 Processo di valutazione
Azione candidata
↓
Valutatore Pozzetto
↓
Valutatore Burraco
↓
Valutatore Wild Card
↓
Valutatore Scarti
↓
Valutatore Difesa
↓
Valutatore Compagno
↓
...
↓
Combinazione dei risultati

## 8.4 Interfaccia comune
Ogni valutatore dovrebbe avere lo stesso comportamento.

valuta(azione, statoPartita)
↓
ritorna

punteggio

motivazione

## 8.5 Indipendenza
Ogni valutatore deve poter essere sviluppato, modificato o sostituito senza richiedere modifiche agli altri valutatori.
L'aggiunta di una nuova strategia dovrà consistere esclusivamente nell'introduzione di un nuovo valutatore.

## 8.6 Motivazioni
Ogni valutatore dovrebbe spiegare il proprio voto.

Ad esempio:

# Valutatore Pozzetto

+35

Motivo

La mossa permette di prendere il pozzetto.

# Valutatore Difesa

-12

Motivo

Lo scarto favorisce una scala avversaria.

# Alla fine il log potrebbe diventare qualcosa del genere.

Mossa A

Pozzetto      +40

Scala         +15

Compagno      +10

Difesa         -8

Scarti         -3

Totale        +54

## 8.7 Sinergie
Non basta sommare.
A volte due valutazioni insieme valgono più della loro somma.

Ad esempio:

Prendo il pozzetto
+
Costruisco una scala
=
bonus

oppure

Prendo il pozzetto
+
Evito uno scarto favorevole
=
bonus

## 8.8 Valutatori previsti
Solo l'elenco

Valutatore Pozzetto
Valutatore Burraco
Valutatore Scale
Valutatore Tris
Valutatore Wild Card
Valutatore Scarti
Valutatore Difesa
Valutatore Compagno
Valutatore Stallo
Valutatore Chiusura
Valutatore Rischio
Valutatore Opportunità

# 9. Fattori di valutazione

## 9.1 Obiettivo
I valutatori determinano il proprio giudizio analizzando uno o più fattori di valutazione.
Un fattore rappresenta una caratteristica della mossa o dello stato della partita che può influenzarne il valore strategico.
Ogni valutatore può utilizzare uno o più fattori, attribuendo loro un peso differente in funzione del contesto.

## 9.2 Caratteristiche di un fattore

Ogni fattore di valutazione deve possedere le seguenti caratteristiche:

- essere indipendente dagli altri fattori;
- essere misurabile;
- essere ripetibile;
- poter essere pesato dinamicamente;
- poter contribuire sia positivamente che negativamente alla valutazione finale.

## 9.3 Categorie dei fattori
I fattori possono appartenere a differenti categorie.

Tra le principali:

- fattori offensivi;
- fattori difensivi;
- fattori di costruzione;
- fattori di conservazione;
- fattori di rischio;
- fattori di opportunità;
- fattori di coordinazione.

## 9.4 Elenco preliminare
Pozzetto
- possibilità di prendere il pozzetto;
- possibilità di prenderlo al volo;
- ritardo nella presa del pozzetto;
- distanza degli avversari dal pozzetto.
Burraco
- primo burraco;
- burraco pulito;
- miglioramento di un burraco sporco;
- probabilità di completamento.
Scale
- apertura di una scala;
- completamento della scala;
- estendibilità;
- facilità di sostituzione della pinella.
Tris
- apertura;
- completamento;
- probabilità di estensione.
Wild card
- conservazione delle pinelle;
- conservazione dei jolly;
- utilizzo ottimale;
- possibilità futura di sostituzione.
Scarti
- qualità dello scarto;
- rischio dello scarto;
- utilità degli scarti raccolti;
- opportunità di raccogliere gli scarti.
Memoria
- carte già viste;
- carte probabilmente indisponibili;
- combinazioni osservate;
- informazioni raccolte durante la mano.
Compagno
- coordinazione;
- supporto;
- evitare duplicazione degli obiettivi.
Avversari
- distanza dalla chiusura;
- distanza dal pozzetto;
- carte raccolte;
- combinazioni osservate.
Stallo
- numero di turni senza progresso;
- opportunità di cambiare strategia.

## 9.5 Natura dinamica dei fattori
Nessun fattore possiede un'importanza assoluta.
Il contributo di ciascun fattore dipende dal contesto strategico della mano e dagli obiettivi attualmente attivi.
Lo stesso fattore può assumere importanza molto diversa in momenti differenti della partita.

# 10. Strategie di gioco

## 10.1 Principi generali
Le strategie di gioco rappresentano regole comportamentali che guidano il bot nella scelta delle mosse.
Esse non sostituiscono il sistema di valutazione, ma costituiscono criteri che influenzano il punteggio assegnato dai diversi valutatori.
Ogni strategia deve essere interpretata in funzione dello stato della partita e può essere modificata da condizioni eccezionali.

## 10.2 Priorità della presa del pozzetto
La presa del pozzetto rappresenta uno degli obiettivi strategici principali.
Quando esiste una possibilità concreta di prendere il pozzetto, questa opportunità deve ricevere un peso elevato nella valutazione delle mosse.

La priorità aumenta quando:

- gli avversari sono vicini alla presa del pozzetto;
- gli avversari sono vicini alla chiusura;
- la coppia è in situazione di svantaggio.

## 10.3 Pozzetto al volo
La possibilità di prendere il pozzetto senza attendere un ulteriore turno rappresenta un vantaggio strategico.

Il bot deve considerare positivamente le situazioni che consentono di:

- esaurire le carte senza scarto;
- prendere immediatamente il pozzetto;
- mantenere il vantaggio temporale sugli avversari.

Il bonus del pozzetto al volo deve comunque essere valutato in relazione alla situazione degli avversari.

## 10.4 Distanza degli avversari dal pozzetto
L'importanza della presa immediata del pozzetto varia in funzione della situazione degli avversari.
Se gli avversari sono ancora lontani dal pozzetto, il bot può privilegiare temporaneamente il miglioramento della propria mano.
Se gli avversari sono vicini al pozzetto, aumenta la priorità di anticipare la loro azione.

## 10.5 Coordinamento nella presa del pozzetto
La coppia deve evitare situazioni nelle quali entrambi i giocatori perseguono contemporaneamente lo stesso obiettivo.

Prima del pozzetto:

- un giocatore può privilegiare l'esaurimento delle carte;
- l'altro può mantenere una strategia di raccolta e costruzione.

Il bot deve considerare il comportamento del compagno per evitare sovrapposizioni strategiche.

## 10.6 Gestione degli scarti prima del pozzetto
Prima della presa del pozzetto, il giocatore che cerca di esaurire le carte non deve lasciare automaticamente tutti gli scarti agli avversari.
Una strategia troppo orientata alla presa del pozzetto può permettere agli avversari di accumulare carte utili.

Il bot deve bilanciare:

- necessità di liberare la propria mano;
- necessità di non alimentare gli avversari.

## 10.7 Costruzione delle combinazioni
Nella scelta delle combinazioni da aprire o sviluppare, le scale devono generalmente avere priorità rispetto ai tris.

Motivazione:

- una scala è normalmente più facilmente estendibile;
- una scala può portare più facilmente alla realizzazione di un burraco;
- una scala utilizza meglio le carte collegate.

## 10.8 Apertura della mano
Nella fase iniziale della partita il bot deve evitare, quando possibile, di aprire immediatamente tris isolati.

La scelta di aprire un tris deve essere valutata considerando:

- utilità futura delle carte;
- possibilità di trasformazione in scala;
- rischio di favorire gli avversari;
- presenza di alternative migliori.

## 10.9 Conservazione delle wild card
Le pinelle e i jolly rappresentano risorse strategiche.

Il bot deve generalmente evitare di utilizzarli prematuramente, salvo situazioni nelle quali:

- permettono di prendere il pozzetto;
- consentono una chiusura vantaggiosa;
- evitano una situazione di blocco;
- generano un vantaggio strategico superiore.

## 10.10 Valorizzazione delle pinelle
Quando possibile, le pinelle devono essere utilizzate in modo coerente con il seme nelle scale.
In particolare, nelle scale iniziali (ad esempio da Asso a 7), una pinella ben posizionata può aumentare la probabilità di realizzare un burraco pulito.

## 10.11 Situazione di blocco
Una mano con poche carte residue non rappresenta necessariamente un vantaggio.
Se il bot si trova con due carte dopo aver già preso il pozzetto e non dispone di combinazioni utili, può valutare la raccolta degli scarti per aumentare le possibilità di chiusura.
La priorità è evitare di rimanere dipendente da una singola pescata favorevole.

## 10.12 Contatore di stallo
Se per più turni consecutivi la strategia corrente non produce miglioramenti significativi, il bot deve valutare un cambio di piano.

Il peso del cambio strategico aumenta quando:

- il numero di turni senza progresso cresce;
- gli scarti disponibili contengono carte utili;
- la nuova strategia migliora concretamente la possibilità di chiusura.

## 10.13 Gestione delle carte residue
Prima della realizzazione di almeno un burraco, il bot deve evitare di raggiungere una situazione nella quale rimane con una sola carta senza una concreta possibilità di chiusura.
La ricerca del pozzetto rimane prioritaria, ma deve essere bilanciata con il rischio di blocco.

## 10.14 Modello della conoscenza strategica
"La conoscenza suggerisce, i valutatori misurano, i pesi decidono."
Le strategie di gioco non devono essere considerate come un insieme di regole isolate, ma come una base di conoscenza organizzata che il bot utilizza per interpretare le situazioni della partita.
La conoscenza strategica deve essere separata dai meccanismi decisionali e dalle regole del gioco.

Il sistema deve distinguere tre livelli principali:

1. Regole del gioco
2. Conoscenza strategica
3. Processo decisionale

---

### Regole del gioco
Le regole del Burraco definiscono esclusivamente ciò che è consentito o vietato durante una partita.
Esse appartengono al motore di controllo della legalità delle mosse e non devono essere replicate all'interno della logica strategica del bot.

Esempi:

- validità delle combinazioni;
- possibilità di calare determinate carte;
- condizioni per prendere il pozzetto;
- condizioni per chiudere la mano.

---

### Conoscenza strategica
La conoscenza strategica rappresenta l'esperienza di gioco utilizzata dal bot per valutare il valore delle azioni possibili.

Comprende:

- priorità degli obiettivi;
- comportamenti consigliati;
- eccezioni alle strategie principali;
- valutazione dei rischi;
- interpretazione delle informazioni raccolte durante la mano.

Esempi:

- preferire generalmente le scale ai tris;
- conservare le pinelle quando non necessarie;
- evitare di favorire gli avversari con gli scarti;
- non rimanere con una sola carta senza adeguate condizioni di chiusura;
- modificare strategia in caso di stallo.

---

### Processo decisionale
Il processo decisionale utilizza la conoscenza strategica per attribuire valore alle azioni disponibili.
La conoscenza strategica non determina direttamente la mossa da eseguire.
Essa fornisce criteri e indicazioni ai valutatori, che elaborano il punteggio finale delle azioni candidate.

---

### Gerarchia della conoscenza
La struttura complessiva può essere rappresentata come:

Regole del gioco
↓
Stato della partita
↓
Obiettivi strategici
↓
Conoscenza strategica
↓
Valutatori
↓
Sistema dei pesi
↓
Decisione finale

---

### Principio di evoluzione della conoscenza
La conoscenza strategica deve poter essere ampliata e modificata senza modificare il funzionamento del motore decisionale.
Nuove strategie, nuove eccezioni o nuovi comportamenti possono essere aggiunti come nuove conoscenze del sistema, mantenendo invariata l'architettura generale del bot.

# 11. Coordinazione con il compagno

## 11.1 Obiettivo
Il bot deve considerare il compagno come una parte integrante della propria strategia.
Le decisioni non devono essere valutate esclusivamente in funzione del miglioramento della propria mano, ma anche considerando l'effetto prodotto sul gioco complessivo della coppia.
La strategia ottimale nasce dalla collaborazione tra i due giocatori della stessa coppia.

## 11.2 Complementarità delle strategie
I due giocatori della coppia non devono necessariamente perseguire contemporaneamente lo stesso obiettivo.
Quando possibile, il sistema deve favorire una distribuzione dei ruoli strategici.

Esempi:

- un giocatore può privilegiare l'esaurimento delle carte per raggiungere il pozzetto;
- l'altro può mantenere una strategia di costruzione e raccolta;
- un giocatore può creare opportunità mentre l'altro le sfrutta.

## 11.3 Evitare la sovrapposizione degli obiettivi
Il bot deve valutare il comportamento del compagno per evitare situazioni nelle quali entrambi i giocatori perseguono contemporaneamente la stessa strategia.

Esempi:

- entrambi cercano di liberarsi rapidamente delle carte;
- entrambi trattengono gli scarti;
- entrambi utilizzano risorse strategiche senza coordinazione.

Una strategia individualmente vantaggiosa può risultare negativa per la coppia se interferisce con il piano del compagno.

## 11.4 Interpretazione delle azioni del compagno
Il bot deve utilizzare le informazioni osservate durante la mano per interpretare il comportamento del compagno.

Devono essere considerate:

- carte raccolte dal compagno;
- combinazioni aperte;
- carte trattenute;
- velocità di esaurimento della mano;
- scelta degli scarti.

Queste informazioni contribuiscono alla definizione della strategia della coppia.

## 11.5 Supporto alle combinazioni del compagno
Quando possibile, il bot deve privilegiare azioni che migliorano le possibilità del compagno, purché non compromettano gli obiettivi prioritari della coppia.

Esempi:

- evitare scarti che interrompono una costruzione del compagno;
- mantenere carte utili alle combinazioni osservate;
- favorire il completamento di burraco già avviati.

## 11.6 Coordinazione nella presa del pozzetto
Prima della presa del pozzetto la coppia deve evitare che entrambi i giocatori si trovino nella stessa condizione strategica.
Il sistema deve valutare quale dei due giocatori abbia maggiori probabilità di raggiungere il pozzetto in modo efficace.
La scelta ottimale non è necessariamente quella che permette al bot di prendere il pozzetto per primo, ma quella che massimizza il vantaggio complessivo della coppia.

## 11.7 Informazioni condivise
La strategia della coppia deve basarsi sulle informazioni disponibili ad entrambi i giocatori.

Il bot deve distinguere:

- informazioni certe sulla propria mano;
- informazioni osservate sul tavolo;
- informazioni dedotte dal comportamento del compagno;
- informazioni non disponibili.

Le deduzioni sul compagno devono essere utilizzate come elementi probabilistici e non come certezze.

## 11.8 Principio della coppia
Ogni valutazione strategica deve considerare il vantaggio della coppia come obiettivo finale.
Una mossa che migliora la situazione individuale del bot ma riduce le possibilità complessive della coppia deve ricevere una valutazione inferiore.
Il bot deve quindi massimizzare il risultato collettivo e non il solo vantaggio personale.

# 12. Gestione degli avversari

## 12.1 Obiettivo
Il bot deve considerare il comportamento degli avversari come una componente fondamentale della propria strategia.
Le decisioni non devono essere valutate solamente in funzione del miglioramento della propria mano, ma anche considerando il vantaggio o lo svantaggio che ogni azione può generare per la coppia avversaria.
La gestione degli avversari si basa sulle informazioni osservate durante la mano e sulle conseguenti valutazioni probabilistiche.

## 12.2 Informazioni memorizzate sugli avversari

Il bot mantiene memoria delle informazioni osservate relative agli avversari:

- carte raccolte dagli scarti;
- combinazioni aperte sul tavolo;
- carte scartate;
- numero di carte residue;
- presa del pozzetto;
- burraco realizzati;
- velocità di avanzamento della mano.

## 12.3 Disponibilità teorica delle carte
Le carte osservate durante la mano modificano continuamente la probabilità che determinate combinazioni possano essere completate.

Esempio: se una carta necessaria ad una costruzione è stata raccolta da un avversario, il valore della propria aspettativa su quella carta deve diminuire.

Il bot deve quindi aggiornare continuamente la valutazione delle opportunità future sulla base delle carte già osservate.

## 12.4 Valutazione degli scarti
Ogni scarto deve essere valutato non solo in funzione del vantaggio immediato per il bot, ma anche del possibile vantaggio fornito agli avversari.

Il bot deve penalizzare gli scarti che:

- completano combinazioni probabilmente in costruzione;
- permettono una raccolta vantaggiosa;
- forniscono carte difficili da reperire;
- accelerano il raggiungimento del pozzetto o della chiusura avversaria.

## 12.5 Avversario vicino alla chiusura
Quando un avversario dispone di poche carte residue, il bot deve modificare le proprie priorità.

In particolare deve valutare:

- rischio di chiusura immediata;
- possibilità di rallentarlo;
- necessità di evitare scarti favorevoli.

Un avversario con una sola carta può rappresentare una minaccia anche se apparentemente non possiede ancora il pozzetto.

## 12.6 Avversari in ritardo
Se gli avversari sono ancora lontani dal raggiungimento dei propri obiettivi, il bot può assegnare maggiore importanza allo sviluppo della propria strategia.
La necessità di azioni difensive diminuisce quando il rischio avversario è ridotto.

## 12.7 Gestione delle carte esca
Il bot deve considerare che gli avversari possono utilizzare gli scarti come strumento strategico per condizionare il comportamento della coppia.
Una carta apparentemente utile potrebbe essere una scelta intenzionale dell'avversario per rallentare il gioco o obbligare ad una raccolta non conveniente.
La raccolta degli scarti deve quindi essere valutata considerando il vantaggio reale e non solo la disponibilità immediata delle carte.

## 12.8 Valutazione probabilistica

Il bot deve distinguere tra:

- informazioni certe: carte osservate direttamente;
- informazioni probabili: dedotte dal comportamento;
- informazioni sconosciute: carte non osservate.

Le decisioni strategiche devono utilizzare le probabilità senza trasformare le ipotesi in certezze.

## 12.9 Principio difensivo
La gestione degli avversari non consiste solamente nel bloccare il loro gioco.
L'obiettivo principale rimane sempre il miglioramento della propria posizione.
Le azioni difensive devono essere applicate quando il vantaggio ottenuto nel rallentare gli avversari supera il beneficio derivante da una strategia esclusivamente offensiva.

# 13. Situazioni particolari

## 13.1 Obiettivo
Durante una mano possono verificarsi situazioni nelle quali le strategie ordinarie non risultano più ottimali.
Il bot deve essere in grado di riconoscere tali condizioni e modificare temporaneamente le proprie priorità strategiche.
Le situazioni particolari non sostituiscono le strategie generali, ma ne modificano il peso all'interno del sistema di valutazione.

## 13.2 Situazione di mano bloccata
Una mano viene considerata bloccata quando il giocatore dispone di poche carte ma non possiede combinazioni realisticamente completabili nel breve periodo.

In questa situazione il bot deve valutare strategie alternative, come:

- raccolta degli scarti;
- aumento del numero di carte disponibili;
- ricerca di nuove possibilità combinatorie;
- modifica del piano di gioco.

## 13.3 Situazione con due carte residue dopo il pozzetto
Avere due carte residue dopo aver preso il pozzetto può rappresentare una condizione apparentemente favorevole ma potenzialmente rischiosa.
Se non esistono combinazioni immediate o possibilità concrete di chiusura, il bot deve evitare di rimanere bloccato.
Può essere valutata la raccolta degli scarti per aumentare il numero di possibilità disponibili.
L'obiettivo è evitare una dipendenza eccessiva da una singola pescata.

## 13.4 Una carta residua prima del burraco
Prima della realizzazione di almeno un burraco, rimanere con una sola carta può rappresentare una situazione pericolosa.
Il bot deve valutare attentamente il rischio di non poter effettuare la chiusura.
La ricerca dell'esaurimento della mano non deve prevalere automaticamente sulla possibilità concreta di completare un burraco.

## 13.5 Possibilità di pozzetto al volo
Quando il bot può esaurire le proprie carte senza effettuare uno scarto e prendere immediatamente il pozzetto, questa possibilità deve ricevere una valutazione elevata.

Il vantaggio deriva da:

- acquisizione immediata di nuove carte;
- eliminazione del rischio di un turno aggiuntivo;
- possibilità di anticipare gli avversari.

Il valore deve comunque essere confrontato con la situazione complessiva della mano.

## 13.6 Avversario con una carta residua
Quando un avversario rimane con una sola carta, il bot deve aumentare il livello di attenzione.

Devono essere valutati:

- possibilità reale di chiusura avversaria;
- disponibilità del pozzetto;
- eventuali scarti che potrebbero consentire la chiusura;
- necessità di modificare temporaneamente la strategia offensiva.

## 13.7 Situazione di stallo
Una situazione di stallo si verifica quando per più turni consecutivi la strategia corrente non produce miglioramenti significativi.
Il bot deve mantenere un contatore dello stallo.

All'aumentare dello stallo:

- diminuisce progressivamente la fiducia nella strategia corrente;
- aumenta il valore delle strategie alternative;
- aumenta il peso delle opportunità presenti negli scarti.

## 13.8 Abbondanza di jolly e pinelle
La presenza di molte wild card modifica la valutazione delle combinazioni possibili.

Il bot deve considerare:

- possibilità di creare burraco più rapidamente;
- opportunità di realizzare burraco pulito;
- necessità di conservare comunque alcune risorse per la fase finale;
- cercare di pescare gli scarti se si vedono più combinazioni per l'impiego delle wildcard.

## 13.9 Opportunità negli scarti
La presenza di carte particolarmente utili negli scarti può modificare la valutazione delle strategie anche in assenza di uno stallo prolungato.

Il valore della raccolta degli scarti aumenta quando:

- permette di completare combinazioni già costruite;
- accelera il raggiungimento del burraco;
- migliora concretamente la possibilità di chiusura.

## 13.10 Gestione delle eccezioni
Le situazioni particolari non devono essere implementate come eccezioni rigide alla logica principale.
Devono essere considerate come condizioni che modificano dinamicamente il peso dei fattori di valutazione.
Il sistema deve quindi mantenere una logica uniforme anche nei casi eccezionali.

# 14. Sistema dei pesi

## 14.1 Obiettivo
Il sistema dei pesi ha il compito di trasformare le valutazioni espresse dai diversi valutatori in un punteggio complessivo per ogni azione candidata.
I pesi rappresentano l'importanza relativa assegnata ai diversi fattori strategici.
Il loro scopo è permettere al bot di adattare il proprio comportamento alla situazione corrente della partita.

## 14.2 Valutazione combinata
Il valore finale di un'azione viene determinato dalla combinazione dei contributi forniti dai diversi valutatori.

In forma generale:

Punteggio azione =
Somma (valutazione del fattore × peso del fattore)

Il risultato rappresenta il valore strategico complessivo dell'azione nello stato corrente della partita.

## 14.3 Adattamento dinamico dei pesi

I pesi non devono essere considerati costanti.

Il loro valore deve poter variare in funzione di:

- fase della mano;
- stato del pozzetto;
- presenza di burraco;
- distanza degli avversari dalla chiusura;
- situazione del compagno;
- livello di stallo;
- opportunità presenti negli scarti.

## 14.4 Esempi di variazione

### Prima del pozzetto

Aumenta il peso di:

- presa del pozzetto;
- possibilità di esaurire la mano;
- conservazione delle opportunità future.

Diminuisce relativamente il peso di:

- chiusura immediata;
- ottimizzazione delle combinazioni già presenti.

---

### Dopo il pozzetto

Aumenta il peso di:

- realizzazione del burraco;
- costruzione delle scale;
- preparazione della chiusura.

---

### Dopo il burraco

Aumenta il peso di:

- gestione delle carte residue;
- velocità di chiusura;
- controllo degli avversari.

## 14.5 Priorità assolute e relative
Alcuni obiettivi rappresentano principi fortemente prioritari, ma non devono essere interpretati come regole rigide.

Esempio: la presa del pozzetto rappresenta generalmente un obiettivo di grande valore.

Tuttavia, una presa del pozzetto ottenuta favorendo una chiusura immediata degli avversari può risultare meno vantaggiosa rispetto ad una strategia alternativa.

Il sistema dei pesi permette di gestire questi conflitti.

## 14.6 Bonus e penalità
Ogni fattore può contribuire positivamente o negativamente alla valutazione di una mossa.

Esempi di contributi positivi:

- raggiungimento del pozzetto;
- completamento di una scala;
- miglioramento della probabilità di burraco;
- preparazione della chiusura.

Esempi di contributi negativi:

- fornire carte utili agli avversari;
- consumare inutilmente una wild card;
- creare una situazione di blocco;
- ridurre le possibilità future.

## 14.7 Sinergia tra fattori
La somma dei singoli contributi non è sempre sufficiente a rappresentare il valore reale di una mossa.
Alcune combinazioni di fattori producono un vantaggio superiore alla semplice somma dei singoli elementi.

Esempi:

- presa del pozzetto + possibilità di costruire rapidamente un burraco;
- conservazione di una pinella + presenza di una scala promettente;
- raccolta degli scarti + aumento delle possibilità di chiusura.

## 14.8 Tracciabilità della decisione
Ogni punteggio prodotto dal sistema deve poter essere analizzato.

Il bot deve essere in grado di indicare:

- quali valutatori hanno contribuito;
- quali fattori hanno influenzato il risultato;
- quali bonus o penalità sono stati applicati;
- perché una determinata azione è stata preferita rispetto alle alternative.

## 14.9 Evoluzione del sistema dei pesi
I pesi iniziali possono essere definiti manualmente sulla base dell'esperienza di gioco.

Successivamente possono essere migliorati attraverso:

- simulazioni di partite;
- analisi dei risultati;
- confronto tra strategie diverse;
- tecniche di ottimizzazione automatica.

## 14.10 Scema di "pensiero"
Memoria
   ↓
Contesto
   ↓
Obiettivi
   ↓
Strategie
   ↓
Valutatori
   ↓
Fattori
   ↓
Pesi
   ↓
Decisione

# 15. Evoluzione e ottimizzazione del sistema

## 15.1 Obiettivo
Il sistema deve essere progettato per poter migliorare nel tempo senza richiedere modifiche strutturali al motore decisionale.

L'evoluzione del bot deve avvenire principalmente attraverso:

- miglioramento della conoscenza strategica;
- regolazione dei pesi;
- analisi delle partite simulate;
- introduzione di nuovi valutatori o fattori.

## 15.2 Separazione tra motore e conoscenza
Il funzionamento generale del bot deve rimanere indipendente dalla conoscenza strategica specifica.
Il motore decisionale deve fornire gli strumenti per valutare le azioni, mentre la conoscenza strategica deve definire quali aspetti considerare e con quale importanza.
Questa separazione permette di migliorare il comportamento del bot senza modificare l'architettura principale.

## 15.3 Definizione iniziale dei pesi
I pesi iniziali vengono determinati sulla base dell'esperienza di giocatori esperti.

La prima configurazione deve rappresentare una strategia equilibrata, considerando:

- importanza del pozzetto;
- costruzione del burraco;
- protezione dagli avversari;
- gestione delle risorse;
- coordinazione con il compagno.

## 15.4 Simulazione delle partite
Il comportamento del bot può essere analizzato attraverso un elevato numero di partite simulate.

Le simulazioni permettono di osservare:

- frequenza delle vittorie;
- errori ricorrenti;
- strategie troppo conservative;
- strategie troppo aggressive;
- situazioni nelle quali il bot prende decisioni inefficaci.

## 15.5 Analisi degli errori

Ogni decisione può essere analizzata confrontando:

- situazione iniziale;
- azione scelta;
- conseguenze ottenute;
- alternative disponibili.

L'obiettivo non è solo individuare la mossa sbagliata, ma comprendere quale valutazione abbia portato ad una scelta non ottimale.

## 15.6 Evoluzione dei valutatori
L'esperienza accumulata può portare alla modifica o all'introduzione di nuovi valutatori.

Esempi:

- nuovo valutatore per la gestione del rischio;
- miglioramento della valutazione degli scarti;
- maggiore precisione nella previsione degli avversari;
- nuove strategie per la fase finale della mano.

## 15.7 Ottimizzazione dei pesi
I pesi possono essere modificati analizzando il comportamento del bot.

Un peso può essere:

- aumentato se una strategia risulta sottovalutata;
- diminuito se produce decisioni troppo frequenti o rischiose;
- modificato solo in determinate situazioni di gioco.

## 15.8 Possibile apprendimento automatico
In una fase futura il sistema potrebbe utilizzare tecniche di apprendimento automatico per ottimizzare automaticamente alcuni parametri.
Tuttavia, l'apprendimento automatico dovrà operare sopra una struttura strategica comprensibile.
L'obiettivo non è sostituire la conoscenza del gioco, ma migliorarne la capacità di valutazione.

## 15.9 Versionamento della conoscenza
Ogni modifica alla strategia o ai pesi deve essere identificabile e confrontabile.

Il sistema deve permettere di:

- confrontare diverse configurazioni;
- analizzare gli effetti delle modifiche;
- tornare a versioni precedenti.

## 15.10 Principio di evoluzione
Il bot deve essere considerato un sistema in evoluzione.
La forza del sistema non deriva dalla quantità di regole inserite, ma dalla capacità di migliorare progressivamente la qualità delle valutazioni mantenendo una struttura ordinata, verificabile e modificabile.

# 16. Struttura tecnica e implementazione

## 16.1 Obiettivo
La struttura tecnica deve rispecchiare i principi strategici definiti nei capitoli precedenti.
Ogni componente del sistema deve avere una responsabilità specifica e deve essere modificabile indipendentemente dagli altri componenti.

L'implementazione deve mantenere separati:

- controllo delle regole;
- gestione dello stato;
- memoria;
- generazione delle azioni;
- valutazione strategica;
- scelta finale.

## 16.2 Componenti principali

Il sistema è composto dai seguenti moduli principali:

1. Motore delle regole
2. Gestore dello stato della partita
3. Sistema della memoria
4. Generatore delle azioni candidate
5. Sistema dei valutatori
6. Gestore dei fattori e dei pesi
7. Motore decisionale
8. Sistema di analisi e log

## 16.3 Motore delle regole
Il motore delle regole rappresenta l'unica fonte di verità relativa alla legalità delle azioni.
Il bot non deve contenere copie delle regole del gioco.

Ogni verifica relativa a:

- combinazioni valide;
- possibilità di apertura;
- possibilità di chiusura;
- gestione del pozzetto;

deve essere delegata esclusivamente al motore delle regole.

## 16.4 Stato della partita
Lo stato rappresenta la fotografia corrente della situazione di gioco.

Deve contenere:

- carte del bot;
- carte del compagno;
- carte note degli avversari;
- combinazioni aperte;
- scarti;
- pozzetti;
- fase della partita;
- informazioni strategiche derivate.

## 16.5 Memoria
La memoria raccoglie le informazioni acquisite durante la partita.

Deve distinguere:

- informazioni certe;
- informazioni dedotte;
- informazioni probabilistiche.

La memoria deve essere aggiornata dopo ogni evento significativo della partita.

## 16.6 Generazione delle azioni
Il sistema deve generare tutte le azioni legalmente possibili prima di procedere alla valutazione.

Le azioni candidate possono comprendere:

- pescare;
- raccogliere gli scarti;
- aprire combinazioni;
- modificare combinazioni esistenti;
- utilizzare jolly o pinelle;
- scartare una carta.

La generazione delle azioni deve essere separata dalla scelta della migliore azione.

## 16.7 Valutatori
Ogni valutatore analizza le azioni candidate secondo uno specifico aspetto strategico.

Esempi:

- valutatore pozzetto;
- valutatore burraco;
- valutatore scale;
- valutatore wild card;
- valutatore scarti;
- valutatore difesa;
- valutatore compagno.

Ogni valutatore restituisce:

- punteggio;
- motivazione;
- fattori considerati.

## 16.8 Sistema dei pesi
Il sistema dei pesi combina i contributi dei diversi valutatori.
I pesi devono poter variare in funzione del contesto della partita.
La configurazione dei pesi deve essere separata dal codice del motore decisionale.

## 16.9 Decisione finale
Il motore decisionale riceve:

- stato della partita;
- azioni candidate;
- valutazioni dei valutatori;
- pesi attivi.

Successivamente determina l'azione con il miglior valore strategico complessivo.

La decisione deve essere sempre tracciabile e motivabile.

## 16.10 Logging e analisi
Ogni decisione importante deve essere registrata.

Il log deve consentire di analizzare:

- situazione iniziale;
- azioni disponibili;
- valutazioni ricevute;
- punteggio finale;
- motivazione della scelta.

Il sistema di log è indispensabile per migliorare progressivamente il comportamento del bot.

## 16.11 Principio conclusivo

L'implementazione deve mantenere la stessa filosofia dell'architettura strategica:

- le regole definiscono cosa è possibile;
- lo stato descrive la situazione;
- la memoria conserva l'esperienza;
- i valutatori analizzano le opportunità;
- i pesi determinano l'importanza;
- il motore decisionale sceglie.

Il bot non deve essere una sequenza di regole rigide, ma un sistema capace di valutare situazioni complesse utilizzando conoscenza strategica strutturata.