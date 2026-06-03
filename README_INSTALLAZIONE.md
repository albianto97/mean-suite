# ALBI / MEAN Suite - Installazione e Avvio

## Requisiti

- Node.js 20+
- npm 10+
- MongoDB 7+
- Angular CLI compatibile con la versione del progetto

## Struttura

```text
backend/                 API Node.js + Express + MongoDB
apps/hub-frontend/       Frontend Angular standalone
```

## Avvio backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

## Avvio frontend

```bash
cd apps/hub-frontend
npm install
npm start
```

## Build produzione

```bash
cd apps/hub-frontend
npm run build
cd ../../backend
npm start
```

## Novità v9

- Rate limit su login/API
- Sanitizzazione input
- Error handler JSON coerente
- Pagina errore globale Angular
- Retry automatico sulle GET fallite
- Limiti upload/import
- Indici MongoDB applicativi
- Preparazione paginazione liste grandi
- Fix leggibilità login/register su sfondo blu
