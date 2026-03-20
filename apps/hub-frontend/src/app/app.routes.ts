import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { adminGuard } from './core/auth/admin.guard';
import { projectGuard } from './core/auth/project.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register.component').then(m => m.RegisterComponent),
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
    ],
  },

  {
    path: 'sanremo',
    canActivate: [authGuard, projectGuard],
    loadComponent: () => import('./layouts/sanremo-layout/sanremo-layout.component').then(m => m.SanremoLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/sanremo/sanremo-home/sanremo-home.component').then(m => m.SanremoHomeComponent),
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/sanremo/sanremo-dashboard/sanremo-dashboard.component').then(m => m.SanremoDashboardComponent),
      },
    ],
  },

  {
    path: 'regali',
    canActivate: [authGuard, projectGuard],
    loadComponent: () => import('./layouts/regali-layout/regali-layout.component').then(m => m.RegaliLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/regali/regali-home/regali-home.component').then(m => m.RegaliHomeComponent),
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/regali/regali-dashboard/regali-dashboard.component').then(m => m.RegaliDashboardComponent),
      },
    ],
  },

  {
    path: 'spese',
    canActivate: [authGuard, projectGuard],
    loadComponent: () => import('./layouts/spese-layout/spese-layout.component').then(m => m.SpeseLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/spese/spese-home/spese-home.component').then(m => m.SpeseHomeComponent),
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/spese/spese-dashboard/spese-dashboard.component').then(m => m.SpeseDashboardComponent),
      },
    ],
  },

  {
    path: 'pingpong',
    canActivate: [authGuard, projectGuard],
    loadComponent: () => import('./layouts/pingpong-layout/pingpong-layout.component').then(m => m.PingpongLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/pingpong/pingpong-home/pingpong-home.component').then(m => m.PingpongHomeComponent),
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/pingpong/pingpong-dashboard/pingpong-dashboard.component').then(m => m.PingpongDashboardComponent),
      },
    ],
  },

  { path: '**', redirectTo: '' },
];