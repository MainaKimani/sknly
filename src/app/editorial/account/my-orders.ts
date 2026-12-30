import { httpResource } from '@angular/common/http';
import { Component, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { longDay } from '../../shared/bookings';
import { Page, pictureUrl, shillings } from '../../shared/catalogue';
import { ListedOrder, whereItIs } from '../../shared/orders';

@Component({
  selector: 'app-my-orders',
  imports: [RouterLink],
  template: `
    <section aria-labelledby="orders">
      <h2 id="orders">Your orders</h2>
      @if (shown(); as found) {
        <ul>
          @for (order of found.results; track order.token) {
            <li class="covered">
              <div>
                <h3>
                  <a [routerLink]="['/orders', order.token]">Order {{ order.number }}</a>
                </h3>
                <p class="soft">{{ longDay(order.created_at) }}</p>
                <p class="soft">{{ names(order) }}</p>
              </div>
              <div class="end">
                <p>{{ shillings(order.total_amount) }}</p>
                <p class="where">{{ whereItIs(order) }}</p>
              </div>
              <div class="photos">
                @for (item of order.items.slice(0, 4); track item.id) {
                  @if (item.photo) {
                    <div class="photo">
                      <img [src]="pictureUrl(item.photo)" alt="" width="48" height="64" />
                    </div>
                  }
                }
              </div>
            </li>
          } @empty {
            <li class="none">
              <p>Nothing yet. What you order with this email shows here.</p>
              <a class="link" routerLink="/shop">Shop everything</a>
            </li>
          }
        </ul>
        @if (found.total_pages > 1) {
          <p class="acts">
            @if (page() > 1) {
              <button type="button" class="link" (click)="page.set(page() - 1)">Newer</button>
            }
            <span class="soft">Page {{ page() }} of {{ found.total_pages }}</span>
            @if (page() < found.total_pages) {
              <button type="button" class="link" (click)="page.set(page() + 1)">Older</button>
            }
          </p>
        }
      } @else if (asked.error()) {
        <p>They could not be loaded.</p>
        <button type="button" class="link" (click)="asked.reload()">Try again</button>
      }
    </section>
  `,
  styleUrl: './account.css',
  styles: `
    li {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.75rem 1.5rem;
      padding-block: 1.25rem;
      border-top: 1px solid var(--line);
    }
    li:last-child {
      border-bottom: 1px solid var(--line);
    }
    .none {
      display: block;
    }
    h3 {
      font-weight: 600;
    }
    h3 a {
      text-decoration: none;
    }
    li:hover h3 a {
      color: var(--accent);
    }
    .soft {
      font-size: 0.875rem;
    }
    .end {
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
    .where {
      color: var(--accent);
      font-size: 0.875rem;
      font-weight: 500;
    }
    .photos {
      display: flex;
      grid-column: 1 / -1;
      gap: 0.5rem;
    }
    .photos:empty {
      display: none;
    }
    .photo {
      width: 3rem;
      aspect-ratio: 3 / 4;
    }
    .acts {
      margin-top: 0.75rem;
    }
  `,
})
export class MyOrders {
  protected page = signal(1);
  protected asked = httpResource<Page<ListedOrder>>(
    () => `/api/shoppers/me/orders/?page=${this.page()}`,
  );
  /** Stays while the next page is on its way. */
  protected shown = linkedSignal<Page<ListedOrder> | null, Page<ListedOrder> | null>({
    source: () => (this.asked.hasValue() ? this.asked.value() : null),
    computation: (now, before) => now ?? (this.asked.error() ? null : (before?.value ?? null)),
  });

  protected longDay = longDay;
  protected shillings = shillings;
  protected pictureUrl = pictureUrl;
  protected whereItIs = whereItIs;
  protected names = ({ items }: ListedOrder) =>
    items.map(({ product_name }) => product_name).join(', ');
}
