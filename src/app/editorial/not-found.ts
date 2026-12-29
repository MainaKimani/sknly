import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageInfo } from '../shared/page-info';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="section wrap">
      <h1>This page is not here</h1>
      <p>It may have been sold or moved. See what else there is.</p>
      <a class="button" routerLink="/shop">Shop everything</a>
    </div>
  `,
  styles: `
    p {
      margin: 1rem 0 1.75rem;
    }
  `,
})
export class NotFound {
  constructor() {
    const page = inject(PageInfo);
    page.set('Page not found');
    page.status(404);
  }
}
