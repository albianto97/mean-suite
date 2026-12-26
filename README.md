# ALBI Hub
Per la nuova home, i moduli e la pubblicazione consulta [INIZIA-QUI.md](INIZIA-QUI.md).

Monorepo MEAN composto da frontend Angular, API Node/Express e database MongoDB. L’applicativo usa una registrazione pubblica; ogni nuovo account nasce senza moduli assegnati e può entrare soltanto nei moduli autorizzati dall’amministratore.

## Moduli

- Frigo
- Regali
- Spese
- Ping Pong
- Sanremo
- Valigia

## Requisiti

- Node.js 22 LTS (Node 20.19 o superiore)
- npm
- MongoDB 7 locale oppure MongoDB Atlas

## Avvio rapido

Avvia MongoDB, per esempio con Docker:

```bash
docker run -d --name albi-mongo -p 27017:27017 mongo:7
```

Configura e avvia il backend:

```bash
cd backend
cp .env.example .env
npm ci
npm run dev:seed
```

In un secondo terminale avvia il frontend:

```bash
cd apps/hub-frontend
npm ci
npm start
```

- Frontend: `http://localhost:4200`
- Health check backend: `http://localhost:8080/health`
- Database predefinito: `albi_hub`

Le credenziali dell’amministratore iniziale sono definite in `backend/.env`. Modificare sempre la password di esempio prima di usare ambienti condivisi.

## Accesso e riservatezza

- `POST /api/auth/register` è pubblico.
- Un nuovo utente ha `allowedProjects: []`.
- L’amministratore assegna i moduli; l’assegnazione del modulo non annulla proprietà, condivisioni e ruoli delle singole risorse.
- Frigo, Spese e Valigia applicano gli scope personali anche nelle funzioni condivise come ricerca, calendario, dashboard, assistente, notifiche e backup.
- Il ruolo di amministratore della piattaforma non concede automaticamente la lettura dei contenuti privati Frigo o Valigia.

## Verifica

Backend:

```bash
cd backend
npm run verify
```

I controlli backend sono separabili:

```bash
npm run test:unit
npm run test:e2e
```

La prova end-to-end avvia un MongoDB 7.0.24 temporaneo, apre l'API su una porta locale casuale e collauda 69 richieste HTTP reali. Alla prima esecuzione `mongodb-memory-server` scarica il binario MongoDB (circa 82 MB), quindi richiede accesso alla rete; le esecuzioni successive riutilizzano la cache locale.

Frontend:

```bash
cd apps/hub-frontend
npm run build -- --configuration production
npm run test:e2e
```

Il test frontend avvia automaticamente Chromium headless, Angular, API e un MongoDB temporaneo. Richiede che `npm ci` sia stato eseguito sia in `backend` sia in `apps/hub-frontend`; non richiede Chrome installato nel sistema né `npx playwright install`.

Il riepilogo delle modifiche iniziali è in [SPRINT-0-CHANGES.md](SPRINT-0-CHANGES.md). Il collaudo con database reale è documentato in [SPRINT-1-E2E-REPORT.md](SPRINT-1-E2E-REPORT.md); quello dell'interfaccia desktop e mobile in [SPRINT-2-BROWSER-E2E-REPORT.md](SPRINT-2-BROWSER-E2E-REPORT.md). `README-stato-attuale.md` è conservato come documento storico e può contenere descrizioni superate.

## Stato del prodotto

Questo ZIP è una base stabilizzata e collaudata sia a livello API sia sui percorsi browser principali, non una dichiarazione che ogni funzione descritta nel PDF sia già completa. In particolare OCR delle spese, PWA/offline e recupero password autonomo restano obiettivi successivi. La suite browser copre il percorso trasversale principale e va estesa alle schermate avanzate man mano che vengono consolidate.
