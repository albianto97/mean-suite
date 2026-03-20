# TODO — MEAN Suite

## Priorità consigliata

### 1. Stabilizzare la base tecnica
- Sistemare definitivamente la configurazione Angular (`angular.json`, `tsconfig.app.json`, `polyfills.ts`).
- Verificare che:
  - `npm run dev:seed` backend parta sempre
  - `npm start` frontend parta senza errori
  - login/register/admin users funzionino end-to-end
  - project guard + toast funzionino
  - socket base funzionino davvero

### 2. Definire il contratto dati dei 4 progetti
Prima di implementare UI pesante, fissare per ogni progetto:
- scopo
- entità Mongo
- collezioni
- ruoli/permessi
- pagine Angular
- eventi socket

## Progetti

### Sanremo
Obiettivo probabile:
- serate
- artisti/cantanti
- voti
- classifiche
- dashboard live

#### Backend
- collezioni:
  - `sanremo_artists`
  - `sanremo_nights`
  - `sanremo_votes`
  - `sanremo_rankings`
- route:
  - `GET /api/sanremo/artists`
  - `POST /api/sanremo/artists`
  - `GET /api/sanremo/nights`
  - `POST /api/sanremo/votes`
  - `GET /api/sanremo/rankings`
- socket:
  - `sanremo:update-rankings`
  - `sanremo:new-vote`
  - `sanremo:night-status`

#### Frontend
- pagine:
  - `/sanremo`
  - `/sanremo/dashboard`
- componenti utili:
  - classifica live
  - tabella artisti
  - stato serata
  - pannello admin voti

### Regali
Obiettivo probabile:
- liste regalo
- link prodotti
- acquisti/prenotazioni
- stato comprato/non comprato

#### Backend
- collezioni:
  - `regali_lists`
  - `regali_items`
  - `regali_reservations`
- route:
  - `GET /api/regali/lists`
  - `POST /api/regali/items`
  - `PATCH /api/regali/items/:id`
  - `POST /api/regali/items/:id/reserve`
- socket:
  - `regali:item-updated`
  - `regali:item-reserved`

#### Frontend
- pagine:
  - `/regali`
  - `/regali/dashboard`
- componenti:
  - cards regalo
  - dettaglio prodotto
  - stato prenotazione

### Spese
Obiettivo probabile:
- movimenti
- categorie
- riepiloghi
- saldo
- chi deve dare soldi a chi

#### Backend
- collezioni:
  - `spese_transactions`
  - `spese_categories`
  - `spese_balances`
- route:
  - `GET /api/spese/transactions`
  - `POST /api/spese/transactions`
  - `GET /api/spese/balances`
- socket:
  - `spese:transaction-created`
  - `spese:balances-updated`

#### Frontend
- pagine:
  - `/spese`
  - `/spese/dashboard`
- componenti:
  - tabella movimenti
  - riepilogo categorie
  - saldo live

### Pingpong
Obiettivo probabile:
- giocatori
- partite
- ranking
- storico risultati

#### Backend
- collezioni:
  - `pingpong_players`
  - `pingpong_matches`
  - `pingpong_rankings`
- route:
  - `GET /api/pingpong/players`
  - `POST /api/pingpong/matches`
  - `GET /api/pingpong/rankings`
- socket:
  - `pingpong:match-added`
  - `pingpong:ranking-updated`

#### Frontend
- pagine:
  - `/pingpong`
  - `/pingpong/dashboard`
- componenti:
  - classifica giocatori
  - form risultato partita
  - storico match

## Attività tecniche trasversali

### Auth e utenti
- Aggiungere uso reale di `GET /api/auth/me` per riallineare lo user state dopo login/refresh.
- Valutare refresh automatico token.
- Aggiornare UI quando admin cambia `allowedProjects`.

### Admin Hub
- Migliorare pagina `/admin/users`:
  - filtro per email
  - ricerca
  - badge stato
  - conferma cambio ruolo
- Aggiungere eventuale pagina audit.

### Socket
- Fare room automatica per utente: `user:<userId>`
- Inviare eventi live quando admin modifica ruolo o progetti
- Aggiornare frontend senza relogin
- Aggiungere service rxjs-friendly per subscribe/unsubscribe puliti

### UX
- Migliorare toast:
  - animazione entrata/uscita
  - icone per tipo
  - eventuale coda
- Aggiungere loading state globali
- Aggiungere empty state migliori
- Aggiungere pagina 403 / non autorizzato

### Deploy
- Preparare:
  - Render per backend
  - Vercel per frontend
- Configurare env production:
  - `MONGO_URI`
  - `JWT_ACCESS_SECRET`
  - `JWT_REFRESH_SECRET`
  - `CORS_ORIGIN`
- Verificare CORS/cookie/socket in produzione

### Qualità
- Aggiungere validazioni zod ai moduli progetto
- Aggiungere logging più pulito
- Aggiungere test base:
  - auth
  - admin
  - guard
  - socket handshake

## Suggerimento operativo
Prima di implementare tutti i progetti insieme:
1. scegliere un progetto pilota
2. chiudere backend + frontend + socket di quel progetto
3. replicare il pattern sugli altri 3

## Progetto pilota consigliato
**Spese** oppure **Pingpong**.

Perché:
- dominio semplice
- modelli chiari
- dashboard immediata
- socket facili da mostrare live

Sanremo è più ricco ma anche più complesso.
Regali è medio.

## Roadmap concreta
- Step 1: stabilizzazione base
- Step 2: implementare progetto pilota
- Step 3: rifinire socket live
- Step 4: replicare sugli altri progetti
- Step 5: deploy
