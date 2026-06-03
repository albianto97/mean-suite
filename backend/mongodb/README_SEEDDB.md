# ALBI - Seed database demo

Questo pacchetto contiene `seeddb.js`, uno script Node.js per caricare dati fittizi nel database MongoDB `main_project`.

## Utenti usati

Lo script associa i dati a questi due utenti già presenti nel tuo database:

- `albi@test.it` → `_id: 6a1d635806e0654a25b6174d`
- `albi1@test.it` → `_id: 6a2047f5871b3496ebcdeed5`

Lo script **non sovrascrive la password** degli utenti esistenti. Aggiorna solo:

- `allowedProjects`
- `projectRoles`
- `updatedAt`

## Progetti popolati

- Spese
- Frigo
- Regali
- Ping Pong
- Sanremo
- Valigia
- Notifiche
- Preferenze
- Activity log
- Chat globale
- Richieste accesso
- Filtri salvati
- Ruoli progetto

## Installazione

Copia `seeddb.js` nella root del backend, oppure eseguilo da una cartella dove sia disponibile `mongoose`.

Esempio:

```bash
cd apps/hub-backend
node seeddb.js
```

Se il backend usa una URI diversa:

```bash
MONGO_URI="mongodb://127.0.0.1:27017/main_project" node seeddb.js
```

Su PowerShell:

```powershell
$env:MONGO_URI="mongodb://127.0.0.1:27017/main_project"
node seeddb.js
```

## Non cancellare i vecchi dati demo

Di default lo script cancella solo i documenti demo creati da seed precedenti, riconoscibili da:

```js
seeded: true
```

Per non cancellarli:

```bash
SEED_CLEAN=false node seeddb.js
```

PowerShell:

```powershell
$env:SEED_CLEAN="false"
node seeddb.js
```

## Collection create/populate

Lo script inserisce dati in collection come:

- `spese_movements`
- `spese_budgets`
- `spese_recurring`
- `frigo_products`
- `regali_events`
- `regali_products`
- `regali_reservations`
- `pingpong_players`
- `pingpong_matches`
- `sanremo_artists`
- `sanremo_votes`
- `valigia_trips`
- `shared_notifications`
- `shared_activity_logs`
- `shared_user_preferences`

## Nota

Se alcune collection non sono usate dalla tua versione attuale dell'app, MongoDB le creerà comunque. Non è un problema: saranno ignorate finché non verranno interrogate dal backend.
