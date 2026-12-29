import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BagPanel } from './editorial/bag-panel';
import { SiteFooter } from './editorial/site-footer';
import { SiteHeader } from './editorial/site-header';
import { WhatsApp } from './editorial/whats-app';

@Component({
  selector: 'app-root',
  imports: [BagPanel, RouterOutlet, SiteFooter, SiteHeader, WhatsApp],
  template: `
    <a class="skip" href="#main">Skip to the page</a>
    <app-site-header />
    <main id="main" tabindex="-1"><router-outlet /></main>
    <app-site-footer />
    <app-whats-app />
    <app-bag-panel />
  `,
})
export class App {}
