# MEAN Suite (Monorepo)

Hub Angular + Backend Node/Express + MongoDB (DB unico `main_project`), con:
- Auth (register/login/refresh/logout/me)
- Admin: lista utenti + assegnazione progetti (allowedProjects)
- Progetti come route group (`/api/:projectKey/...`) e collections prefissate (`projectA_items`, ecc.)
- Seed admin (`npm run dev:seed`)

## Requisiti
- Node >= 20.19 (consigliato 22.x)
- MongoDB (locale o Atlas)

## Avvio rapido (Mongo locale con Docker)
```bash
docker run -d --name mongo -p 27017:27017 mongo:7
```

## Backend
```bash
cd backend
npm i
npm run dev:seed
```

Backend: http://localhost:8080/health

Seed admin (da .env):
- email: SEED_ADMIN_EMAIL
- password: SEED_ADMIN_PASSWORD

## Frontend (Angular)
```bash
cd apps/hub-frontend
npm i
npm start
```

Frontend: http://localhost:4200

## Note
- In `.env` imposta `MONGO_URI` con una URI reale (niente `...`).
- Gli utenti registrati partono senza progetti; l'admin li abilita da Hub -> Admin utenti.
