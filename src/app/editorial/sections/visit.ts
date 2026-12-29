import { Component, computed, inject, input } from '@angular/core';
import { SectionOf } from '../../shared/content';
import { Shop } from '../../shared/shop';

@Component({
  selector: 'app-visit',
  template: `
    @if (address(); as address) {
      <section class="section wrap" aria-labelledby="visit">
        <h2 id="visit">{{ section().heading }}</h2>
        <div>
          <p>{{ section().text }}</p>
          <address>{{ address }}</address>
          <a class="link" [href]="map()" target="_blank" rel="noopener">Find us on the map</a>
        </div>
      </section>
    }
  `,
  styles: `
    section {
      display: grid;
      gap: 1.5rem 4rem;
    }
    p,
    address {
      max-width: 30rem;
      font-size: 1.125rem;
      font-style: normal;
    }
    address {
      margin: 1rem 0 0.5rem;
      font-weight: 600;
    }
    @media (min-width: 48rem) {
      section {
        grid-template-columns: 1fr 1fr;
      }
    }
  `,
})
export class Visit {
  private shop = inject(Shop);
  readonly section = input.required<SectionOf<'visit'>>();
  protected address = computed(() => this.shop.details()?.address);
  protected map = computed(
    () => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(this.address()!),
  );
}
