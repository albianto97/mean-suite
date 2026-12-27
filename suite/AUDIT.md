# ALBI · Aggiornamento dipendenze

Estrai tutto in una cartella nuova. Conserva una copia della vecchia cartella, inclusi dati e chiavi in .locale. La nuova prova parte separata. Non sovrascrivere i dati originali e non trasferire node_modules. Ferma eventuali istanze precedenti.

Usa Node.js 24 e una connessione Internet al primo avvio. Apri Avvia.bat su Windows oppure esegui `node avvia.mjs` dalla cartella ALBI. Il frontend è già compilato. Il launcher installa backend e gioco. MongoDB locale viene scaricato al primo utilizzo.

## Risultati di npm audit

| Percorso da ALBI | Prima | Dopo |
|---|---:|---:|
| suite/apps/hub-frontend | 61 | 0 |
| suite/backend | 17 | 0 |
| gioco | 1 | 0 |

I report completi dopo la correzione sono in audit/. Comprendono le dipendenze di sviluppo e descrivono le segnalazioni note al momento del controllo. La patch Git riguarda solo la suite.

Per ripetere la verifica, esegui in ciascuna delle tre cartelle con Node 24 e npm 12, a servizi fermi

```sh
npm ci
npm install-scripts ls
npm audit
```

npm ci ricrea node_modules usando il lockfile. Non occorre approvare tutti gli script o forzare aggiornamenti. Sono autorizzati gli script di bcrypt 6.0.0 ed esbuild 0.28.1. Gli altri script elencati in allowScripts sono disattivati. Alcuni moduli nativi richiedono binari precompilati per la piattaforma. Non omettere le dipendenze opzionali.

## Manutenzione

Angular 20 usa @angular/build. Riesamina gli overrides del frontend quando aggiorni la CLI, in particolare glob, minimatch e tar. Nel backend sono cambiati anche Mongoose, Zod e csv-parse. Il gioco usa il driver MongoDB 7. Prima di migrare dati reali prova su una copia.

Verifiche su Linux con Node 24 e npm 12.2.3. Build di produzione, 18 test unitari, 2 test API, 6 test su Chromium con viewport mobile e 6 test del gioco. Windows e dispositivi fisici restano da verificare.
