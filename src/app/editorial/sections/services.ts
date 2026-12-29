import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Bookings } from '../../shared/bookings';
import { priceText } from '../../shared/catalogue';
import { CONTENT, SectionOf } from '../../shared/content';
import { Shop } from '../../shared/shop';

/** The services of one category in Blendy. Each is booked in the form, or else on WhatsApp. */
@Component({
  selector: 'app-services',
  imports: [RouterLink],
  template: `
    @if (services().length || first()) {
      <section aria-labelledby="services">
        <div class="wrap section">
          @if (first()) {
            <h1 id="services">{{ section().heading }}</h1>
          } @else {
            <h2 id="services" class="hidden">{{ section().heading }}</h2>
          }
          <ul class="list">
            @for (service of services(); track service.id) {
              <li>
                <div>
                  <p class="brow">{{ service.time }}</p>
                  <h3>{{ service.name }}</h3>
                  <p class="soft">{{ service.about?.text ?? service.description }}</p>
                  @if (service.about; as about) {
                    <details>
                      <summary>
                        What it includes<span class="hidden">: {{ service.name }}</span>
                      </summary>
                      <ul>
                        @for (each of about.includes; track each) {
                          <li>{{ each }}</li>
                        }
                      </ul>
                      <p class="soft">{{ about.note }}</p>
                    </details>
                  }
                </div>
                <div class="side">
                  <p class="price">{{ service.price }}</p>
                  @if (service.canBook) {
                    <a
                      class="button"
                      fragment="book"
                      [routerLink]="section().page"
                      [attr.aria-label]="'Book: ' + service.name"
                      [queryParams]="{ service: service.variation }"
                      >Book</a
                    >
                  } @else if (service.whatsApp; as url) {
                    <a
                      class="link"
                      target="_blank"
                      rel="noopener"
                      [href]="url"
                      [attr.aria-label]="'Book on WhatsApp: ' + service.name"
                      >Book on WhatsApp</a
                    >
                  }
                </div>
              </li>
            }
          </ul>
        </div>
      </section>
    }
  `,
  styles: `
    ul {
      max-width: 54rem;
    }
    .list {
      border-block: 1px solid var(--line);
    }
    h1 + .list {
      margin-top: 2.5rem;
    }
    .list > li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1.25rem 3rem;
      padding-block: 2.25rem;
    }
    .list > li + li {
      border-top: 1px solid var(--line);
    }
    .list > li > div:first-child {
      flex: 1 1 20rem;
      max-width: 36rem;
    }
    h3 {
      margin-block: 0.375rem 0.5rem;
      font: 400 2rem/1.15 var(--font-display);
    }
    .side {
      display: grid;
      justify-items: end;
      gap: 0.75rem;
    }
    .price {
      font-size: 1.0625rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .side .button {
      min-width: 8rem;
      min-height: 2.75rem;
      padding-block: 0.5rem;
    }
    summary {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      min-height: 2.75rem;
      font-size: 0.875rem;
      font-weight: 500;
      cursor: pointer;
      list-style: none;
    }
    summary::-webkit-details-marker {
      display: none;
    }
    summary::after {
      content: '';
      width: 0.6875rem;
      height: 0.6875rem;
      background: var(--accent);
      mask: var(--chevron) center / contain no-repeat;
      transition: rotate 0.25s;
    }
    [open] > summary::after {
      rotate: 180deg;
    }
    details ul {
      margin-bottom: 0.75rem;
      columns: 14rem 2;
    }
    details li {
      padding-block: 0.1875rem;
    }
    details li::before {
      content: '';
      display: inline-block;
      width: 0.75rem;
      height: 0.75rem;
      margin-right: 0.625rem;
      background: var(--accent);
      mask: var(--tick) center / contain no-repeat;
    }
    @media (max-width: 40rem) {
      .side {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
      }
    }
  `,
})
export class Services {
  private store = inject(CONTENT);
  private shop = inject(Shop);
  private bookings = inject(Bookings);
  readonly section = input.required<SectionOf<'services'>>();
  /** Tops the page, so that it has the main heading and is there even if empty. */
  readonly first = input(false);

  protected services = computed(() =>
    this.bookings
      .services()
      .filter(({ category }) => category?.name === this.section().category)
      .map((service) => ({
        id: service.id,
        name: service.name,
        description: service.description,
        about: this.section().about?.[service.variations[0]?.sku],
        time: service.duration_minutes ? `${service.duration_minutes} minutes` : '',
        price: priceText(service),
        variation: service.variations[0]?.id,
        canBook: this.bookings.canBook(service),
        whatsApp: this.shop.whatsApp(
          `Hello ${this.store.name}, I would like to book: ${service.name}.`,
        ),
      })),
  );
}
