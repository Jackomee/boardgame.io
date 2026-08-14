# Setup Ambiente di Sviluppo

## Hardware
MacBook con M1 Max, 32GB RAM unificata

## Stack
- VS Code
- Continue.dev (estensione AI coding assistant)
  - ⚠️ Nota: Continue è stata acquisita da Cursor a giugno 2026. Il repo
    open-source è ora read-only, v2.0.0 (19 giugno 2026) è la release finale
    dal team originale. Funziona comunque perfettamente con Ollama in locale,
    semplicemente non riceverà più nuovi aggiornamenti dal team Continue.
    Alternativa attiva se in futuro serve: Cline + Ollama.
- Ollama (per far girare i modelli in locale)
- pnpm, TypeScript, Node.js, React, Vite

## Modelli configurati
- **Qwen2.5-Coder 14B** — chat, agent, plan (ragionamento, generazione
  codice complessa, multi-file)
- **Qwen2.5-Coder 1.5B** — autocomplete inline (suggerimenti mentre scrivi,
  fuori dalle tre modalità principali, sempre attivo in background)

Nota: nella UI attuale di Continue, l'autocomplete NON compare come opzione
selezionabile tra le modalità Agent/Chat/Plan — è una pipeline separata,
configurata solo nel file di config, che parte automaticamente su ogni file
di codice aperto.

## File di configurazione
Percorso: `~/.continue/config.yaml`

Vedi `continue-config.yaml` in questo stesso progetto per la versione
completa già pronta all'uso, che include:
- Assegnazione modelli per ruolo (chat/edit/apply → 14B, autocomplete → 1.5B)
- Context providers attivi: `@file`, `@codebase`, `@currentFile`,
  `@terminal`, `@diff`, `@folder`, `@problems`, `@repo-map`
- Regole persistenti iniettate automaticamente nel system prompt (stack del
  progetto, convenzioni tipizzazione, avviso di non toccare la logica di
  shuffle senza motivo)
- Telemetria disattivata

## Come verificare che tutto funzioni
1. `ollama list` — deve mostrare sia `qwen2.5-coder:14b` che
   `qwen2.5-coder:1.5b`
2. Aprire un file `.ts`, scrivere l'inizio di una funzione e fermarsi: deve
   apparire un suggerimento grigio/corsivo (autocomplete via 1.5B)
3. Aprire il pannello Continue, modalità Chat, verificare che il modello
   selezionato sia Qwen2.5-Coder 14B e che risponda a una domanda sul
   progetto

## Stato: ✅ Setup verificato e funzionante (9 agosto 2026)
Sia l'autocomplete inline che la chat con il 14B sono stati testati e
confermati operativi.
