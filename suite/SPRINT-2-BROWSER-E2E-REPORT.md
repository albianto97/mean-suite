# Sprint 2 — Collaudo end-to-end browser

Data verifica: 1 settembre 2026.

## Obiettivo

Verificare ALBI Hub dal punto di vista dell'utente, pilotando l'interfaccia Angular in un browser reale e usando contemporaneamente API Express e MongoDB, senza simulare le risposte del backend.

## Ambiente automatico

- Playwright 1.62.1.
- Chromium headless 143 distribuito come dipendenza di sviluppo npm.
- Angular development server su `127.0.0.1:4200`.
- API Express su `127.0.0.1:8080`.
- MongoDB 7.0.24 temporaneo con database `albi_hub_browser_e2e`.
- Un amministratore di collaudo creato soltanto nel database temporaneo.
- Esecuzione desktop e profilo mobile Pixel 7.

Il comando prepara e avvia l'intero ambiente:

```bash
cd apps/hub-frontend
npm run test:e2e
```

Prima dell'esecuzione devono essere installate le dipendenze sia del backend sia del frontend. Non occorre installare Chrome nel sistema e non è necessario scaricare i browser dal CDN Playwright.

## Scenari superati

### Percorso desktop

1. Tentativo di accesso a Frigo senza autenticazione e reindirizzamento al login.
2. Registrazione pubblica di un nuovo account.
3. Login e verifica dei sei moduli inizialmente non disponibili.
4. Blocco della navigazione diretta verso un modulo non assegnato.
5. Richiesta di accesso a Frigo dall'Hub.
6. Login amministrativo e approvazione della richiesta.
7. Assegnazione degli altri cinque moduli dall'interfaccia amministrativa.
8. Creazione della legenda globale Spese da amministratore.
9. Nuovo login utente e verifica dei sei moduli disponibili.
10. Creazione di un prodotto Frigo.
11. Inserimento di un movimento Spese basato sulla legenda.
12. Inserimento di un prodotto nella lista Regali.
13. Compilazione del wizard e creazione di un viaggio Valigia.
14. Aggiornamento dello username Ping Pong.
15. Apertura del modulo Sanremo.

### Percorso mobile

- Login amministrativo con viewport Pixel 7.
- Apertura e chiusura del menu mobile dell'Hub.
- Presenza del collegamento amministrativo nel menu.
- Apertura di Frigo dalla card dell'Hub.
- Verifica del menu specifico del modulo.

## Difetti individuati e corretti

### Perdita di assegnazioni modulo

I pulsanti dell'amministrazione utenti permettevano più salvataggi concorrenti sullo stesso account. Clic rapidi su moduli diversi potevano ricevere risposte in ordine differente e sovrascrivere parte delle assegnazioni.

Durante il salvataggio i pulsanti dei moduli di quell'utente vengono ora disabilitati. L'operazione successiva può partire soltanto dopo la conferma del backend, mantenendo coerenti interfaccia e database.

### Salvataggio Valigia sospeso dal meteo

La creazione di un viaggio con città valorizzata attendeva Open-Meteo senza un timeout esplicito. In caso di rete indisponibile la richiesta poteva rimanere sospesa.

Le chiamate meteo hanno ora un timeout configurabile, pari a cinque secondi per impostazione predefinita. Se il provider non risponde, il viaggio viene comunque creato e conserva un'informazione di fallback. Nell'ambiente automatico l'accesso meteo esterno è disattivato per rendere il test deterministico.

## Esito

| Controllo | Esito |
|---|---|
| Scenario desktop Chromium | Superato |
| Scenario mobile Pixel 7 | Superato |
| Registrazione e login UI | Superato |
| Richiesta e assegnazione moduli UI | Superato |
| Frigo, Spese, Regali e Valigia in scrittura UI | Superato |
| Ping Pong e Sanremo in navigazione UI | Superato |
| Avvio autonomo API, MongoDB e Angular | Superato |

## Regressione finale

| Controllo | Esito |
|---|---|
| Installazione pulita backend | Superato |
| Controllo sintattico backend | Superato: 119 file |
| Test unitari backend | Superato: 16 test |
| Test end-to-end API/MongoDB | Superato: 1 scenario, 69 operazioni HTTP |
| Installazione pulita frontend | Superato |
| Test end-to-end browser | Superato: 2 scenari desktop/mobile |
| Build Angular production | Superato |
| Audit dipendenze di produzione backend | Superato: 0 vulnerabilità note |
| Audit dipendenze di produzione frontend | Superato: 0 vulnerabilità note |

La build mantiene gli avvisi non bloccanti CommonJS della catena `jsPDF`/`canvg`, già documentati negli sprint precedenti.

## Limiti residui

La suite non copre ancora ogni schermata avanzata, i caricamenti di file, il controllo dei file esportati, la collaborazione realtime fra più finestre, l'offline/PWA, l'accessibilità completa e i browser diversi da Chromium. Questi controlli vanno aggiunti progressivamente insieme alle relative funzioni.
