# ALBI v3 - Fix runtime e chiarimenti

## Correzioni applicate

- Le azioni floating globali (chat e notifiche) non vengono più montate su login/register o quando manca il token: evita chiamate 401 premature a `/api/chat/*` e `/api/notifications`.
- Valigia: il meteo Open-Meteo ora viene mostrato nell'anteprima del wizard e nel dettaglio viaggio.
- Valigia: i viaggi vecchi con città ma senza `weatherInfo` vengono arricchiti al primo accesso, senza cancellare il database.
- Regali: nella pagina catalogo, se l'utente è admin, ora compaiono i pulsanti rapidi `Nuovo prodotto` e `Gestione prodotti`.
- Regali: resta disponibile il flusso Prenotazioni → importo → Segna acquistato → movimento automatico in Spese.

## Verifiche eseguite

- `npm run build` frontend: OK.
- `node --check` su tutti i file backend: OK.

## Note operative

- Non serve eliminare il database.
- Per vedere il meteo su viaggi vecchi: apri il viaggio oppure clicca `Rigenera`.
- Se hai ancora 401 dopo login, cancella il vecchio token del browser: DevTools → Application → Session Storage → rimuovi `access_token_v1`, poi rifai login.
