* progetto reale pilota ora è **Frigo**, non più solo consigliato
* `regali` ha backend reale con:

  * prodotti
  * prenotazioni
  * route dedicate
  * collection prefissate
* frontend Angular standalone con layout per progetto già in uso
* `frigo` è il sottoprogetto più avanzato
* `regali` è in integrazione attiva
* presenti `optionalAuth`, `requireAdmin`, `requireProjectAccess`
* socket con room utente e room progetto
* struttura frontend più coerente con layout/topbar/mobile menu

Puoi copiarlo così com’è.

---

# README — Stato attuale del progetto

## Cos'è

Monorepo MEAN con:

* backend Node.js + Express
* MongoDB unico (`main_project`)
* frontend Angular standalone
* login unico
* admin centralizzato
* sottoprogetti separati per route e per collection Mongo prefissate
* socket.io per realtime
* permessi per progetto tramite `allowedProjects`

## Progetti attivi

* Sanremo
* Regali
* Spese
* Pingpong
* Frigo

## Struttura generale

### Backend

* `backend/src/config`

  * `env`
  * `db`
* `backend/src/modules/shared`

  * auth
  * admin users
  * model `User`
  * services auth JWT
* `backend/src/modules/projects`

  * `frigo`
  * `regali`
  * struttura pronta per gli altri progetti
* `backend/src/middleware`

  * `requireAuth`
  * `optionalAuth`
  * `requireAdmin`
  * `requireProjectAccess`
  * `errorHandler`
* `backend/src/socket.js`

  * socket.io con auth JWT
  * room utente
  * room progetto

### Frontend

* app Angular standalone
* pagine:

  * login
  * register
  * hub
  * admin utenti
  * pagine dedicate per ogni progetto
* layout dedicato per ogni progetto
* topbar dedicata per ogni progetto
* mobile menu links
* config progetti centralizzata
* toast riutilizzabile
* `authGuard`
* `adminGuard`
* `projectGuard`
* user store reattivo con signal
* socket client

---

## Funzionalità già presenti

### Backend shared

* `POST /api/auth/register`

  * crea un utente standard
  * `allowedProjects` inizialmente vuoto
* `POST /api/auth/login`

  * ritorna access token + user
  * salva refresh token in cookie
* `POST /api/auth/logout`
* `POST /api/auth/refresh`
* `GET /api/auth/me`
* `GET /api/projects`

  * restituisce le chiavi progetto da env
* `GET /api/admin/users`

  * solo admin
* `PATCH /api/admin/users/:id/projects`

  * solo admin
  * assegna progetti
* `PATCH /api/admin/users/:id/role`

  * solo admin
* `GET /api/:projectKey/ping`

  * route protetta per progetto

### Seed

* esiste `npm run seed`
* esiste `npm run dev:seed`
* crea o aggiorna admin
* assegna progetti da `SEED_ADMIN_PROJECTS`

### Auth e permessi

* JWT access token
* refresh token via cookie
* controllo ruolo `admin`
* controllo `allowedProjects`
* blocco backend per `projectKey` non autorizzate
* blocco backend per `projectKey` non registrate
* route protette per progetto con middleware condivisi

---

## Stato dei sottoprogetti

## Frigo

È il primo sottoprogetto reale già integrato end-to-end.

### Backend Frigo

Presente CRUD reale con route dedicate.

Gestisce prodotti con campi:

* `name`
* `description`
* `quantity`
* `minQuantity`
* `unit`
* `category`
* `location`
* `expiryDate`
* `notes`
* `inShoppingList`

Valori/concetti principali:

* luoghi:

  * `frigo`
  * `freezer`
  * `dispensa`

Funzionalità:

* CRUD prodotti
* dashboard
* lista spesa
* ricerca
* filtri
* ordinamento
* realtime socket
* aggiornamento permessi live via socket

### Frontend Frigo

Pagine attive:

* `/frigo`
* `/frigo/dashboard`
* `/frigo/shopping-list`

---

## Regali

Sottoprogetto in integrazione attiva, con backend già reale e frontend in costruzione/coerenza finale.

### Backend Regali

Collection dedicate:

* `regali_products`
* `regali_reservations`

Modelli:

* `RegaliProduct`
* `RegaliReservation`

Funzionalità implementate:

* lista prodotti paginata
* dettaglio prodotto
* creazione prodotto
* modifica prodotto
* eliminazione prodotto
* aggiornamento quantità stock
* prenotazione prodotto da parte dell’utente
* rimozione prenotazione
* svuotamento prenotazioni
* lettura prenotazioni utente loggato

### Route Regali

#### Prodotti

* `GET /api/regali/products`
* `GET /api/regali/products/:id`
* `POST /api/regali/products`
* `PUT /api/regali/products/:id`
* `DELETE /api/regali/products/:id`
* `PATCH /api/regali/products/:id/quantity`

#### Prenotazioni

* `GET /api/regali/reservations/my`
* `POST /api/regali/reservations/add/:productId`
* `DELETE /api/regali/reservations/remove/:productId`
* `DELETE /api/regali/reservations/clear`

### Permessi Regali

* accesso progetto tramite `requireProjectAccess`
* operazioni admin sui prodotti tramite `requireAdmin`
* prenotazioni disponibili per utenti autenticati autorizzati al progetto

### Frontend Regali

Struttura prevista/in corso:

* `/regali`
* `/regali/dashboard`
* `/regali/prodotti`
* `/regali/prenotazioni`
* `/regali/admin`
* `/regali/admin/product/new`
* `/regali/admin/product/:id/edit`

UI:

* layout progetto dedicato
* topbar progetto dedicata
* sezione admin in stile tabella
* sezione utente in stile card grid
* responsive con griglia prodotti fluida

---

## Sanremo

Struttura base pronta.

### Frontend

Pagine presenti:

* `/sanremo`
* `/sanremo/dashboard`

### Backend

Non ancora sviluppato come modulo reale completo.

---

## Spese

Struttura base pronta.

### Frontend

Pagine presenti:

* `/spese`
* `/spese/dashboard`

### Backend

Non ancora sviluppato come modulo reale completo.

---

## Pingpong

Struttura base pronta.

### Frontend

Pagine presenti:

* `/pingpong`
* `/pingpong/dashboard`

### Backend

Non ancora sviluppato come modulo reale completo.

---

## Socket

Attualmente presenti:

* handshake con token JWT
* connessione/disconnessione
* room personale utente:

  * `user:<userId>`
* room progetto:

  * `project:<projectKey>`
* `joinProject`
* `leaveProject`
* `ping`
* `pong`
* `errorMsg`
* base per aggiornamento permessi live lato frontend

---

## Convenzioni dati

Con DB unico, le collection dei progetti devono usare prefisso:

* `sanremo_*`
* `regali_*`
* `spese_*`
* `pingpong_*`
* `frigo_*`

Esempi:

* `sanremo_votes`
* `regali_products`
* `regali_reservations`
* `spese_transactions`
* `pingpong_matches`
* `frigo_products`

Questo evita collisioni tra entità con nomi simili.

---

## Variabili ambiente principali

### Backend

* `PORT`
* `NODE_ENV`
* `MONGO_URI`
* `JWT_ACCESS_SECRET`
* `JWT_REFRESH_SECRET`
* `ACCESS_TTL`
* `REFRESH_TTL`
* `CORS_ORIGIN`
* `PROJECT_KEYS`
* `SEED_ADMIN_EMAIL`
* `SEED_ADMIN_PASSWORD`
* `SEED_ADMIN_PROJECTS`

---

## Struttura tecnica attuale

### Backend

* `buildApp()` con:

  * helmet
  * morgan
  * json body parser
  * cookie parser
  * cors
* route shared:

  * auth
  * admin
* route progetto:

  * `frigo`
  * `regali`
* middleware centralizzati
* `initSocket(httpServer, app)`
* `io` disponibile nell’app per eventuali emit dalle route

### Frontend

* `routes` centralizzate
* parent route per ogni progetto
* `authGuard` su hub e progetti
* `projectGuard` sul parent del progetto
* `adminGuard` sulle aree admin
* layout dedicato per:

  * hub
  * sanremo
  * regali
  * spese
  * pingpong
  * frigo
* topbar progetto con links dedicati
* config progetti centralizzata
* user state reattivo via signal
* token store dedicato
* auth service centralizzato
* socket init service / socket service

---

## Stato tecnico attuale

### Funziona già

* architettura base consolidata
* auth centralizzata
* refresh token
* gestione admin utenti
* visibilità progetti per utente
* routing progetto
* seed admin
* base socket
* Frigo come primo sottoprogetto completo
* Regali backend reale con prodotti e prenotazioni
* layout e topbar dedicate per progetto

### In corso / da rifinire

* rifinitura completa frontend Regali
* uniformare stile UI tra sottoprogetti
* migliorare componenti grafici condivisi
* completare eventuale interceptor/auth flow se manca in qualche punto
* consolidare aggiornamento live permessi lato frontend
* portare stesso pattern di Frigo/Regali su Spese, Pingpong, Sanremo

---

## Direzione architetturale

La scelta attuale è corretta:

1. consolidare la base
2. sviluppare un progetto reale end-to-end
3. riusare il pattern sugli altri

Questo è già avvenuto con:

* **Frigo** come primo modulo reale
* **Regali** come secondo modulo reale in integrazione

---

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

---

## Nota importante

Se usi Mongo Atlas:

* la `MONGO_URI` deve essere reale
* non usare placeholder tipo `...`
* eventuali caratteri speciali nella password vanno URL-encoded

---

## Suggerimento operativo attuale

Prima di andare in deploy:

1. chiudere completamente Regali lato frontend
2. rifinire UX/UI condivisa
3. consolidare socket e aggiornamento permessi live
4. replicare il pattern su Spese / Pingpong
5. solo dopo preparare deploy Render + Vercel

---

# TODO — MEAN Suite

## Priorità consigliata

### 1. Consolidare la base condivisa

* verificare che backend e frontend partano sempre senza errori
* mantenere stabile la struttura Angular standalone
* consolidare guard, store utente, token store e socket init
* uniformare i layout progetto
* centralizzare sempre di più componenti e stili riutilizzabili

### 2. Chiudere Regali end-to-end

Backend già presente. Obiettivo: completare frontend e UX finale.

Da chiudere:

* lista prodotti utente definitiva
* carrello/prenotazioni definitiva
* admin prodotti definitiva
* form admin definitivo
* eventuali feedback realtime o refresh UI dopo prenotazioni

### 3. Replicare il pattern sui prossimi moduli

Dopo Frigo e Regali, usare lo stesso schema per:

* Spese
* Pingpong
* Sanremo

---

## Progetti

## Sanremo

Obiettivo probabile:

* serate
* artisti/cantanti
* voti
* classifiche
* dashboard live

### Backend da costruire

* collection:

  * `sanremo_artists`
  * `sanremo_nights`
  * `sanremo_votes`
  * `sanremo_rankings`
* route:

  * `GET /api/sanremo/artists`
  * `POST /api/sanremo/artists`
  * `GET /api/sanremo/nights`
  * `POST /api/sanremo/votes`
  * `GET /api/sanremo/rankings`
* socket:

  * `sanremo:update-rankings`
  * `sanremo:new-vote`
  * `sanremo:night-status`

### Frontend base presente

* `/sanremo`
* `/sanremo/dashboard`

---

## Regali

Obiettivo attuale:

* catalogo prodotti regalo
* link prodotti
* prenotazioni utente
* gestione admin prodotti
* stato disponibilità / esaurito

### Backend già presente

Collection:

* `regali_products`
* `regali_reservations`

Route:

* `GET /api/regali/products`
* `GET /api/regali/products/:id`
* `POST /api/regali/products`
* `PUT /api/regali/products/:id`
* `DELETE /api/regali/products/:id`
* `PATCH /api/regali/products/:id/quantity`
* `GET /api/regali/reservations/my`
* `POST /api/regali/reservations/add/:productId`
* `DELETE /api/regali/reservations/remove/:productId`
* `DELETE /api/regali/reservations/clear`

### Frontend da completare/rifinire

Pagine:

* `/regali`
* `/regali/dashboard`
* `/regali/prodotti`
* `/regali/prenotazioni`
* `/regali/admin`
* `/regali/admin/product/new`
* `/regali/admin/product/:id/edit`

Componenti:

* tabella admin prodotti
* form admin prodotto
* grid prodotti utente
* grid prenotazioni utente

### Da rifinire

* coerenza grafica finale
* eventuali aggiornamenti realtime
* eventuale refresh lista prenotazioni dopo operazioni
* riuso degli stili in altri sottoprogetti

---

## Spese

Obiettivo probabile:

* movimenti
* categorie
* riepiloghi
* saldo
* chi deve dare soldi a chi

### Backend da costruire

* collection:

  * `spese_transactions`
  * `spese_categories`
  * `spese_balances`

### Route probabili

* `GET /api/spese/transactions`
* `POST /api/spese/transactions`
* `GET /api/spese/balances`

### Socket probabili

* `spese:transaction-created`
* `spese:balances-updated`

### Frontend base presente

* `/spese`
* `/spese/dashboard`

---

## Pingpong

Obiettivo probabile:

* giocatori
* partite
* ranking
* storico risultati

### Backend da costruire

* collection:

  * `pingpong_players`
  * `pingpong_matches`
  * `pingpong_rankings`

### Route probabili

* `GET /api/pingpong/players`
* `POST /api/pingpong/matches`
* `GET /api/pingpong/rankings`

### Socket probabili

* `pingpong:match-added`
* `pingpong:ranking-updated`

### Frontend base presente

* `/pingpong`
* `/pingpong/dashboard`

---

## Frigo

Primo modulo reale già consolidato.

### Backend presente

* CRUD prodotti
* dashboard
* lista spesa
* ricerca
* filtri
* ordinamento
* realtime socket
* aggiornamento permessi live

### Frontend presente

* `/frigo`
* `/frigo/dashboard`
* `/frigo/shopping-list`

### Da rifinire

* ulteriore polish UI
* eventuale estrazione componenti/stili riusabili

---

## Attività tecniche trasversali

### Auth e utenti

* usare sempre `GET /api/auth/me` per riallineare lo user state
* valutare refresh automatico token completo
* aggiornare UI quando admin cambia `allowedProjects`
* consolidare il flusso login/logout/refresh/socket reconnect

### Admin Hub

* migliorare pagina `/admin/users`:

  * filtro per email
  * ricerca
  * badge stato
  * conferma cambio ruolo
* eventuale pagina audit

### Socket

* mantenere room automatica utente: `user:<userId>`
* mantenere room progetto: `project:<projectKey>`
* inviare eventi live quando admin modifica ruolo o progetti
* aggiornare frontend senza relogin
* creare pattern chiaro subscribe/unsubscribe per progetto

### UX / UI

* estrarre classi CSS/layout condivisi
* uniformare:

  * page header
  * state card
  * button system
  * pagination bar
  * tabelle admin
  * card grid utente
* aggiungere empty state migliori
* aggiungere pagina 403 / non autorizzato
* rifinire toast system

### Deploy

* preparare:

  * Render per backend
  * Vercel per frontend
* configurare env production:

  * `MONGO_URI`
  * `JWT_ACCESS_SECRET`
  * `JWT_REFRESH_SECRET`
  * `CORS_ORIGIN`
* verificare CORS/cookie/socket in produzione

### Qualità

* aggiungere validazioni zod ai moduli progetto
* aggiungere logging più pulito
* aggiungere test base:

  * auth
  * admin
  * guard
  * socket handshake
  * moduli progetto principali

---

## Roadmap concreta

* Step 1: mantenere stabile la base condivisa
* Step 2: chiudere Regali end-to-end
* Step 3: estrarre pattern UI condivisi
* Step 4: replicare il pattern su Spese
* Step 5: replicare il pattern su Pingpong
* Step 6: valutare Sanremo
* Step 7: deploy

---

## Direzione consigliata

Non implementare tutti i progetti insieme.

La direzione migliore ora è:

1. mantenere coerente la struttura
2. chiudere un modulo per volta
3. riusare pattern backend/frontend/socket/stile
4. solo dopo passare al successivo

Ad oggi i moduli guida sono:

* **Frigo** per struttura CRUD/dashboard/lista
* **Regali** per pattern catalogo + prenotazioni + admin prodotti

Se vuoi, nel messaggio dopo te lo posso anche trasformare in una versione ancora più pulita da repo, con:

* sezione “architettura”
* sezione “moduli completati”
* sezione “moduli in sviluppo”
* sezione “next steps”
  più corta e più professionale.
