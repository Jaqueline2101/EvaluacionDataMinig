import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./advanced-news-portal.component').then(m => m.AdvancedNewsPortalComponent),
  },
  {
    path: '**',
    redirectTo: ''
  }
];