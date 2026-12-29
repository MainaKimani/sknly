import { Component, computed, inject, input } from '@angular/core';
import { CONTENT, SectionOf } from '../../shared/content';
import { Shop } from '../../shared/shop';

@Component({
  selector: 'app-visit',
  template: `
    @if (address(); as address) {
      <section class="section wrap" aria-labelledby="visit">
        <div>
          <h2 id="visit">{{ section().heading }}</h2>
          <p class="lead">{{ section().text }}</p>
        </div>
        <div class="card">
          <p class="brow">{{ store.name }}</p>
          <address>{{ address }}</address>
          <ul>
            <li>
              <a class="link" [href]="map()" target="_blank" rel="noopener">Find us on the map</a>
            </li>
            @if (whatsApp(); as url) {
              <li>
                <a class="link" [href]="url" target="_blank" rel="noopener"
                  >WhatsApp {{ shop.details()?.contact_phone }}</a
                >
              </li>
            }
            @for (item of store.social; track item.url) {
              <li>
                <a class="link" [href]="item.url" target="_blank" rel="noopener">{{
                  item.label
                }}</a>
              </li>
            }
          </ul>
        </div>
      </section>
    }
  `,
  styles: `
    section {
      display: grid;
      gap: 2rem 4rem;
    }
    .lead {
      max-width: 30rem;
      margin-top: 1rem;
    }
    .card {
      padding: 2.25rem;
      border: 1px solid var(--line);
      background: var(--tint);
    }
    address {
      margin-block: 0.75rem 1.25rem;
      font: 300 1.625rem/1.25 var(--font-display);
      font-variant-numeric: lining-nums;
    }
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0 1.75rem;
      padding-top: 1rem;
      border-top: 1px solid var(--line);
    }
    @media (min-width: 48rem) {
      section {
        grid-template-columns: 1fr 1fr;
        align-items: center;
      }
    }
  `,
})
export class Visit {
  protected shop = inject(Shop);
  protected store = inject(CONTENT);
  readonly section = input.required<SectionOf<'visit'>>();
  protected whatsApp = computed(() =>
    this.shop.whatsApp(`Hello ${this.store.name}, I have a question.`),
  );
  protected address = computed(() => this.shop.details()?.address);
  protected map = computed(
    () => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(this.address()!),
  );
}
