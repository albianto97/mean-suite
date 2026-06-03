# API principali

## Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`

## Hub

- `GET /api/projects`
- `GET /api/notifications`
- `GET /api/activity`
- `GET /api/search?q=...`
- `POST /api/assistant`

## Progetti

- `/api/spese`
- `/api/frigo`
- `/api/regali`
- `/api/pingpong`
- `/api/sanremo`
- `/api/valigia`

## Import

- `POST /api/import/:projectKey/csv`
- `POST /api/import/:projectKey/json`

Limiti v9:

- massimo 3 MB per file
- massimo 1000 righe per import
- formati consentiti: CSV, Excel, JSON

## Permessi

- `viewer`: lettura
- `editor`: creazione/modifica/eliminazione
- `admin`: funzioni amministrative

I controlli sono lato backend, non solo UI.
