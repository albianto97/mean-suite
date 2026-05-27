# Modulo Pingpong — file da aggiungere al tuo monorepo

Questa cartella contiene solo i file del modulo `pingpong`, divisi tra backend e frontend.
Non sostituisce l'intero progetto.

## 1. Copia file backend

Copia questa cartella:

```txt
backend/src/modules/projects/pingpong
```

dentro:

```txt
<tuo-backend>/src/modules/projects/pingpong
```

## 2. Registra le route backend

Nel file:

```txt
<tuo-backend>/src/app.js
```

aggiungi l'import:

```js
import pingpongRoutes from "./modules/projects/pingpong/routes/pingpong.routes.js";
```

poi sotto le altre route progetto aggiungi:

```js
app.use("/api/pingpong", pingpongRoutes);
```

Esempio finale:

```js
app.use("/api/frigo", frigoRoutes);
app.use("/api/regali", regaliRoutes);
app.use("/api/pingpong", pingpongRoutes);
```

## 3. Verifica `.env`

Nel backend verifica che `PROJECT_KEYS` contenga anche `pingpong`:

```env
PROJECT_KEYS=sanremo,regali,spese,pingpong,frigo
```

Se usi seed admin, verifica anche:

```env
SEED_ADMIN_PROJECTS=sanremo,regali,spese,pingpong,frigo
```

## 4. Copia file frontend

Copia queste cartelle:

```txt
frontend/src/app/core/pingpong
frontend/src/app/pages/pingpong
frontend/src/app/layouts/pingpong-layout
```

dentro:

```txt
<tuo-frontend>/src/app/core/pingpong
<tuo-frontend>/src/app/pages/pingpong
<tuo-frontend>/src/app/layouts/pingpong-layout
```

La cartella `pingpong-layout` può sostituire quella base già esistente.

## 5. Aggiorna le route Angular

Nel file:

```txt
<tuo-frontend>/src/app/app.routes.ts
```

sostituisci il blocco `path: 'pingpong'` con questo:

```ts
{
  path: 'pingpong',
  canActivate: [authGuard, projectGuard],
  loadComponent: () => import('./layouts/pingpong-layout/pingpong-layout.component').then(m => m.PingpongLayoutComponent),
  children: [
    {
      path: '',
      loadComponent: () => import('./pages/pingpong/pingpong-dashboard/pingpong-dashboard.component').then(m => m.PingpongDashboardComponent),
    },
    {
      path: 'dashboard',
      loadComponent: () => import('./pages/pingpong/pingpong-dashboard/pingpong-dashboard.component').then(m => m.PingpongDashboardComponent),
    },
    {
      path: 'ranking',
      loadComponent: () => import('./pages/pingpong/pingpong-ranking/pingpong-ranking.component').then(m => m.PingpongRankingComponent),
    },
    {
      path: 'matches',
      loadComponent: () => import('./pages/pingpong/pingpong-matches/pingpong-matches.component').then(m => m.PingpongMatchesComponent),
    },
    {
      path: 'matches/new',
      loadComponent: () => import('./pages/pingpong/pingpong-match-new/pingpong-match-new.component').then(m => m.PingpongMatchNewComponent),
    },
    {
      path: 'players/:id',
      loadComponent: () => import('./pages/pingpong/pingpong-profile/pingpong-profile.component').then(m => m.PingpongProfileComponent),
    },
    {
      path: 'tournaments',
      loadComponent: () => import('./pages/pingpong/pingpong-tournaments/pingpong-tournaments.component').then(m => m.PingpongTournamentsComponent),
    },
    {
      path: 'tournaments/:id',
      loadComponent: () => import('./pages/pingpong/pingpong-tournament-detail/pingpong-tournament-detail.component').then(m => m.PingpongTournamentDetailComponent),
    },
    {
      path: 'admin/tournaments/new',
      canActivate: [adminGuard],
      loadComponent: () => import('./pages/pingpong/pingpong-admin-tournament-form/pingpong-admin-tournament-form.component').then(m => m.PingpongAdminTournamentFormComponent),
    },
  ],
},
```

## 6. Comandi Angular equivalenti per creare i componenti

Se vuoi rigenerare gli scheletri con Angular CLI prima di incollare i file:

```bash
ng generate component pages/pingpong/pingpong-dashboard --standalone
ng generate component pages/pingpong/pingpong-ranking --standalone
ng generate component pages/pingpong/pingpong-match-new --standalone
ng generate component pages/pingpong/pingpong-matches --standalone
ng generate component pages/pingpong/pingpong-profile --standalone
ng generate component pages/pingpong/pingpong-tournaments --standalone
ng generate component pages/pingpong/pingpong-tournament-detail --standalone
ng generate component pages/pingpong/pingpong-admin-tournament-form --standalone
```

## 7. Funzionalità incluse

Backend:

- profilo giocatore collegato allo user autenticato
- username pubblico modificabile
- ranking ELO singolo
- inserimento partite 1 vs 1
- validazione set a 11/21 con scarto minimo 2
- best of 1 e best of 3
- aggiornamento ELO
- statistiche persistenti giocatore
- storico match
- profili pubblici con head-to-head base
- tornei round-robin singolo
- standings persistenti torneo
- evento socket `pingpong:match-created`

Frontend:

- dashboard atleta
- modifica username
- classifica ATP singolo
- inserimento partita
- storico partite
- profilo pubblico
- lista tornei
- dettaglio torneo
- creazione torneo admin

## 8. Cosa non è ancora incluso

Questa prima integrazione non include ancora:

- doppio 2 vs 2
- ELO coppie
- ranking miglior doppista
- classifica totale singolo + doppio
- bracket eliminazione diretta completo

Questi vanno aggiunti come secondo step, dopo aver verificato che singolo e tornei base funzionino bene nel tuo progetto.
