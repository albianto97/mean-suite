# Fix e integrazioni ALBI applicati

## Fix tecnici
- CORS con wildcard consentita solo in sviluppo e `CORS_ORIGIN` obbligatorio/esplicito in produzione.
- Validazione all'avvio di `MONGO_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`.
- Cookie refresh `secure` in produzione e clear cookie coerente.
- Seed admin con password temporanea più robusta: `ChangeMe123!`.
- Ambiente Angular di sviluppo puntato a `http://localhost:8080`.
- Servizi Angular `calendar`, `dashboard`, `friends` allineati a `environment.apiBaseUrl`.
- Token frontend spostato da `localStorage` a `sessionStorage`.
- Rimossa cartella `.idea`.

## Ecosistema ALBI
- Dashboard intelligente estesa con Frigo, Regali, Valigia, Ping Pong e Spese.
- Calendario globale esteso con scadenze Frigo, eventi Regali, viaggi Valigia, tornei Ping Pong e serate Sanremo.
- Notifiche centralizzate con campo `type`: `warning`, `info`, `success`, `system`.
- Richieste accesso progetto aggiornano anche `projectRoles`.
- Ruoli progetto già presenti: `viewer`, `editor`, `manager`, `admin`.
- Audit log reso più sicuro: gli utenti vedono solo log dei progetti a cui hanno accesso.
- Cestino centrale `shared_trash` con scadenza 30 giorni e API `/api/trash`.
- Eliminazioni principali Frigo, Regali advanced e Spese salvano snapshot nel cestino.
- Frigo advanced ora produce alert scadenze, suggerimenti ricette, consumo prodotto e lista spesa intelligente reali sui dati.
- Spese advanced ora calcola forecast mensile reale da movimenti e ricorrenti; OCR risponde 501 finché non si collega un provider.
- Ping Pong advanced ora può rigenerare seed/schedule e rebuild base stats.
- Tornei Ping Pong ora salvano `startDate`, utile per calendario globale.

## Nota
Non sono stati installati `node_modules` perché l'ambiente non ha rete esterna. È stato eseguito il controllo sintattico Node su tutti i file backend modificati.

## Fix aggiuntivi richiesti - 2026-06-05

### Regali
- Aggiunto link "Admin prodotti" nella navbar Regali per rendere raggiungibile il pannello di inserimento prodotti.
- Aggiunto endpoint `PATCH /api/regali/reservations/purchase/:productId`.
- Una prenotazione può essere marcata come acquistata con importo.
- Alla conferma acquisto viene creato automaticamente un movimento nel modulo Spese, se l'utente ha accesso a Spese.
- Le prenotazioni salvano stato acquisto, importo, data acquisto e id movimento spesa collegato.

### Frigo
- La condivisione non è più concettualmente sul singolo alimento: il comando di condivisione applica lo stesso utente a tutti i prodotti del frigo del proprietario.
- I nuovi prodotti creati da un proprietario ereditano la condivisione già attiva sul suo frigo.
- La lista spesa resta condivisa perché è derivata dagli stessi prodotti visibili/condivisi (`inShoppingList`).
- Testi UI aggiornati da "Condivisione prodotto" a "Condivisione frigo completo".

### Valigia + Meteo
- Aggiunti città destinazione e data partenza al wizard.
- Integrato Open-Meteo, API gratuita senza chiave, tramite geocoding e forecast.
- La checklist viene arricchita automaticamente con pioggia/caldo/freddo quando la città è valorizzata.
- In caso di pioggia vengono suggeriti ombrello/K-way; con caldo borraccia; con freddo felpa/giacca.

### Accesso richiesto ai progetti
- Confermato flusso già presente: card progetto non disponibile -> richiesta accesso -> notifica admin -> approva/rifiuta in Admin utenti -> aggiornamento permessi e socket utente.

### Verifiche eseguite
- Syntax check Node su tutti i file backend: OK.
- Build Angular non rieseguita in questo ambiente perché lo zip non contiene `node_modules` e `ng` non è disponibile offline.
