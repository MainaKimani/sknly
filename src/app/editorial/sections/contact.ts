import { Component, computed, inject, input } from '@angular/core';
import { CONTENT, SectionOf } from '../../shared/content';
import { otherDaysOf, weekOf } from '../../shared/hours';
import { Shop } from '../../shared/shop';

/**
 * How to reach the business, where it is and when it is open. All of it is from Blendy: the
 * business's details, its branches and their hours.
 */
@Component({
  selector: 'app-contact',
  template: `
    <section class="section wrap" aria-labelledby="contact">
      <h1 id="contact">{{ section().heading }}</h1>
      <p class="lead">{{ section().text }}</p>
      @if (shop.details(); as details) {
        <ul class="ways">
          @if (whatsApp(); as url) {
            <li>
              <h2>WhatsApp</h2>
              <a class="button" target="_blank" rel="noopener" [href]="url">Message us</a>
            </li>
          }
          @if (details.contact_phone; as phone) {
            <li>
              <h2>Phone</h2>
              <a class="link" [href]="'tel:' + phone">{{ phone }}</a>
            </li>
          }
          @if (details.contact_email; as email) {
            <li>
              <h2>Email</h2>
              <a class="link" [href]="'mailto:' + email">{{ email }}</a>
            </li>
          }
        </ul>
      }
      @if (places().length) {
        <h2 class="where">{{ places().length > 1 ? 'Our branches' : 'Where we are' }}</h2>
        <ul class="places">
          @for (place of places(); track place.id) {
            <li>
              @if (places().length > 1) {
                <h3>{{ place.name }}</h3>
              }
              <address>{{ place.address }}</address>
              @if (place.week.length) {
                <dl>
                  @for (row of place.week; track row.days) {
                    <div>
                      <dt>{{ row.days }}</dt>
                      <dd>{{ row.times }}</dd>
                    </div>
                  }
                </dl>
              }
              @for (day of place.otherDays; track day) {
                <p class="other">{{ day }}</p>
              }
              <p class="acts">
                <a class="link" target="_blank" rel="noopener" [href]="place.map"
                  >Find it on the map<span class="hidden">: {{ place.name }}</span></a
                >
                @if (place.phone && place.phone !== shop.details()?.contact_phone) {
                  <a class="link" [href]="'tel:' + place.phone">{{ place.phone }}</a>
                }
              </p>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .lead {
      max-width: 34rem;
      margin-top: 1rem;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
      gap: 2rem;
      margin-top: 2.5rem;
    }
    .ways {
      padding-top: 2rem;
      border-top: 1px solid var(--line);
    }
    .ways h2 {
      margin-bottom: 0.75rem;
      font-size: 1.625rem;
    }
    .link {
      overflow-wrap: anywhere;
    }
    .where {
      margin-top: clamp(3.5rem, 6vw, 5rem);
    }
    .places {
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
      margin-top: 1.75rem;
    }
    .places li {
      max-width: 44rem;
      padding: clamp(1.5rem, 3vw, 2.25rem);
      border: 1px solid var(--line);
      background: var(--tint);
    }
    h3 {
      margin-bottom: 0.5rem;
      font-weight: 600;
    }
    address {
      font: 300 1.625rem/1.25 var(--font-display);
      font-variant-numeric: lining-nums;
      white-space: pre-line;
    }
    dl {
      margin-top: 1.25rem;
      font-variant-numeric: tabular-nums;
    }
    dl div {
      display: grid;
      grid-template-columns: minmax(7rem, 1fr) 1.6fr;
      gap: 1rem;
      padding-block: 0.5rem;
      border-top: 1px solid var(--line);
    }
    .other {
      margin-top: 0.5rem;
      color: var(--accent);
      font-weight: 500;
    }
    .acts {
      display: flex;
      flex-wrap: wrap;
      gap: 0 1.75rem;
      margin-top: 1rem;
    }
  `,
})
export class Contact {
  private store = inject(CONTENT);
  protected shop = inject(Shop);
  readonly section = input.required<SectionOf<'contact'>>();
  protected whatsApp = computed(() =>
    this.shop.whatsApp(`Hello ${this.store.name}, I have a question.`),
  );

  /** Its branches, or else the business's own address. */
  protected places = computed(() => {
    const shop = this.shop.details();
    if (!shop) return [];
    const own = { id: '', name: shop.name, address: shop.address ?? '', phone: '' };
    const all = shop.branches.length ? shop.branches : [{ ...own, hours: [], other_hours: [] }];
    return all
      .filter(({ address }) => address)
      .map((each) => ({
        ...each,
        week: weekOf(each),
        otherDays: otherDaysOf(each),
        map:
          'https://www.google.com/maps/search/?api=1&query=' +
          encodeURIComponent(`${this.store.name}, ${each.address}`),
      }));
  });
}
