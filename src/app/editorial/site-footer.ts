import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTENT } from '../shared/content';
import { Shop } from '../shared/shop';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink],
  template: `
    <footer class="dark">
      <div class="wrap">
        <div class="top">
          <div>
            <a class="brand" routerLink="/">{{ store.name }}</a>
            <p>{{ store.description }}</p>
          </div>
          @if (shop.whatsApp('Hello ' + store.name + ', I have a question.'); as url) {
            <div>
              <p>{{ store.footer.help }}</p>
              <a class="button" target="_blank" rel="noopener" [href]="url"
                >Talk to us on WhatsApp</a
              >
            </div>
          }
        </div>
        <div class="end">
          <p>
            © {{ year }} {{ store.name }}
            @if (shop.details()?.address; as address) {
              <span aria-hidden="true">·</span> {{ address }}
            }
          </p>
          <ul>
            @for (item of store.footer.links; track item.label) {
              <li>
                <a [routerLink]="item.path">{{ item.label }}</a>
              </li>
            }
            @for (item of store.social; track item.url) {
              <li>
                <a [href]="item.url" target="_blank" rel="noopener">{{ item.label }}</a>
              </li>
            }
            @if (shop.details()?.contact_phone; as phone) {
              <li>
                <a [href]="'tel:' + phone">{{ phone }}</a>
              </li>
            }
            @if (shop.details()?.contact_email; as email) {
              <li>
                <a [href]="'mailto:' + email">{{ email }}</a>
              </li>
            }
          </ul>
        </div>
      </div>
    </footer>
  `,
  styles: `
    footer {
      padding-block: 4rem 2rem;
      color: var(--ink-soft);
      font-size: 0.9375rem;
    }
    .top {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      justify-content: space-between;
      gap: 2.5rem 4rem;
      padding-bottom: 3rem;
      border-bottom: 1px solid var(--line);
    }
    .top p {
      max-width: 24rem;
    }
    .brand {
      display: inline-block;
      margin-bottom: 1.25rem;
      color: var(--ink);
      font: 400 2rem/1 var(--font-display);
      letter-spacing: 0.28em;
      text-decoration: none;
    }
    .button {
      margin-top: 1rem;
    }
    .end {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem 2rem;
      /* Leaves room for the button to chat. */
      padding-block: 1.5rem 3.5rem;
      font-size: 0.875rem;
    }
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0 1.75rem;
    }
    li a {
      display: inline-flex;
      align-items: center;
      min-height: 2.75rem;
      text-decoration: none;
      transition: color 0.2s;
    }
    li a:hover {
      color: var(--ink);
    }
  `,
})
export class SiteFooter {
  protected store = inject(CONTENT);
  protected shop = inject(Shop);
  protected year = new Date().getFullYear();
}
