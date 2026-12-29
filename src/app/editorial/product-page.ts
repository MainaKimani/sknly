import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Bag } from '../shared/bag';
import {
  Choice,
  chosen,
  firstChoice,
  isLeft,
  isSoldOut,
  Page,
  photosFor,
  pictureUrl,
  priceText,
  Product,
  shillings,
  slug,
} from '../shared/catalogue';
import { PageInfo } from '../shared/page-info';
import { Shop } from '../shared/shop';
import { NotFound } from './not-found';
import { ProductCard } from './product-card';

@Component({
  selector: 'app-product-page',
  imports: [NotFound, ProductCard, RouterLink],
  template: `
    @if (product(); as product) {
      <article class="wrap">
        <div class="photos" [class.single]="photos().length === 1">
          @for (photo of photos(); track photo.id; let place = $index) {
            <img
              [src]="pictureUrl(photo.image)"
              [alt]="photo.alt_text || product.name"
              width="600"
              height="800"
              [attr.fetchpriority]="place ? null : 'high'"
            />
          } @empty {
            <p class="soft">No photo yet</p>
          }
        </div>

        <div class="facts">
          @if (product.category; as category) {
            <a class="link unlined soft" [routerLink]="['/shop', slug(category.name)]">{{
              category.name
            }}</a>
          }
          <h1>{{ product.name }}</h1>
          <p class="price">{{ price() }}</p>

          @for (option of product.available_options; track option.attribute) {
            <fieldset>
              <legend>{{ option.attribute }}</legend>
              @for (value of option.values; track value) {
                @let left = isLeft(product, choice(), option.attribute, value);
                <label [class.gone]="!left">
                  <input
                    type="radio"
                    [name]="option.attribute"
                    [checked]="choice()[option.attribute] === value"
                    [disabled]="!left"
                    (change)="choose(option.attribute, value)"
                  />
                  <span
                    >{{ value }}
                    @if (!left) {
                      <span class="hidden">, sold out</span>
                    }
                  </span>
                </label>
              }
            </fieldset>
          }

          @if (soldOut()) {
            <p class="state">Sold out. Ask us whether more is coming.</p>
          } @else {
            <button type="button" class="button" (click)="add()">Add to bag</button>
          }
          <div aria-live="polite">
            @if (missing(); as missing) {
              <p class="state">Choose a {{ missing.toLowerCase() }} first.</p>
            } @else if (added()) {
              <p class="state">
                Added to your bag. <a class="link" routerLink="/bag">See your bag</a>
              </p>
            }
          </div>
          @if (ask(); as ask) {
            <a class="button plain" [href]="ask" target="_blank" rel="noopener"
              >Ask about it on WhatsApp</a
            >
          }

          @if (product.description) {
            <p class="about">{{ product.description }}</p>
          }
          <dl>
            @if (product.measured) {
              <div>
                <dt>Contents</dt>
                <dd>{{ product.measured }}</dd>
              </div>
            }
            @if (shop.details(); as shop) {
              @for (zone of shop.delivery_zones; track zone.id) {
                <div>
                  <dt>{{ zone.name }}</dt>
                  <dd>{{ +zone.fee ? 'Delivery ' + shillings(zone.fee) : 'Free delivery' }}</dd>
                </div>
              } @empty {
                <div>
                  <dt>Delivery</dt>
                  <dd>{{ +shop.delivery_fee ? shillings(shop.delivery_fee) : 'Free' }}</dd>
                </div>
              }
              <div>
                <dt>Collecting from the shop</dt>
                <dd>Free</dd>
              </div>
            }
          </dl>
        </div>
      </article>

      @if (others().length) {
        <section class="section wrap" aria-labelledby="others">
          <h2 id="others">More {{ product.category!.name.toLowerCase() }}</h2>
          <ul class="shelf">
            @for (other of others(); track other.id) {
              <li><app-product-card [product]="other" /></li>
            }
          </ul>
        </section>
      }
    } @else if (isGone()) {
      <app-not-found />
    } @else {
      <div class="wrap section" aria-live="polite">
        @if (asked.error()) {
          <p>This could not be loaded. Check your connection and try again.</p>
          <button type="button" class="button" (click)="asked.reload()">Try again</button>
        } @else {
          <p>Loading…</p>
        }
      </div>
    }
  `,
  styles: `
    article {
      display: grid;
      gap: 1.5rem;
      padding-block: 0 2rem;
    }
    .photos {
      display: flex;
      margin-inline: -1.25rem;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
    }
    .photos img {
      flex: 0 0 88%;
      width: 88%;
      height: auto;
      max-height: 36rem;
      object-fit: contain;
      scroll-snap-align: start;
    }
    .photos.single img {
      flex-basis: 100%;
      width: 100%;
    }
    .photos p {
      margin: auto;
      padding: 8rem 1rem;
    }
    .facts {
      display: grid;
      align-content: start;
      justify-items: start;
      gap: 0.75rem;
    }
    .facts > .button {
      width: 100%;
    }
    .price {
      font-size: 1.25rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    fieldset {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 0.5rem;
    }
    legend {
      margin-bottom: 0.375rem;
      font-weight: 600;
    }
    label {
      position: relative;
    }
    label input {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      margin: 0;
      opacity: 0;
      cursor: pointer;
    }
    label > span {
      display: grid;
      place-items: center;
      min-width: 3.25rem;
      min-height: 3rem;
      padding: 0 1rem;
      border: 1px solid var(--ink-soft);
    }
    label input:checked + span {
      border-color: var(--ink);
      background: var(--ink);
      color: var(--paper);
    }
    label input:focus-visible + span {
      outline: 3px solid var(--action);
      outline-offset: 3px;
    }
    .gone > span {
      border-color: var(--line);
      color: var(--ink-soft);
      text-decoration: line-through;
    }
    .gone input {
      cursor: not-allowed;
    }
    .state {
      font-weight: 600;
    }
    .about {
      max-width: 36rem;
      margin-top: 1rem;
      font-size: 1.0625rem;
    }
    dl {
      width: 100%;
      margin-top: 0.5rem;
    }
    dl div {
      display: flex;
      justify-content: space-between;
      gap: 1.5rem;
      padding-block: 0.625rem;
      border-top: 1px solid var(--line);
    }
    dd {
      text-align: right;
      white-space: nowrap;
    }
    section .shelf {
      margin-top: 1.75rem;
    }
    @media (min-width: 56rem) {
      article {
        grid-template-columns: minmax(0, 1fr) minmax(22rem, 1fr);
        gap: 4rem;
        padding-top: 2rem;
      }
      .photos {
        display: grid;
        align-self: start;
        margin: 0;
        overflow: visible;
      }
      .photos img,
      .photos.single img {
        width: 100%;
        max-height: 46rem;
      }
      .facts {
        position: sticky;
        top: 7rem;
      }
    }
  `,
})
export class ProductPage {
  private bag = inject(Bag);
  protected shop = inject(Shop);

  /** From the address. */
  readonly id = input.required<string>();

  protected asked = httpResource<Product>(() => `/api/products/${encodeURIComponent(this.id())}/`);
  protected product = computed(() => (this.asked.hasValue() ? this.asked.value() : null));
  protected isGone = computed(
    () => (this.asked.error() as HttpErrorResponse | undefined)?.status === 404,
  );

  protected choice = linkedSignal<Product | null, Choice>({
    source: this.product,
    computation: (product) => (product ? firstChoice(product) : {}),
  });
  private variation = computed(() => {
    const product = this.product();
    return product && chosen(product, this.choice());
  });
  protected soldOut = computed(() => isSoldOut(this.product()!));
  protected photos = computed(() => photosFor(this.product()!, this.variation()));
  protected price = computed(() => {
    const price = this.variation()?.price;
    return price != null ? shillings(price) : priceText(this.product()!);
  });
  protected ask = computed(() => {
    const [product, variation] = [this.product()!, this.variation()];
    const options = variation?.options.map(({ value }) => value).join(', ');
    const what = [product.name, options, variation?.sku].filter(Boolean).join(', ');
    return this.shop.whatsApp(`Hello, I would like to ask about this: ${what}.`);
  });

  private more = httpResource<Page<Product>>(() => {
    const category = this.product()?.category?.id;
    return category ? { url: '/api/products/', params: { category, page_size: 5 } } : undefined;
  });
  protected others = computed(() =>
    this.more.hasValue()
      ? this.more
          .value()
          .results.filter(({ id }) => id !== this.id())
          .slice(0, 4)
      : [],
  );

  /** The option still to choose, once they tried to add it. */
  protected missing = signal('');
  protected added = signal(false);

  protected isLeft = isLeft;
  protected pictureUrl = pictureUrl;
  protected shillings = shillings;
  protected slug = slug;

  constructor() {
    const info = inject(PageInfo);
    effect(() => {
      const product = this.product();
      if (product) info.set(product.name, product.description || undefined);
      else if (this.asked.error() && !this.isGone()) info.status(502);
    });
    // The same page may go on to show another product.
    effect(() => {
      this.id();
      this.missing.set('');
      this.added.set(false);
    });
  }

  protected choose(attribute: string, value: string): void {
    this.choice.update((choice) => ({ ...choice, [attribute]: value }));
    this.missing.set('');
    this.added.set(false);
  }

  protected add(): void {
    const [product, variation] = [this.product()!, this.variation()];
    const open = product.available_options.find(({ attribute }) => !this.choice()[attribute]);
    this.missing.set(open?.attribute ?? '');
    if (!variation) return;
    const [photo] = this.photos();
    this.bag.add(product, variation, photo ? pictureUrl(photo.thumbnail ?? photo.image) : null);
    this.added.set(true);
  }
}
