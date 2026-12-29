import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTENT } from '../shared/content';
import { Shop } from '../shared/shop';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink],
  template: `
    <footer>
      <div class="wrap">
        <p class="brand">{{ store.name }}</p>
        <ul>
          @for (item of store.menu; track item.label) {
            <li>
              <a class="link unlined" [routerLink]="item.path" [fragment]="item.fragment">{{
                item.label
              }}</a>
            </li>
          }
        </ul>
        <ul>
          @if (shop.details(); as shop) {
            @if (shop.contact_phone) {
              <li>
                <a class="link unlined" [href]="'tel:' + shop.contact_phone">{{
                  shop.contact_phone
                }}</a>
              </li>
            }
            @if (shop.contact_email) {
              <li>
                <a class="link unlined" [href]="'mailto:' + shop.contact_email">{{
                  shop.contact_email
                }}</a>
              </li>
            }
          }
          @for (item of store.social; track item.url) {
            <li>
              <a class="link unlined" [href]="item.url" target="_blank" rel="noopener">{{
                item.label
              }}</a>
            </li>
          }
        </ul>
      </div>
    </footer>
  `,
  styles: `
    footer {
      padding-block: 3rem;
      background: var(--ink);
      color: var(--paper);
    }
    .wrap {
      display: grid;
      gap: 2rem;
    }
    .brand {
      font: 400 clamp(3.5rem, 12vw, 8rem) / 0.9 var(--font-display);
    }
    .link {
      font-weight: 400;
    }
    :focus-visible {
      outline-color: var(--paper);
    }
    @media (min-width: 48rem) {
      .wrap {
        grid-template-columns: 1fr auto auto;
        gap: 5rem;
      }
    }
  `,
})
export class SiteFooter {
  protected store = inject(CONTENT);
  protected shop = inject(Shop);
}
