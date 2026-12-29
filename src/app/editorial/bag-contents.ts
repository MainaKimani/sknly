import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Bag, Line, MOST } from '../shared/bag';
import { linkTo, Product, shillings } from '../shared/catalogue';
import { Shop } from '../shared/shop';

/** What is in the bag, for its page and for the panel at the side. */
@Component({
  selector: 'app-bag-contents',
  imports: [RouterLink],
  template: `
    @if (bag.lines().length) {
      <div aria-live="polite">
        @if (changed()) {
          <p class="note">Some prices have changed since you put these in. You see the new ones.</p>
        }
      </div>
      <ul>
        @for (line of bag.lines(); track line.variation) {
          <li>
            <div class="photo">
              @if (line.photo) {
                <img [src]="line.photo" alt="" width="96" height="128" />
              }
            </div>
            <div>
              <h3>
                <a class="unlined" [routerLink]="link(line)">{{ line.name }}</a>
              </h3>
              @if (line.options) {
                <p class="soft">{{ line.options }}</p>
              }
              @if (gone().has(line.variation)) {
                <p class="note">Sold out. Remove it to go on.</p>
              } @else {
                <div class="quantity" role="group" [attr.aria-label]="'How many of ' + line.name">
                  <button
                    type="button"
                    aria-label="One less"
                    [disabled]="line.quantity === 1"
                    (click)="bag.setQuantity(line.variation, line.quantity - 1)"
                  >
                    −
                  </button>
                  <span aria-live="polite">{{ line.quantity }}</span>
                  <button
                    type="button"
                    aria-label="One more"
                    [disabled]="line.quantity >= most"
                    (click)="bag.setQuantity(line.variation, line.quantity + 1)"
                  >
                    +
                  </button>
                </div>
              }
              <button
                type="button"
                class="remove"
                [attr.aria-label]="'Remove ' + line.name"
                (click)="bag.remove(line.variation)"
              >
                Remove
              </button>
            </div>
            <p class="price">{{ shillings(line.price * line.quantity) }}</p>
          </li>
        }
      </ul>
      <div class="end">
        <p class="total">
          <span>Total</span> <span>{{ shillings(bag.total()) }}</span>
        </p>
        <p class="soft">Without delivery. {{ shop.delivery() }}.</p>
        @if (!gone().size) {
          <a class="button" routerLink="/checkout">Check out</a>
        }
        @if (!gone().size && order(); as order) {
          <a class="link" [href]="order" target="_blank" rel="noopener">Order on WhatsApp</a>
        }
      </div>
    } @else if (bag.isReady()) {
      <p class="empty">There is nothing in it yet.</p>
      <a class="button" routerLink="/shop">Shop everything</a>
    }
  `,
  styles: `
    ul {
      margin-top: 1.5rem;
    }
    li {
      display: grid;
      grid-template-columns: 6rem 1fr auto;
      gap: 1rem 1.25rem;
      padding-block: 1.25rem;
      border-top: 1px solid var(--line);
    }
    .photo {
      aspect-ratio: 3 / 4;
      background: var(--well);
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top;
    }
    h3 {
      font: 500 1.25rem/1.25 var(--font-display);
    }
    .price,
    .total {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .quantity {
      display: inline-flex;
      align-items: center;
      margin-top: 0.75rem;
      border: 1px solid var(--line);
    }
    .quantity span {
      min-width: 2rem;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }
    .quantity button {
      width: 2.75rem;
      height: 2.75rem;
      border: 0;
      background: none;
      font-size: 1.25rem;
    }
    .quantity button:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    .remove {
      display: block;
      min-height: 2.75rem;
      padding: 0;
      border: 0;
      background: none;
      text-decoration: underline;
      text-underline-offset: 0.25em;
    }
    .note {
      margin-top: 0.75rem;
      font-weight: 600;
    }
    .end {
      padding-top: 1.25rem;
      border-top: 1px solid var(--line);
    }
    .total {
      display: flex;
      justify-content: space-between;
      font-size: 1.25rem;
    }
    .end .button {
      width: 100%;
      margin-top: 1.25rem;
    }
    .empty {
      margin: 1rem 0 1.75rem;
    }
  `,
})
export class BagContents {
  private http = inject(HttpClient);
  protected bag = inject(Bag);
  protected shop = inject(Shop);

  /** Variations that cannot be bought any more. */
  protected gone = signal<ReadonlySet<string>>(new Set());
  protected changed = signal(false);
  protected most = MOST;
  protected shillings = shillings;
  protected link = (line: Line) => linkTo({ id: line.product, name: line.name });

  /** For whoever would rather talk to somebody. */
  protected order = computed(() => {
    const lines = this.bag
      .lines()
      .map(
        ({ product, quantity, name, options, sku }) =>
          `${quantity} × ${[name, options, sku].filter(Boolean).join(', ')}\n` +
          this.shop.addressOf({ id: product, name }),
      );
    return this.shop.whatsApp(['Hello, I would like to order:', ...lines].join('\n\n'));
  });

  constructor() {
    effect(() => {
      if (this.bag.isReady()) untracked(() => this.check());
    });
  }

  /** Bags can be weeks old: looks up what each thing costs now, and whether it is left. */
  private check(): void {
    const lines = this.bag.lines();
    const ids = [...new Set(lines.map(({ product }) => product))];
    if (!ids.length) return;
    const asked = ids.map((id) =>
      this.http
        .get<Product>(`/api/products/${encodeURIComponent(id)}/`)
        // Taken off sale. Any other failure says nothing about the product.
        .pipe(catchError(({ status }: HttpErrorResponse) => of(status === 404 ? null : undefined))),
    );
    forkJoin(asked).subscribe((products) => {
      const gone = new Set<string>();
      for (const line of lines) {
        const product = products[ids.indexOf(line.product)];
        if (product === undefined) continue;
        const now = product?.variations.find(({ id }) => id === line.variation);
        if (!now?.in_stock || now.price === null) gone.add(line.variation);
        else if (now.price !== line.price) {
          this.bag.setPrice(line.variation, now.price);
          this.changed.set(true);
        }
      }
      this.gone.set(gone);
    });
  }
}
