import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AddedPanel } from './editorial/added-panel';
import { SiteFooter } from './editorial/site-footer';
import { SiteHeader } from './editorial/site-header';

@Component({
  selector: 'app-root',
  imports: [AddedPanel, RouterOutlet, SiteFooter, SiteHeader],
  template: `
    <a class="skip" href="#main">Skip to the page</a>
    <app-site-header />
    <main id="main" tabindex="-1"><router-outlet /></main>
    <app-site-footer />
    <app-added-panel />
  `,
})
export class App {}
