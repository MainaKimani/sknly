import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./editorial/home').then((m) => m.Home) },
  { path: 'shop', loadComponent: () => import('./editorial/listing').then((m) => m.Listing) },
  {
    path: 'shop/:category',
    loadComponent: () => import('./editorial/listing').then((m) => m.Listing),
  },
  {
    path: 'collections/:collection',
    loadComponent: () => import('./editorial/listing').then((m) => m.Listing),
  },
  // The name is for people and search engines. Only the id is used.
  {
    path: 'products/:id/:name',
    loadComponent: () => import('./editorial/product-page').then((m) => m.ProductPage),
  },
  { path: 'bag', loadComponent: () => import('./editorial/bag-page').then((m) => m.BagPage) },
  { path: '**', loadComponent: () => import('./editorial/not-found').then((m) => m.NotFound) },
];
