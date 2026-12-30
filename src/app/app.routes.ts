import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./editorial/sections-page').then((m) => m.SectionsPage),
  },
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
  {
    path: 'checkout',
    loadComponent: () => import('./editorial/checkout-page').then((m) => m.CheckoutPage),
  },
  {
    path: 'orders/:token',
    loadComponent: () => import('./editorial/order-page').then((m) => m.OrderPage),
  },
  {
    path: 'account',
    loadComponent: () => import('./editorial/account/account-page').then((m) => m.AccountPage),
  },
  {
    path: 'account/new',
    loadComponent: () => import('./editorial/account/register-page').then((m) => m.RegisterPage),
  },
  {
    path: 'account/forgot',
    loadComponent: () => import('./editorial/account/forgot-page').then((m) => m.ForgotPage),
  },
  // These two are where the links in emails lead. Blendy writes their addresses.
  {
    path: 'account/password',
    loadComponent: () => import('./editorial/account/password-page').then((m) => m.PasswordPage),
  },
  {
    path: 'account/email',
    loadComponent: () => import('./editorial/account/email-page').then((m) => m.EmailPage),
  },
  // The pages of the content file.
  {
    path: ':page',
    loadComponent: () => import('./editorial/sections-page').then((m) => m.SectionsPage),
  },
  { path: '**', loadComponent: () => import('./editorial/not-found').then((m) => m.NotFound) },
];
