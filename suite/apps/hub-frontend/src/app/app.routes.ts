import {keys} from './pages/tools/data';
import {single} from './launch';
import { Routes } from '@angular/router';
import { adminGuard } from './core/auth/admin.guard';
import { projectGuard } from './core/auth/project.guard';
import { authGuard } from './core/auth/auth.guard';

import { inject } from '@angular/core';
import { TokenStore } from './core/auth/token-store.service';

const suiteRoutes: Routes = [
  ...keys.map(key=>({path:key,canActivate:[authGuard,projectGuard],data:{key},loadComponent:()=>import('./pages/tools/layout').then(m=>m.ToolLayout),children:[
    {path:'settings',data:{projectKey:key},loadComponent:()=>import('./pages/shared/project-settings/project-settings.component').then(m=>m.ProjectSettingsComponent)},
    {path:'',data:{key},loadComponent:()=>import('./pages/tools/book').then(m=>m.BookPage)}
  ]})),
  {path:'tabellone/:token',loadComponent:()=>import('./pages/segnapunti/board').then(m=>m.PublicBoard)},
  {path:'segnapunti',canActivate:[authGuard,projectGuard],loadComponent:()=>import('./pages/segnapunti/layout').then(m=>m.ScoreLayout),children:[
    {path:'settings',data:{projectKey:'segnapunti'},loadComponent:()=>import('./pages/shared/project-settings/project-settings.component').then(m=>m.ProjectSettingsComponent)},
    {path:'',loadComponent:()=>import('./pages/segnapunti/score').then(m=>m.ScorePage)}
  ]},
  {
    path: 'tombola',
    canActivate: [authGuard, projectGuard],
    loadComponent: () => import('./layouts/tombola-layout/tombola-layout.component').then(m => m.TombolaLayoutComponent),
    children: [
      { path: '', loadComponent: () => import('./pages/tombola/tombola-dashboard/tombola-dashboard.component').then(m => m.TombolaDashboardComponent) },
      { path: 'settings', data: { projectKey: 'tombola' }, loadComponent: () => import('./pages/shared/project-settings/project-settings.component').then(m => m.ProjectSettingsComponent) },
    ],
  },
  {path:'famiglia',loadComponent:()=>import('./pages/family').then(m=>m.Family)},
  {path:'sicurezza',canActivate:[authGuard],loadComponent:()=>import('./pages/security').then(m=>m.Security)},
  {path:'appunti',loadComponent:()=>import('./pages/appunti/layout').then(m=>m.AppuntiLayout),canActivate:[authGuard,projectGuard],children:[{path:'settings',data:{projectKey:'appunti'},loadComponent:()=>import('./pages/shared/project-settings/project-settings.component').then(m=>m.ProjectSettingsComponent)},{path:'',loadComponent:()=>import('./pages/appunti/appunti').then(m=>m.AppuntiPage)}]},
  { path: '', pathMatch: 'full', canMatch: [() => !inject(TokenStore).isLoggedIn()],
    loadComponent: () => import('./pages/hub/hub.component').then(m => m.HubComponent) },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register.component').then(m => m.RegisterComponent),
  },
  {
    path: 'errore',
    loadComponent: () => import('./pages/hub/global-error/global-error.component').then(m => m.GlobalErrorComponent),
  },

  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layouts/hub-layout/hub-layout.component').then(m => m.HubLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/hub/hub.component').then(m => m.HubComponent),
      },
      {
        path: 'admin/users',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/admin-users/admin-users.component').then(m => m.AdminUsersComponent),
      },
      {
        path: 'admin/dashboard',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/admin-dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent),
      },
      {
        path: 'chat',
        loadComponent: () => import('./shared/chat/global-chat.component').then(m => m.GlobalChatComponent),
      },
      { path: 'notifications', redirectTo: 'notifiche', pathMatch: 'full' },
      { path: 'notification', redirectTo: 'notifiche', pathMatch: 'full' },
      {path:'profilo',canActivate:[authGuard],loadComponent:()=>import('./pages/profile').then(m=>m.Profile)},
      { path: 'notifiche', loadComponent: () => import('./pages/hub/notifications-page/notifications-page.component').then(m => m.NotificationsPageComponent) },
      { path: 'search', loadComponent: () => import('./pages/hub/global-search/global-search.component').then(m => m.GlobalSearchComponent) },
      { path: 'assistant', loadComponent: () => import('./pages/hub/assistant/assistant.component').then(m => m.AssistantComponent) },
      { path: 'calendario', loadComponent: () => import('./pages/hub/calendar-page/calendar-page.component').then(m => m.CalendarPageComponent) },
      { path: 'amici', loadComponent: () => import('./pages/hub/friends-page/friends-page.component').then(m => m.FriendsPageComponent) },
      { path: 'onboarding', loadComponent: () => import('./pages/hub/onboarding/onboarding.component').then(m => m.OnboardingComponent) },
      { path: 'errore', loadComponent: () => import('./pages/hub/global-error/global-error.component').then(m => m.GlobalErrorComponent) },
      { path: 'activity', loadComponent: () => import('./pages/shared/activity-log/activity-log.component').then(m => m.ActivityLogComponent) },
      { path: 'import/:projectKey', loadComponent: () => import('./pages/shared/import-data/import-data.component').then(m => m.ImportDataComponent) },
    ],
  },

  {
    path: 'sanremo',
    canActivate: [authGuard, projectGuard],
    loadComponent: () => import('./layouts/sanremo-layout/sanremo-layout.component').then(m => m.SanremoLayoutComponent),
    children: [
      {path:'extra', data:{key:'sanremo'},loadComponent:()=>import('./pages/extra/extra').then(m=>m.ExtraPage)},
      {
        path: '',
        loadComponent: () => import('./pages/sanremo/sanremo-home/sanremo-home.component').then(m => m.SanremoHomeComponent),
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/sanremo/sanremo-dashboard/sanremo-dashboard.component').then(m => m.SanremoDashboardComponent),
      },
      {
        path: 'serate/:number',
        loadComponent: () => import('./pages/sanremo/sanremo-night/sanremo-night.component').then(m => m.SanremoNightComponent),
      },
      {
        path: 'classifiche',
        loadComponent: () => import('./pages/sanremo/sanremo-rankings/sanremo-rankings.component').then(m => m.SanremoRankingsComponent),
      },
      {
        path: 'previsioni',
        loadComponent: () => import('./pages/sanremo/sanremo-predictions/sanremo-predictions.component').then(m => m.SanremoPredictionsComponent),
      },
      {
        path: 'previsioni-advanced',
        loadComponent: () => import('./pages/sanremo/predictions-advanced/sanremo-advanced-predictions.component').then(m => m.SanremoAdvancedPredictionsComponent),
      },
      {
        path: 'dashboard-advanced',
        loadComponent: () => import('./pages/sanremo/dashboard-advanced/sanremo-dashboard-advanced.component').then(m => m.SanremoDashboardAdvancedComponent),
      },
      {
        path: 'classifiche-advanced',
        loadComponent: () => import('./pages/sanremo/rankings-advanced/sanremo-rankings-advanced.component').then(m => m.SanremoRankingsAdvancedComponent),
      },
      {
        path: 'admin',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/sanremo/sanremo-admin/sanremo-admin.component').then(m => m.SanremoAdminComponent),
      },
      {
        path: 'admin/edizioni',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/sanremo/admin-editions/sanremo-admin-editions.component').then(m => m.SanremoAdminEditionsComponent),
      },
      {
        path: 'admin/classifiche',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/sanremo/admin-rankings/sanremo-admin-rankings.component').then(m => m.SanremoAdminRankingsComponent),
      },
      {
        path: 'social',
        loadComponent: () => import('./pages/sanremo/sanremo-social/sanremo-social.component').then(m => m.SanremoSocialComponent),
      },
      { path: 'settings', data: { projectKey: 'sanremo' }, loadComponent: () => import('./pages/shared/project-settings/project-settings.component').then(m => m.ProjectSettingsComponent) },
    ],
  },

  {
    path: 'regali',
    canActivate: [authGuard, projectGuard],
    loadComponent: () => import('./layouts/regali-layout/regali-layout.component').then(m => m.RegaliLayoutComponent),
    children: [
      {path:'secret-santa',loadComponent:()=>import('./pages/regali/santa/santa').then(m=>m.SantaPage)},
      {path:'extra', data:{key:'regali'},loadComponent:()=>import('./pages/extra/extra').then(m=>m.ExtraPage)},
      { path: '', redirectTo: 'eventi', pathMatch: 'full' },
      { path: 'eventi', loadComponent: () => import('./pages/regali/regali-events/regali-events.component').then(m => m.RegaliEventsComponent) },
      { path: 'mia-lista', loadComponent: () => import('./pages/regali/regali-my-list/regali-my-list.component').then(m => m.RegaliMyListComponent) },
      { path: 'liste', loadComponent: () => import('./pages/regali/regali-user-lists/regali-user-lists.component').then(m => m.RegaliUserListsComponent) },
      { path: 'liste/:userId', loadComponent: () => import('./pages/regali/regali-user-list-detail/regali-user-list-detail.component').then(m => m.RegaliUserListDetailComponent) },
      { path: 'prenotazioni', loadComponent: () => import('./pages/regali/regali-reservation-cart/regali-reservation-cart.component').then(m => m.RegaliReservationCartComponent) },
      { path: 'prodotti', redirectTo: 'mia-lista', pathMatch: 'full' },
      { path: 'events', redirectTo: 'eventi', pathMatch: 'full' },
      { path: 'dashboard', redirectTo: 'eventi', pathMatch: 'full' },
      { path: 'admin', redirectTo: 'liste', pathMatch: 'full' },
      { path: 'settings', data: { projectKey: 'regali' }, loadComponent: () => import('./pages/shared/project-settings/project-settings.component').then(m => m.ProjectSettingsComponent) },
    ],
  },

  {
    path: 'spese',
    canActivate: [authGuard, projectGuard],
    loadComponent: () => import('./layouts/spese-layout/spese-layout.component').then(m => m.SpeseLayoutComponent),
    children: [
      { path: 'conti', loadComponent: () => import('./pages/spese/wallet').then(m => m.WalletPage) },
      { path: '', loadComponent: () => import('./pages/spese/ledger').then(m=>m.Ledger) },
      { path: 'dashboard', loadComponent: () => import('./pages/spese/ledger').then(m=>m.Ledger) },
      { path: 'movimenti', loadComponent: () => import('./pages/spese/ledger').then(m=>m.Ledger) },
      { path: 'movimenti/new', loadComponent: () => import('./pages/spese/spese-movement-form/spese-movement-form.component').then(m => m.SpeseMovementFormComponent) },
      { path: 'budget', loadComponent: () => import('./pages/spese/budget-manager/budget-manager.component').then(m => m.BudgetManagerComponent) },
      { path: 'anomalie', loadComponent: () => import('./pages/spese/spese-analysis/spese-analysis.component').then(m => m.SpeseAnalysisComponent) },
      { path: 'analysis', loadComponent: () => import('./pages/spese/ledger').then(m=>m.Ledger) },
      { path: 'summary', loadComponent: () => import('./pages/spese/ledger').then(m=>m.Ledger) },
      { path: 'legenda', loadComponent: () => import('./pages/spese/spese-legend/spese-legend.component').then(m => m.SpeseLegendComponent) },
      { path: 'ricorrenti', loadComponent: () => import('./pages/spese/spese-recurring/spese-recurring.component').then(m => m.SpeseRecurringComponent) },
      { path: 'budget-advanced', loadComponent: () => import('./pages/spese/spese-budget-advanced/spese-budget-advanced.component').then(m => m.SpeseBudgetAdvancedComponent) },
      { path: 'import', data: { projectKey: 'spese' }, loadComponent: () => import('./pages/shared/import-data/import-data.component').then(m => m.ImportDataComponent) },
      { path: 'settings', loadComponent: () => import('./pages/spese/preferences').then(m=>m.Preferences) },
      { path: 'preferenze', data: { projectKey: 'spese' }, loadComponent: () => import('./pages/shared/project-settings/project-settings.component').then(m => m.ProjectSettingsComponent) },
    ],
  },

  {
    path: 'pingpong',
    canActivate: [authGuard, projectGuard],
    loadComponent: () => import('./layouts/pingpong-layout/pingpong-layout.component').then(m => m.PingpongLayoutComponent),
    children: [
      {path:'extra', data:{key:'pingpong'},loadComponent:()=>import('./pages/extra/extra').then(m=>m.ExtraPage)},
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
      },{
        path: 'admin',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/pingpong/pingpong-admin/pingpong-admin.component').then(m => m.PingpongAdminComponent),
      },
      {
        path: 'admin/tournament/new',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/pingpong/pingpong-admin-tournament-form/pingpong-admin-tournament-form.component').then(m => m.PingpongAdminTournamentFormComponent),
      },
      {
        path: 'matches/double/new',
        loadComponent: () => import('./pages/pingpong/pingpong-double-match-new/pingpong-double-match-new.component').then(m => m.PingpongDoubleMatchNewComponent),
      },
      {
        path: 'rankings/advanced',
        loadComponent: () => import('./pages/pingpong/pingpong-rankings-advanced/pingpong-rankings-advanced.component').then(m => m.PingpongRankingsAdvancedComponent),
      },
      {
        path: 'stats',
        loadComponent: () => import('./pages/pingpong/pingpong-stats/pingpong-stats.component').then(m => m.PingpongStatsComponent),
      },
      { path: 'settings', data: { projectKey: 'pingpong' }, loadComponent: () => import('./pages/shared/project-settings/project-settings.component').then(m => m.ProjectSettingsComponent) },

    ],
  },

  {
    path: 'frigo',
    canActivate: [authGuard, projectGuard],
    loadComponent: () => import('./layouts/frigo-layout/frigo-layout.component').then(m => m.FrigoLayoutComponent),
    children: [
      {path:'extra', data:{key:'frigo'},loadComponent:()=>import('./pages/extra/extra').then(m=>m.ExtraPage)},
      {
        path: '',
        loadComponent: () => import('./pages/frigo/frigo-home/frigo-home.component').then(m => m.FrigoHomeComponent),
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/frigo/frigo-dashboard/frigo-dashboard.component').then(m => m.FrigoDashboardComponent),
      },
      {
        path: 'shopping-list',
        loadComponent: () => import('./pages/frigo/frigo-shopping-list/frigo-shopping-list.component').then(m => m.FrigoShoppingListComponent),
      },
      {
        path: 'smart',
        loadComponent: () => import('./pages/frigo/frigo-smart/frigo-smart.component').then(m => m.FrigoSmartComponent),
      },
      { path: 'import', data: { projectKey: 'frigo' }, loadComponent: () => import('./pages/shared/import-data/import-data.component').then(m => m.ImportDataComponent) },
      { path: 'settings', data: { projectKey: 'frigo' }, loadComponent: () => import('./pages/shared/project-settings/project-settings.component').then(m => m.ProjectSettingsComponent) },
    ],
  },

  {
    path: 'valigia',
    canActivate: [authGuard, projectGuard],
    loadComponent: () => import('./layouts/valigia-layout/valigia-layout.component').then(m => m.ValigiaLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/valigia/home/valigia-home.component').then(m => m.ValigiaHomeComponent),
      },
      {
        path: 'new',
        loadComponent: () => import('./pages/valigia/wizard/valigia-wizard.component').then(m => m.ValigiaWizardComponent),
      },
      {
        path: 'presets',
        loadComponent: () => import('./pages/valigia/presets/valigia-presets.component').then(m => m.ValigiaPresetsComponent),
      },
      {
        path: 'dashboard', data: { projectKey: 'valigia' }, loadComponent: () => import('./pages/shared/project-dashboard/project-dashboard.component').then(m => m.ProjectDashboardComponent)
      },
      {
        path: 'settings',
        loadComponent: () => import('./pages/valigia/settings/valigia-settings.component').then(m => m.ValigiaSettingsComponent),
      },
      {
        path: 'settings-ui', data: { projectKey: 'valigia' }, loadComponent: () => import('./pages/shared/project-settings/project-settings.component').then(m => m.ProjectSettingsComponent)
      },
      {
        path: ':id/checklist',
        loadComponent: () => import('./pages/valigia/checklist/valigia-checklist.component').then(m => m.ValigiaChecklistComponent),
      },
      {
        path: ':id',
        loadComponent: () => import('./pages/valigia/detail/valigia-detail.component').then(m => m.ValigiaDetailComponent),
      },
    ],
  },


  { path: '**', redirectTo: '' },
];

// Do not mount the hub, global tools or other projects in an installed module.
export const routes: Routes = single ? [
  ...suiteRoutes.filter(r=>r.path===single?.key||r.path==='login'||r.path==='register'),
  {path:'no-access',loadComponent:()=>import('./no-access').then(m=>m.NoAccess)},
  {path:'**',redirectTo:single.key}
] : suiteRoutes;
