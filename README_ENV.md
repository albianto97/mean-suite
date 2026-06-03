# Variabili ambiente

## Backend `.env`

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/main_project
JWT_ACCESS_SECRET=change-me-access
JWT_REFRESH_SECRET=change-me-refresh
CORS_ORIGIN=http://localhost:4200
PROJECT_KEYS=spese,frigo,regali,pingpong,sanremo,valigia
```

## Frontend

Configurare `src/environments/environment.ts` se si usa un API base URL diverso dal proxy locale.

## Sicurezza produzione

In produzione usare sempre:

- segreti JWT lunghi e non versionati
- HTTPS
- CORS limitato al dominio reale
- MongoDB con utente/password
- backup automatico
