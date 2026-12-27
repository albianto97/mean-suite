# ALBI Suite · Home e applicazioni

## Cosa aprire

- `../home/index.html` è la home autonoma. Aprila anche da disco per provare filtri e tema. Finché manca l'indirizzo della suite mostra un avviso al posto del login.
- `apps/hub-frontend` contiene la home Angular e i sette moduli. La pagina pubblica non richiede un account. Se scegli un modulo, dopo l’accesso si apre l’app scelta o la scheda da cui chiederne l’abilitazione.
- `backend` contiene API, autorizzazioni e Socket.IO. Tutti i moduli privati condividono MongoDB e identità. Il gioco pubblico rimane sul proprio servizio e si apre in una nuova scheda.

| Applicazione | Percorso |
|---|---|
| Appunti | /appunti |
| Frigo | /frigo |
| Regali | /regali |
| Valigia | /valigia |
| Spese | /spese |
| Ping Pong | /pingpong |
| Sanremo | /sanremo |
| Nomi, Cose, Città! | https://nomi-cose-citta-dcj7.onrender.com/ |

## Avvio in locale

Usa Node 24 e un database MongoDB dedicato. Dalla radice apri due terminali. Nel primo esegui `cd backend`, `npm ci`, copia `.env.example` in `.env` e imposta MONGO_URI, due segreti JWT distinti e le credenziali iniziali di tua scelta. Lascia CORS_ORIGIN su http://localhost:4200. Solo con un database nuovo esegui `npm run seed`, poi `npm start`. Il seed può modificare i permessi di un account esistente con lo stesso indirizzo.

Nel secondo terminale esegui `cd apps/hub-frontend`, `npm ci` e `npm start`. Apri http://localhost:4200. I nuovi account hanno bisogno dell'abilitazione dell'amministratore. Per il solo catalogo pubblico è sufficiente il secondo terminale.

## Pubblicazione su Render

1. Carica su un repository dedicato il contenuto della sola cartella suite, senza .env, node_modules o dati locali. Mantieni Dockerfile e render.yaml nella radice. Non sovrascrivere il repository del gioco.
2. Crea un Blueprint Render da quel repository. Il Dockerfile compila Angular e lo serve con Node. Il servizio usa una sola origine per pagine, API e Socket.IO. Serve un MongoDB separato e raggiungibile da Render.
3. In Render imposta MONGO_URI e CORS_ORIGIN. Quest’ultima deve essere l'origine HTTPS della suite Render senza barra finale. Se il dominio definitivo non è ancora visibile, usa temporaneamente https://example.invalid e sostituiscilo appena assegnato, prima di effettuare l'accesso. Il Blueprint genera i due segreti JWT. Non caricare mai .env su GitHub.
4. Per un nuovo database crea l'amministratore come nel paragrafo locale usando la stessa MONGO_URI della suite e una password nuova. Fallo prima di invitare altri utenti. Se hai già un amministratore, salta il seed.
5. Verifica /health, poi apri la radice e prova il login con un profilo autorizzato. Il gioco usa un altro backend. Le ore gratuite Render vengono condivise dai servizi dello stesso workspace.

## Home separata su Vercel, facoltativa

Crea un progetto Vercel distinto dal gioco. Importa la sola cartella `home`, oppure usa lo ZIP della sola home nella radice di un nuovo repository. Scegli Other. Imposta ALBI_URL sull'indirizzo HTTPS pubblico della suite Render, senza percorsi. Esempio di formato: https://nome-suite.onrender.com. Il file vercel.json esegue node build.mjs e pubblica dist. Se cambia l’indirizzo ripeti il deploy. Su Vercel va solo ALBI_URL, senza credenziali.

Il catalogo statico è una copia separata. Se modifichi titoli, icone o link, aggiorna anche ../home/index.html. Nell'app Angular il catalogo è in src/app/core/projects/catalog.ts. I percorsi protetti restano definiti in src/app/app.routes.ts.

## Verifiche

Backend: npm test nella cartella backend. Frontend: npm run build -- --configuration production e npm run test:e2e in apps/hub-frontend. Puoi indicare il percorso di Chromium nella variabile CHROMIUM_PATH. Per la prova browser usa le porte 4200 e 8080 libere. MongoDB di prova è temporaneo. I rapporti Sprint forniti con il progetto documentano la versione precedente.
