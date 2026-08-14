# Shuffle Empirico Pesato — Specifica

## Obiettivo
Sostituire lo shuffle Fisher-Yates puramente uniforme con un algoritmo che
simula un riffle shuffle reale, usando distribuzioni di probabilità osservate
empiricamente (mescolando mazzi fisici a mano e registrando i risultati),
invece di casualità uniforme.

File di implementazione: `shuffle.ts`

## Stato del mazzo di partenza (nuovo tavolo)
- 108 carte: due mazzi da 54 (13×4 semi + 2 jolly ciascuno)
- Ordine "come da nuovo incellofanato": Asso→Re per seme, poi i due jolly in
  fondo (uno stampato rosso, uno stampato nero)
- Ogni carta ha due attributi indipendenti:
  - `dorso`: `'rosso'` | `'blu'` — indica il mazzo di appartenenza (mazzo 1 = rosso, mazzo 2 = blu)
  - `colore`: `'rosso'` | `'nero'` — colore di stampa (Cuori/Quadri = rosso,
    Fiori/Picche = nero; ridondante col seme ma comodo per i jolly, che non
    hanno un seme reale)
- Per mazzo da 54: 27 carte rosse, 27 nere (contando i due jolly, uno per colore)

## Meccanismo dello shuffle (riffle shuffle pesato) — AGGIORNATO 9 agosto 2026

### 1. Taglio iniziale
Il mazzo viene tagliato in due mucchi (sopra/sotto). Il punto di taglio non è
uniforme, ma pescato da una tabella di frequenze osservate empiricamente. Il
valore della tabella rappresenta le carte del mucchio **SOTTO**.

### 2. Intreccio a gruppetti alternati
Si alterna tra i due mucchi. La dimensione del gruppetto dipende dalla
**posizione nella sequenza di quel singolo riffle**:

- **Primo gruppetto** del riffle → tabella `gruppettoInizio`
- **Gruppetti intermedi** (né primo né ultimo) → tabella `gruppettoCentro`
- **Ultimo gruppetto** (quando il mucchio opposto è già esaurito) → tabella
  `gruppettoFine`

Se il valore estratto eccede le carte rimanenti nel mucchio attivo, il
gruppetto si chiude con tutta la rimanenza (non si scarta l'estrazione).

Quando un mucchio si esaurisce del tutto, l'altro mucchio (se ha ancora
carte) viene versato tutto insieme nel risultato.

### 3. Tabelle di frequenza — consumo senza reinserimento (IMPORTANTE)
A differenza della prima versione, le tabelle **si consumano** durante un
riffle: ogni pescata rimuove quel valore dal pool (niente reinserimento).
Quando il pool è esaurito, si **ricarica automaticamente** da capo
(rimescolato). Questo è implementato dalla classe `PoolConsumabile`. Ogni
`riffleUnico()` crea pool freschi per inizio/centro/fine, che vivono solo per
la durata di quel singolo riffle.

`estraiValorePesato()` resta disponibile per estrazioni "una tantum" non
consumabili (taglio iniziale, numero di riffle), che non hanno bisogno di
stato persistente.

### 4. Numero di riffle
Il riffle shuffle completo si ripete N volte in sequenza (N pescato da
`numeroRiffle`, centrato su 6-7).

## ✅ DATI REALI (aggiornato 9 agosto 2026)
I dati empirici sono stati trascritti dal PDF (CamScanner 09-08-2026) e
verificati numero per numero — tutti i 7 esperimenti tornano esattamente a
108 carte. Vedi `elabora-dati.ts` per la ricostruzione completa e la
verifica di coerenza. Le tabelle finali sono in `CONFIG_DEFAULT` dentro
`shuffle.ts`:

- `taglioIniziale`: 5 valori osservati (44, 46, 49, 51, 52) — 49 è il più
  frequente (3 esperimenti su 7)
- `gruppettoInizio`: valori dal primo gruppetto di ciascun esperimento
  (2, 3, 6, 8, 9, 12, 18)
- `gruppettoCentro`: 255 valori totali dai gruppetti intermedi di tutti gli
  esperimenti — 1 e 2 sono i più frequenti (79 occorrenze ciascuno)
- `gruppettoFine`: valori dall'ultimo gruppetto di ciascun esperimento
  (2, 3, 4, 5, 9, 14 — con 14 che compare 2 volte)
- `numeroRiffle`: placeholder ancora in uso (6 e 7 come valori centrali) —
  **non ancora basato su dati empirici reali**, da raccogliere se si vuole
  affinare anche questo aspetto

### 5. Partenza sopra/sotto — probabilità empirica (corretto 9 agosto 2026)
Il mucchio da cui parte il **primo gruppetto** di ogni riffle non è scelto
con probabilità 50/50, ma rispetta il dato osservato: **5 esperimenti su 7**
partivano da SOPRA, **2 su 7** da SOTTO. Il campo `probabilitaPartenzaSopra`
in `ConfigShuffle` (attualmente 5/7) codifica questo peso.

## Convenzione di lettura dei dati grezzi (per riferimento futuro)
- Nel PDF, le colonne sono sempre nell'ordine **SOTTO (sinistra) poi SOPRA
  (destra)**, indipendentemente da come sono etichettate a mano
- Le due colonne di ogni esperimento si leggono **riga per riga, alternando
  SOPRA/SOTTO** per ricostruire la sequenza reale del riffle
- Il primo gruppetto della sequenza viene da **SOPRA**, TRANNE quando il
  primo valore della colonna SOPRA è una riga/trattino: in quel caso il primo
  gruppetto viene da **SOTTO** (accaduto in 2 degli 7 esperimenti)
- Il valore di taglio registrato è quello della colonna **SOTTO**

## Shuffle nelle mani successive (NON ancora implementato)
Importante per il prossimo step: lo shuffle "mazzo nuovo incellofanato" si usa
**solo alla prima mano di un tavolo**. Per le mani successive nella stessa
partita, il mazzo da mescolare si ricostruisce raccogliendo le carte in questo
ordine di stack (dal fondo verso la cima):
1. Mazzo residuo + monte scarti (inclusa l'ultima carta servita per chiudere
   la mano precedente)
2. Sopra: le carte rimaste in mano ai giocatori (quelle che "pagano" il
   controvalore)
3. Sopra ancora: le combinazioni calate a terra, raccolte per giocatore e
   impilate in ordine

Questo stack ricostruito passa poi a `shuffleEmpirico()` come mazzo di
partenza, esattamente come si farebbe col mazzo nuovo. Da implementare quando
arriveremo alla logica di fine mano.

## Non ancora deciso / da chiarire in futuro
- Taglio del mazzo **da parte dell'utente** dopo lo shuffle (diverso dal
  taglio interno del riffle) — funzione da verificare se esiste già in
  boardgame.io o va costruita come mossa custom
- Come integrare `shuffleEmpirico()` nel `setup()` di `game.ts` (prossimo step
  concreto quando si riprende)
