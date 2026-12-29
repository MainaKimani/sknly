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
              <a class="link unlined" [routerLink]="item.path">{{ item.label }}</a>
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
      padding-block: 4rem 3rem;
      border-top: 1px solid var(--line);
    }
    .wrap {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2.5rem;
    }
    .brand {
      grid-column: 1 / -1;
      font: 400 2.25rem/1 var(--font-display);
      letter-spacing: 0.09em;
    }
    .link {
      font-weight: 400;
    }
    @media (min-width: 48rem) {
      .wrap {
        grid-template-columns: 1fr auto auto;
        gap: 5rem;
      }
      .brand {
        grid-column: auto;
      }
    }
  `,
})
export class SiteFooter {
  protected store = inject(CONTENT);
  protected shop = inject(Shop);
}
