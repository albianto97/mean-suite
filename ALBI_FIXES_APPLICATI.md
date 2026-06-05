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
