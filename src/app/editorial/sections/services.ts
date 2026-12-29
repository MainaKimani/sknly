import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Bookings } from '../../shared/bookings';
import { priceText } from '../../shared/catalogue';
import { CONTENT, SectionOf } from '../../shared/content';
import { SmartLink } from '../smart-link';
import { Shop } from '../../shared/shop';

/** The services of one category in Blendy. Each is booked in the form, or else on WhatsApp. */
@Component({
  selector: 'app-services',
  imports: [RouterLink, SmartLink],
  template: `
    @if (services().length || first()) {
      <section aria-labelledby="services">
        @if (section().art; as art) {
          <img [src]="art" alt="" width="800" height="800" loading="lazy" />
        }
        <div class="wrap section">
          <div>
            @if (first()) {
              <h1 id="services">{{ section().heading }}</h1>
            } @else {
              <h2 id="services">{{ section().heading }}</h2>
            }
            <p>{{ section().text }}</p>
            @if (section().more; as more) {
              <app-smart-link [link]="more" />
            }
          </div>
          <ul class="list">
            @for (service of services(); track service.id) {
              <li>
                <h3>{{ service.name }}</h3>
                <p>{{ service.facts }}</p>
                @if (service.about; as about) {
                  <p>{{ about.text }}</p>
                  <ul class="includes" [attr.aria-label]="'What a ' + service.name + ' includes'">
                    @for (each of about.includes; track each) {
                      <li>{{ each }}</li>
                    }
                  </ul>
                  <p class="soft">{{ about.note }}</p>
                } @else {
                  <p>{{ service.description }}</p>
                }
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
              </li>
            }
          </ul>
        </div>
      </section>
    }
  `,
  styles: `
    section {
      position: relative;
      background: var(--tint);
      overflow: hidden;
    }
    /* Grows in from the edge, larger than the section. */
    img {
      position: absolute;
      top: -9rem;
      right: -9rem;
      width: 22rem;
      max-width: none;
    }
    .wrap {
      position: relative;
      display: grid;
      gap: 2.5rem;
    }
    h1,
    h2 {
      font-size: clamp(2.25rem, 1.2rem + 3.4vw, 4.25rem);
      line-height: 1.06;
    }
    .wrap > div p {
      max-width: 14rem;
      margin-top: 1rem;
      font-size: 1.125rem;
    }
    .list > li {
      display: grid;
      justify-items: start;
      gap: 0.25rem;
      padding-block: 1.5rem 1rem;
      border-top: 1px solid rgb(from var(--primary) r g b / 0.3);
      font-variant-numeric: tabular-nums;
    }
    .button {
      margin-block: 0.75rem 0.5rem;
    }
    .includes {
      display: flex;
      flex-wrap: wrap;
      gap: 0.375rem;
      margin-block: 0.5rem;
    }
    .includes li {
      padding: 0.25rem 0.75rem;
      background: var(--paper);
      font-size: 0.9375rem;
    }
    h3 {
      font: 400 1.75rem/1.2 var(--font-display);
    }
    @media (min-width: 56rem) {
      img {
        inset: 17rem auto auto -9rem;
        width: min(42rem, 48vw);
      }
      .wrap {
        grid-template-columns: minmax(0, 1fr) minmax(0, 32rem);
        min-height: 40rem;
      }
      .wrap > div {
        align-self: start;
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
        facts: [
          service.duration_minutes && `${service.duration_minutes} minutes`,
          priceText(service),
        ]
          .filter(Boolean)
          .join(', '),
        variation: service.variations[0]?.id,
        canBook: this.bookings.canBook(service),
        whatsApp: this.shop.whatsApp(
          `Hello ${this.store.name}, I would like to book: ${service.name}.`,
        ),
      })),
  );
}
