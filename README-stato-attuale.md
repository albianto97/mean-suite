# README — Stato attuale del progetto

## Cos'è
Monorepo MEAN con:
- backend Node.js + Express
- MongoDB unico (`main_project`)
- frontend Angular standalone
- login unico
- admin centralizzato
- sotto-progetti separati per route e per collezioni Mongo prefissate

## Progetti previsti
- Sanremo
- Regali
- Spese
- Pingpong

## Struttura generale

### Backend
- `backend/src/config`
  - env
  - db
- `backend/src/modules/shared`
  - auth
  - admin users
  - model User
- `backend/src/modules/projects`
  - factory per collezioni prefissate
- `backend/src/socket.js`
  - socket.io con auth JWT

### Frontend
- `apps/hub-frontend`
- pagine:
  - login
  - register
  - hub
  - admin utenti
- layout dedicato per ogni progetto
- navbar dedicata per ogni progetto
- toast riutilizzabile
- guard auth
- guard progetto
- socket service

## Funzionalità già presenti

### Backend
- `POST /api/auth/register`
  - crea un utente standard
  - `allowedProjects` inizialmente vuoto
- `POST /api/auth/login`
  - ritorna access token + user
- `POST /api/auth/logout`
- `POST /api/auth/refresh`
- `GET /api/auth/me`
- `GET /api/projects`
  - restituisce le chiavi progetto da env
- `GET /api/admin/users`
  - solo admin
- `PATCH /api/admin/users/:id/projects`
  - solo admin
  - assegna progetti
- `PATCH /api/admin/users/:id/role`
  - solo admin
- `GET /api/:projectKey/ping`
  - route protetta per progetto
- esempio CRUD:
  - `GET /api/:projectKey/items`
  - `POST /api/:projectKey/items`

### Seed
- esiste `npm run seed`
- esiste `npm run dev:seed`
- crea o aggiorna admin
- assegna progetti da `SEED_ADMIN_PROJECTS`

### Auth e permessi
- JWT access token
- controllo ruolo `admin`
- controllo `allowedProjects`
- blocco backend per `projectKey` non autorizzate

### Frontend
- login
- registrazione
- hub con tile progetto
- pagina admin utenti
- navbar separata per progetto
- layout separato per progetto
- toast system riutilizzabile
- project guard frontend
- socket client base

### Socket
Attualmente presenti:
- handshake con token JWT
- connessione/disconnessione
- `joinProject`
- `leaveProject`
- `ping`
- `pong`
- `errorMsg`

## Convenzioni dati
Con DB unico, le collection dei progetti devono usare prefisso:

- `sanremo_*`
- `regali_*`
- `spese_*`
- `pingpong_*`

Esempi:
- `sanremo_votes`
- `regali_items`
- `spese_transactions`
- `pingpong_matches`

Questo evita collisioni tra entità con nomi simili.

## Variabili ambiente principali

### Backend
- `MONGO_URI`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `CORS_ORIGIN`
- `PROJECT_KEYS`
- `SEED_ADMIN_EMAIL`
- `SEED_ADMIN_PASSWORD`
- `SEED_ADMIN_PROJECTS`

## Stato tecnico attuale

### Funziona già
- architettura base
- auth centralizzata
- gestione admin
- visibilità progetti per utente
- routing progetto
- base socket
- seed admin

### Da verificare / rifinire
- bootstrap Angular finale senza errori di config
- pulizia connessione socket dopo login/logout
- sincronizzazione live utente dopo modifica admin
- prime CRUD reali per i progetti

## Cosa conviene fare adesso
La scelta migliore adesso non è implementare tutti i progetti insieme.

Conviene:
1. consolidare la base
2. scegliere un solo progetto pilota
3. chiudere quel progetto end-to-end
4. riusare il pattern sugli altri

## Progetto pilota consigliato
**Spese** o **Pingpong**.

Perché:
- meno complessità di dominio
- UI veloce da costruire
- ottimi per mostrare socket live

## Comandi utili

### Backend
```bash
cd backend
cp .env.example .env
npm i
npm run dev:seed
```

### Frontend
```bash
cd apps/hub-frontend
npm i
npm start
```

## Nota importante
Se usi Mongo Atlas:
- la `MONGO_URI` deve essere reale
- non usare placeholder tipo `...`
- eventuali caratteri speciali nella password vanno URL-encoded

## Suggerimento finale
Prima di andare in deploy:
- chiudi un progetto completo
- verifica socket e permessi
- poi prepara Render + Vercel
