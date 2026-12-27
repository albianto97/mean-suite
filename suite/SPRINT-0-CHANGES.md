# Sprint 0 — Stabilizzazione

Data verifica: 1 settembre 2026.

## Obiettivo

Rendere il progetto installabile e verificabile, allineare il codice alla politica “registrazione pubblica con moduli privati” e separare ciò che funziona oggi dagli obiettivi ancora da implementare.

## Correzioni incluse

### Accesso ai dati

- Creati scope riutilizzabili per proprietà e condivisione di Frigo, Spese, Valigia e Regali.
- Eliminato il bypass con cui l’amministratore poteva leggere automaticamente tutti i dati privati Frigo e Valigia.
- Applicati gli scope a ricerca globale, calendario, smart dashboard, assistente, notifiche automatiche e backup.
- Limitato il feed attività alle azioni dell’utente autenticato.
- Corretto l’import Frigo: ogni prodotto importato riceve proprietario, autore e visibilità privata.
- Il backup Frigo esporta i prodotti posseduti; non incorpora copie di elementi ricevuti in condivisione.

### Coerenza dei modelli

- Ricerca Spese corretta sui campi reali `description` e `notes`, con categoria derivata dalla legenda.
- Ricerca e assistente Ping Pong corretti su `username` e `singleRating`.
- Ricerca, calendario e dashboard Valigia corretti sui campi annidati in `answers`.
- Rimosso dal calendario il tentativo di leggere date inesistenti dalle serate Sanremo.
- Corretti nomi di collection e campi degli indici applicativi.
- Uniformato il database predefinito a `albi_hub`; il log di connessione mostra ora il database effettivo.

### Sessione frontend

- Implementato il rinnovo automatico dell’access token su risposta `401`.
- Le richieste concorrenti condividono un solo refresh in corso.
- La richiesta originale viene ritentata con il nuovo token; in caso di refresh fallito la sessione viene rimossa.

### Dipendenze e sicurezza

- Aggiornato il frontend da Angular 19 ad Angular 20.
- Aggiornati Express, Mongoose, bcrypt, Multer, Morgan, node-cron e le dipendenze Socket.IO del backend.
- Aggiornati jsPDF e il relativo plugin tabelle.
- Sostituito il vecchio pacchetto `xlsx` con librerie browser dedicate per lettura e scrittura `.xlsx`.
- Gli audit delle dipendenze di produzione risultano senza vulnerabilità note alla data della verifica.

### Installazione e test

- Riallineato `backend/package-lock.json` con `package.json`.
- Aggiunti `npm run check:syntax`, `npm test` e `npm run verify` al backend.
- Aggiunti test sugli scope dati, sui permessi modulo/ruolo e sui servizi Spese.
- Aggiunto uno smoke test HTTP del bootstrap Express e degli endpoint pubblici di base.
- Rimossa una dichiarazione duplicata dell’indice della legenda Spese.

## Politica di prodotto fissata

- Registrazione account: pubblica.
- Moduli: non accessibili finché non vengono assegnati.
- Dati personali: proprietà e condivisione verificate a livello di query, anche per gli amministratori.
- Funzioni non complete: documentate come obiettivi, non presentate come già disponibili.

## Fuori dallo Sprint 0

- OCR reale delle ricevute Spese.
- PWA completa, service worker operativo e strategia offline.
- Recupero password self-service via email.
- Migrazioni automatiche per eventuali dati legacy con campi precedenti.
- Suite end-to-end e test di integrazione con MongoDB.
- Hardening di produzione completo, monitoraggio e procedure operative di backup/ripristino.

## Comandi di controllo

```bash
cd backend
npm ci
npm run verify
```

```bash
cd apps/hub-frontend
npm ci
npm run build -- --configuration production
```

Gli esiti dell’ultima esecuzione sono riportati in `VERIFICA-SPRINT-0.md`.
