# Sprint 1 — Collaudo end-to-end API

Data verifica: 1 settembre 2026.

## Obiettivo

Verificare il comportamento effettivo di ALBI Hub con richieste HTTP e persistenza MongoDB reali, concentrandosi su autenticazione, assegnazione dei moduli, isolamento dei dati personali e flussi principali dei sei moduli.

## Ambiente di prova

- Node.js 22.
- Express avviato su interfaccia locale e porta casuale.
- MongoDB 7.0.24 temporaneo con storage engine WiredTiger.
- Database isolato `albi_hub_e2e`, eliminato al termine della prova.
- Tre profili: amministratore, utente A e utente B.
- 69 operazioni HTTP eseguite tramite le route reali dell'applicazione.

Il test si trova in `backend/test/e2e-api.test.js` e si esegue con:

```bash
cd backend
npm run test:e2e
```

Alla prima esecuzione viene scaricato il binario MongoDB necessario a `mongodb-memory-server` (circa 82 MB). Il test non richiede un database già installato e non modifica database esterni.

## Matrice di collaudo

| Area | Controlli eseguiti | Esito |
|---|---|---|
| Registrazione e login | Registrazione pubblica, login dei tre profili, refresh tramite cookie | Superato |
| Moduli privati | Nuovi utenti senza moduli, assegnazione amministrativa dei sei moduli, revoca immediata con token già emesso | Superato |
| Frigo | Creazione, isolamento da utente B e amministratore, condivisione viewer/editor, limiti di modifica/eliminazione, import JSON privato, backup del proprietario, revoca condivisione | Superato |
| Spese | Legenda amministrativa, movimento personale, isolamento da utente B e amministratore, ricerca privata, backup, eliminazione e cestino | Superato |
| Valigia | Creazione privata, isolamento, condivisione viewer/editor, limiti di modifica/eliminazione, revoca condivisione | Superato |
| Regali | Catalogo legacy, evento avanzato, prodotto desiderato e prenotazione da altro utente | Superato |
| Ping Pong | Creazione automatica dei profili, partita singola, vincitore e consultazione comunitaria | Superato |
| Sanremo | Inizializzazione serate, artista, apertura voto, voti di due utenti, ranking generale/personale, previsione e backup | Superato dopo correzione |
| Funzioni condivise | Ricerca globale, calendario, dashboard, backup, import e cestino nel rispetto degli scope | Superato |
| Password | Richiesta reset, gestione amministrativa, password temporanea, cambio obbligatorio e nuovo login | Superato |

## Difetto individuato e corretto

Il ranking personale di Sanremo risultava vuoto anche in presenza di voti. Nell'aggregazione MongoDB l'identificativo dell'utente autenticato arrivava come stringa, mentre il campo `userId` è memorizzato come `ObjectId`.

La funzione `buildRanking` converte ora esplicitamente l'identificativo in `mongoose.Types.ObjectId` prima dello stadio `$match`. Il test verifica sia i due voti nel ranking generale sia la riga personale dell'utente.

## Regressione finale

| Controllo | Esito |
|---|---|
| Installazione pulita backend con `npm ci` | Superato |
| Controllo sintattico backend | Superato: 118 file |
| Test unitari backend | Superato: 16 test |
| Test end-to-end API/MongoDB | Superato: 1 scenario, 69 operazioni HTTP |
| Installazione pulita frontend con `npm ci --ignore-scripts` | Superato |
| Build Angular production | Superato |
| `npm audit --omit=dev` backend | Superato: 0 vulnerabilità note |
| `npm audit --omit=dev` frontend | Superato: 0 vulnerabilità note |

La build Angular emette avvisi di ottimizzazione CommonJS dovuti soprattutto alla catena `jsPDF`/`canvg`; non sono errori di compilazione e non impediscono la produzione del bundle.

## Garanzie coperte

- L'amministratore della piattaforma non ottiene un bypass automatico sui dati privati di Frigo, Spese e Valigia.
- L'assegnazione di un modulo è distinta dai permessi sulle singole risorse.
- I ruoli viewer ed editor rispettano lettura, modifica e proprietà.
- La revoca del modulo viene riletta dal database ed è efficace anche con un access token già emesso.
- Import, ricerca, calendario, dashboard e backup applicano gli stessi confini delle API del modulo.

## Limiti del collaudo

Questa suite convalida API e database, ma non sostituisce:

- test end-to-end del frontend in un browser reale;
- penetration test e revisione indipendente della sicurezza;
- test di carico, concorrenza e resilienza;
- prova di deploy su infrastruttura di produzione;
- procedure operative di backup e ripristino su dati reali.

Restano inoltre obiettivi di prodotto l'OCR reale delle ricevute, la PWA/offline completa e il recupero password self-service via email.
