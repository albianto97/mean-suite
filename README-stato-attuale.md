Certo. Ti preparo una versione lunga, ordinata e molto descrittiva, pensata proprio per essere copiata in una nuova chat come contesto completo del progetto.

---

# README — Stato completo del progetto

## Architettura

### Visione generale

Il progetto è impostato come un **monorepo MEAN** con una base condivisa e una serie di sottoprogetti verticali indipendenti, tutti ospitati dentro la stessa applicazione.

L’obiettivo architetturale è avere:

* **un solo backend** Node.js + Express
* **un solo database MongoDB** chiamato `main_project`
* **un solo sistema di autenticazione**
* **un solo pannello admin centralizzato**
* **più sottoprogetti** accessibili in base ai permessi dell’utente
* **frontend Angular standalone** con layout separati per ogni progetto
* **realtime via socket.io**
* **riuso massimo di pattern, guard, servizi e componenti UI**

L’idea non è costruire applicazioni completamente separate, ma una suite unica con:

* login condiviso
* gestione utenti centralizzata
* accesso modulare ai singoli progetti
* struttura coerente replicabile da un modulo all’altro

---

## Struttura tecnica complessiva

# Backend

Il backend è in **Node.js + Express** ed è organizzato in modo modulare.

### Stack backend

* Node.js
* Express
* MongoDB con Mongoose
* JWT per autenticazione
* cookie per refresh token
* socket.io per realtime
* zod per validazioni dove già applicato
* middleware centralizzati per auth, ruolo e accesso progetto

### Concetti architetturali backend

Il backend è diviso in:

* **config condivisa**
* **moduli shared**
* **moduli progetto**
* **middleware globali**
* **socket server**
* **bootstrap applicazione**

### Struttura backend attuale

Le aree logiche principali sono:

* `config`

  * lettura variabili ambiente
  * connessione Mongo
* `modules/shared`

  * autenticazione
  * gestione admin utenti
  * modello `User`
  * servizi JWT
* `modules/projects`

  * moduli per ciascun sottoprogetto
* `middleware`

  * autenticazione
  * controllo ruolo
  * controllo accesso al progetto
  * gestione errori
* `socket.js`

  * server realtime con autenticazione JWT
* `app.js`

  * composizione middleware e route
* `server.js`

  * bootstrap del server HTTP e inizializzazione socket

---

## Configurazione backend

### `env`

Le variabili ambiente attualmente gestiscono:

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

### `PROJECT_KEYS`

Questa variabile è fondamentale perché definisce l’elenco dei progetti registrati nel sistema, ad esempio:

* `sanremo`
* `regali`
* `spese`
* `pingpong`
* `frigo`

Serve per:

* popolare la route `GET /api/projects`
* validare l’accesso ai progetti
* bloccare route verso chiavi progetto non esistenti
* mantenere allineati frontend, backend e permessi utente

---

## Database

### Strategia

Il database è unico:

* nome DB: `main_project`

Non esiste un database diverso per ogni sottoprogetto.

La separazione dei moduli avviene tramite:

* **collection prefissate**
* **route dedicate**
* **permessi progetto**
* **layout/frontend separati**

### Convenzione naming collection

Tutte le collection dei moduli devono usare prefisso progetto per evitare collisioni.

Pattern:

* `sanremo_*`
* `regali_*`
* `spese_*`
* `pingpong_*`
* `frigo_*`

Esempi concreti:

* `regali_products`
* `regali_reservations`
* `frigo_products`
* `spese_transactions`
* `pingpong_matches`

Questo permette di avere nomi chiari, nessuna ambiguità tra entità simili e una futura estensione molto più semplice.

---

## Autenticazione e permessi

### Modello utente

L’utente è centralizzato e contiene almeno:

* `email`
* `passwordHash`
* `role`
* `allowedProjects`

### Ruoli

Attualmente i ruoli sono:

* `user`
* `admin`

### Permessi

L’accesso ai sottoprogetti non dipende solo dal login, ma anche da:

* `allowedProjects`
* oppure dal fatto che il ruolo sia `admin`

### Payload JWT

Il token access contiene:

* `sub`
* `email`
* `role`
* `allowedProjects`

Dove:

* `sub` è l’id utente
* `allowedProjects` è l’elenco dei moduli a cui l’utente può accedere

### Middleware backend principali

#### `requireAuth`

Verifica il bearer token e popola `req.user`.

Blocca se:

* manca il token
* il token è invalido o scaduto

#### `optionalAuth`

Prova a leggere il token, ma se manca o non è valido continua comunque.
Serve nelle route che possono comportarsi in modo diverso tra anonimo e autenticato, anche se nel tuo frontend attuale quasi tutto il sistema resta protetto da login.

#### `requireAdmin`

Consente accesso solo a utenti con ruolo `admin`.

#### `requireProjectAccess`

Controlla che:

* il progetto richiesto esista dentro `PROJECT_KEYS`
* l’utente abbia accesso a quel progetto
* oppure che sia admin

Supporta sia:

* `req.params.projectKey`
* sia `req.projectKey` già valorizzato da un router di modulo

Questo è importante perché nei moduli come `regali` il `projectKey` viene impostato a monte dal router dedicato.

---

## Routing backend

## Route shared

### Auth

Le route auth già presenti sono:

* `POST /api/auth/register`
* `POST /api/auth/login`
* `POST /api/auth/logout`
* `POST /api/auth/refresh`
* `GET /api/auth/me`

#### `POST /api/auth/register`

Crea un utente standard con:

* ruolo `user`
* `allowedProjects` inizialmente vuoto

#### `POST /api/auth/login`

Valida email/password e restituisce:

* `accessToken`
* `user`

Inoltre imposta il refresh token in cookie HTTP-only.

#### `POST /api/auth/refresh`

Usa il cookie `refresh_token`, ricarica l’utente e restituisce:

* nuovo `accessToken`
* user aggiornato

#### `GET /api/auth/me`

Ritorna l’utente loggato a partire dal token access già presente.

#### `POST /api/auth/logout`

Pulisce il cookie del refresh token.

---

### Admin

Le route admin già presenti sono:

* `GET /api/admin/users`
* `PATCH /api/admin/users/:id/projects`
* `PATCH /api/admin/users/:id/role`

Servono per:

* vedere l’elenco utenti
* assegnare i progetti a cui possono accedere
* promuovere/declassare utenti admin

Queste route sono tutte protette lato backend.

---

### Route generica di test accesso progetto

È presente anche:

* `GET /api/:projectKey/ping`

Serve per verificare che:

* l’utente sia autenticato
* l’utente abbia accesso a quel progetto
* il `projectKey` sia valido

È una route utile per test rapido di auth + access control.

---

## Socket / Realtime

### Struttura attuale

Il backend usa `socket.io` con autenticazione JWT.

### Flusso di connessione

Alla connessione socket:

* il client invia il token nel handshake
* il backend verifica il token
* i dati utente vengono salvati in `socket.data.user`

### Room attuali

Sono presenti due tipi di room:

#### Room utente

Pattern:

* `user:<userId>`

Ogni utente autenticato entra automaticamente nella propria room personale.

#### Room progetto

Pattern:

* `project:<projectKey>`

Il client può chiedere di entrare o uscire da una room progetto.

### Eventi presenti

Attualmente sono implementati:

* `joinProject`
* `leaveProject`
* `ping`
* `pong`
* `errorMsg`

### Uso attuale

Questa base è già attiva ed è usata in particolare per:

* join/leave progetto lato layout Angular
* base per aggiornamento permessi live
* base per futuri eventi realtime specifici dei singoli moduli

---

# Frontend

## Stack frontend

Il frontend è in **Angular standalone**.

### Obiettivi architetturali frontend

Il frontend è stato pensato per avere:

* una **hub page** centrale
* una **route parent per ogni sottoprogetto**
* un **layout dedicato per ogni progetto**
* una **topbar dedicata per progetto**
* guard centralizzate
* servizi auth condivisi
* store utente reattivo con `signal()`
* socket client unico riusabile
* UI coerente ma modulare

---

## Routing frontend

Le route sono centralizzate in un unico file.

### Route globali già presenti

* `/login`
* `/register`
* `/`
* `/admin/users`

### Route progetto già presenti

* `/sanremo`
* `/regali`
* `/spese`
* `/pingpong`
* `/frigo`

Ogni progetto ha un parent route con:

* `authGuard`
* `projectGuard`
* layout dedicato
* children specifici del progetto

---

## Guard frontend

### `authGuard`

Consente l’accesso solo se l’utente è loggato.

### `adminGuard`

Consente l’accesso solo agli admin.
Se l’utente non è admin:

* mostra toast
* reindirizza

### `projectGuard`

Controlla che il progetto richiesto sia contenuto in `allowedProjects`, a meno che l’utente sia admin.

Nel tuo sistema attuale è importante perché il parent route del progetto ha path tipo:

* `regali`
* `frigo`
* `sanremo`

e il guard usa quel path come chiave progetto.

---

## Stato frontend shared

Sono già presenti e funzionanti:

* login
* registrazione
* hub centrale
* pagina admin utenti
* topbar dedicata per progetto
* menu mobile
* toast system riutilizzabile
* auth service centralizzato
* token store
* user store reattivo
* socket service
* socket init service
* layout separati per progetto

---

## Pattern frontend per sottoprogetto

Ogni sottoprogetto ha idealmente:

* una route parent dedicata
* un layout dedicato
* una topbar con link interni
* una home del progetto
* una dashboard del progetto
* eventuali pagine specifiche

Esempio:

* `/regali`
* `/regali/dashboard`
* `/regali/prodotti`
* `/regali/prenotazioni`
* `/regali/admin`

Questo pattern è già coerente con come è stato costruito l’albero delle route.

---

# Moduli completati

## 1. Shared core completo

### Cosa è già implementato e stabile

La base applicativa condivisa è già concreta e funzionante.

Comprende:

#### Backend

* auth completa
* refresh token via cookie
* modello utente centralizzato
* gestione admin utenti
* middleware condivisi
* validazione accesso progetto
* socket con auth
* seed admin

#### Frontend

* login
* register
* hub centrale
* admin utenti
* guard auth/admin/project
* layout progetto
* topbar progetto
* mobile menu
* toast system
* store utente reattivo
* socket init e socket service

Questa parte è ormai il “motore” comune di tutto il monorepo.

---

## 2. Frigo — primo modulo reale completo

Frigo è il primo modulo realmente portato avanti end-to-end e rappresenta il riferimento architetturale più completo.

### Stato

È il modulo attualmente più avanzato.

### Dominio

Gestisce prodotti alimentari e scorte domestiche.

### Campi principali prodotto Frigo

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

### Luoghi previsti

* `frigo`
* `freezer`
* `dispensa`

### Funzionalità già presenti

#### Backend

* CRUD prodotti
* dashboard
* logica lista spesa
* ricerca
* filtri
* ordinamento
* realtime socket
* aggiornamento permessi live via socket

#### Frontend

* `/frigo`
* `/frigo/dashboard`
* `/frigo/shopping-list`

### Perché è importante

Frigo è il primo vero modulo “guida” del sistema perché dimostra che il pattern scelto funziona su:

* route progetto dedicate
* collection prefissate
* layout Angular dedicato
* servizi frontend specifici
* controllo accessi
* realtime

---

# Moduli in sviluppo

## 1. Regali — secondo modulo reale in integrazione avanzata

Regali è il secondo modulo vero, già con backend funzionante e frontend in costruzione/rifinitura.

### Obiettivo del modulo

Gestire un catalogo di regali con:

* prodotti
* link esterni
* disponibilità
* prenotazioni utente
* amministrazione prodotti lato admin

### Architettura backend Regali

#### Collection

* `regali_products`
* `regali_reservations`

#### Modelli

* `RegaliProduct`
* `RegaliReservation`

#### Router modulo

Il progetto `regali` è montato sotto:

* `/api/regali`

Nel router di modulo viene impostato:

* `req.projectKey = "regali"`

e poi viene applicato:

* `requireAuth`
* `requireProjectAccess`

Quindi tutte le route del modulo ereditano la logica di accesso al progetto.

### Route backend Regali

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

### Logica backend Regali

#### Prodotti

Il modulo gestisce prodotti con campi:

* `name`
* `description`
* `stock`
* `reserved`
* `link`
* `createdAt`

La lista prodotti è paginata.

La visualizzazione cambia in base al ruolo:

* per l’utente standard viene esposta la disponibilità reale
* per l’admin vengono esposti stock e reserved in modo più esplicito

#### Prenotazioni

Per ogni utente esiste una prenotazione personale con:

* `userId`
* `products[]`

  * `productId`
  * `quantity`

Le azioni previste sono:

* leggere le proprie prenotazioni
* aggiungere un prodotto
* rimuovere un prodotto
* svuotare tutto

La logica mantiene sincronizzato:

* il contenuto della reservation
* il campo `reserved` del prodotto

### Stato frontend Regali

#### Route previste/in uso

* `/regali`
* `/regali/dashboard`
* `/regali/prodotti`
* `/regali/prenotazioni`
* `/regali/admin`
* `/regali/admin/product/new`
* `/regali/admin/product/:id/edit`

#### Layout

`RegaliLayoutComponent`:

* fa `joinProject('regali')` in `ngOnInit`
* fa `leaveProject('regali')` in `ngOnDestroy`
* usa topbar dedicata
* mostra link coerenti con il progetto
* mostra il link admin solo agli admin

#### UI prevista

Hai già definito chiaramente il pattern desiderato:

##### Sezione admin

* grafica in stile tabella
* gestione prodotti
* modifica/eliminazione rapida
* form dedicato per creazione/modifica

##### Sezione utente

* card separate per ogni prodotto
* pulsanti dentro il blocco
* 4 card a riga quando c’è spazio
* restringimento fluido al diminuire della viewport
* stessa logica per la sezione prenotazioni

### Stato reale Regali ad oggi

#### Già implementato

* backend funzionante
* router progetto corretto
* route prodotti
* route prenotazioni
* modelli dedicati
* guard progetto già presenti lato frontend
* layout progetto dedicato
* struttura route frontend definita
* logica TS frontend già impostata
* admin in stile tabellare
* utente in stile card grid in lavorazione estetica

#### Da rifinire

* perfezionamento grafico definitivo
* rifinitura UX di product list e reservation cart
* consolidamento CSS condiviso riusabile in altri moduli
* eventuali feedback realtime più ricchi
* controllo finale dei flussi create/update/delete/prenotazione lato UI

---

## 2. Sanremo — struttura pronta, dominio non ancora implementato

### Stato

Esiste la base frontend e il routing, ma non il modulo backend reale completo.

### Route frontend presenti

* `/sanremo`
* `/sanremo/dashboard`

### Direzione prevista

Modulo orientato a:

* artisti
* serate
* voti
* classifiche
* dashboard live

### Backend previsto

Collection probabili:

* `sanremo_artists`
* `sanremo_nights`
* `sanremo_votes`
* `sanremo_rankings`

Route probabili:

* `GET /api/sanremo/artists`
* `POST /api/sanremo/artists`
* `GET /api/sanremo/nights`
* `POST /api/sanremo/votes`
* `GET /api/sanremo/rankings`

Socket probabili:

* `sanremo:update-rankings`
* `sanremo:new-vote`
* `sanremo:night-status`

### Nota

È un modulo molto interessante, ma anche più ricco e complesso degli altri.

---

## 3. Spese — struttura pronta, modulo da costruire

### Stato

Esiste la struttura base frontend, ma non il backend reale.

### Route frontend presenti

* `/spese`
* `/spese/dashboard`

### Direzione prevista

Gestione:

* movimenti
* categorie
* riepiloghi
* saldi
* eventuali debiti/crediti tra persone

### Backend previsto

Collection:

* `spese_transactions`
* `spese_categories`
* `spese_balances`

Route probabili:

* `GET /api/spese/transactions`
* `POST /api/spese/transactions`
* `GET /api/spese/balances`

Socket probabili:

* `spese:transaction-created`
* `spese:balances-updated`

### Nota

È uno dei moduli più adatti a essere chiuso dopo Regali, perché ha dominio chiaro e UI immediata.

---

## 4. Pingpong — struttura pronta, modulo da costruire

### Stato

Frontend base presente, backend ancora da sviluppare.

### Route frontend presenti

* `/pingpong`
* `/pingpong/dashboard`

### Direzione prevista

Gestione:

* giocatori
* partite
* ranking
* storico risultati

### Backend previsto

Collection:

* `pingpong_players`
* `pingpong_matches`
* `pingpong_rankings`

Route probabili:

* `GET /api/pingpong/players`
* `POST /api/pingpong/matches`
* `GET /api/pingpong/rankings`

Socket probabili:

* `pingpong:match-added`
* `pingpong:ranking-updated`

### Nota

Anche questo è un buon candidato per essere implementato dopo Regali, perché il dominio è pulito e molto adatto al realtime.

---

# Next steps

## 1. Chiudere Regali end-to-end

Questo è il passo più logico e importante nell’immediato.

### Obiettivo

Portare Regali allo stesso livello di completezza strutturale di Frigo, con backend e frontend pienamente rifiniti.

### Cose da completare

* rifinitura grafica definitiva delle card utente
* rifinitura grafica definitiva delle prenotazioni utente
* rifinitura tabella admin
* rifinitura form admin
* controllo completo dei flussi CRUD lato UI
* verifica del comportamento responsive
* eventuale miglioramento feedback toast/empty/loading

### Perché è importante

Regali rappresenta un pattern diverso da Frigo:

* catalogo
* prenotazioni
* area admin tabellare
* area utente a card

Quindi una volta chiuso diventa un secondo template architetturale molto utile per i futuri moduli.

---

## 2. Estrarre pattern UI condivisi

Hai già individuato una direzione corretta: usare uno stile base riutilizzabile per tutti i sottoprogetti.

### Da estrarre

* page header
* state card
* button system
* pagination bar
* admin table style
* card grid utente
* form shell
* badge e status pills

### Obiettivo

Avere un linguaggio grafico comune tra:

* Frigo
* Regali
* Spese
* Pingpong
* Sanremo

mantenendo però piccole differenze di colore/identità per modulo.

---

## 3. Consolidare ulteriormente il realtime

La base socket c’è già e funziona.

### Da migliorare

* eventi live specifici di modulo
* aggiornamento automatico quando admin modifica permessi o ruolo
* aggiornamento del frontend senza relogin
* pattern più chiaro di subscribe/unsubscribe
* emit dagli handler di modulo quando cambia un’entità rilevante

### Possibili applicazioni

#### Regali

* prodotto prenotato
* prodotto aggiornato
* stock cambiato

#### Frigo

* prodotto aggiornato
* shopping list aggiornata
* permessi aggiornati live

---

## 4. Portare il pattern su un nuovo modulo

Una volta chiuso Regali, la strada migliore è scegliere un solo modulo successivo e completarlo.

### Ordine consigliato

1. Regali
2. Spese oppure Pingpong
3. poi Sanremo

### Motivo

* Spese e Pingpong hanno dominio più semplice
* Sanremo è più ricco e richiede più modellazione

---

## 5. Rifiniture shared

### Auth

* usare sempre in modo coerente `GET /api/auth/me` per riallineare lo stato
* completare o verificare refresh automatico token
* consolidare reconnect socket dopo login/logout/refresh

### Admin utenti

* ricerca
* filtri
* badge stato
* UX migliore per cambio ruolo e progetti

### UX globale

* pagina 403
* loading states migliori
* empty states migliori
* toast più rifiniti
* consolidamento CSS comuni

### Qualità

* validazioni zod anche nei moduli progetto
* logging più pulito
* test base su auth/admin/progetti/socket

---

## 6. Preparazione al deploy

Quando Frigo e Regali saranno ben chiusi, il passo successivo sarà preparare il deploy.

### Target

* backend su Render
* frontend su Vercel

### Da verificare prima

* CORS
* cookie refresh in produzione
* socket in produzione
* env reali
* stabilità auth/refresh
* comportamento route protette

---

# Riassunto strategico finale

## Dove sei arrivato

Ad oggi hai già costruito una base architetturale molto solida:

* monorepo MEAN con identità chiara
* auth condivisa
* admin centralizzato
* accesso modulare per progetto
* route Angular già ben strutturate
* socket base attivo
* un primo modulo reale completo: **Frigo**
* un secondo modulo reale in forte avanzamento: **Regali**

## Come è impostato il progetto

La struttura è progettata per essere **replicabile**:

* stesso pattern auth
* stesso pattern guard
* stesso pattern layout
* stesso pattern route progetto
* stessa convenzione collection prefissate
* stesso impianto socket
* UI condivisibile con varianti minime

## Qual è la direzione corretta

Non espandere tutti i moduli insieme.

La direzione giusta è:

1. consolidare la base
2. chiudere un modulo alla volta
3. estrarre pattern comuni
4. replicare sui moduli successivi

## Moduli guida attuali

* **Frigo**: riferimento per CRUD, dashboard, lista, filtri, realtime
* **Regali**: riferimento per catalogo, prenotazioni, area admin prodotti, card grid utente

---

Se vuoi, nel messaggio successivo te lo trasformo anche in una versione ancora più “documentazione tecnica”, con blocchi tipo:

* **Backend routes**
* **Frontend routes**
* **Middleware**
* **Socket events**
* **Data models**
* **Current status by module**

così diventa ancora più utile da incollare come prompt iniziale in una nuova chat.
