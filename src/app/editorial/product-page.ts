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
  Photo,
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
      <article>
        <div class="photos" [class.several]="all().length > 1">
          @if (shown(); as photo) {
            <figure>
              <img
                [src]="pictureUrl(photo.image)"
                [alt]="photo.alt_text || product.name"
                width="600"
                height="800"
                fetchpriority="high"
              />
            </figure>
          } @else {
            <p class="soft">No photo yet</p>
          }
          @if (all().length > 1) {
            <ul class="thumbnails" aria-label="Photos">
              @for (photo of all(); track photo.id) {
                <li>
                  <button
                    type="button"
                    [attr.aria-label]="'Photo ' + ($index + 1) + ' of ' + $count"
                    [attr.aria-current]="photo.id === shown()?.id || null"
                    (click)="shown.set(photo)"
                  >
                    <img
                      [src]="pictureUrl(photo.thumbnail ?? photo.image)"
                      alt=""
                      width="60"
                      height="80"
                    />
                  </button>
                </li>
              }
            </ul>
          }
        </div>

        <div class="facts">
          <p class="kind">
            @if (product.category; as category) {
              <a class="unlined" [routerLink]="['/shop', slug(category.name)]">{{
                category.name
              }}</a>
            }
            @if (sku(); as sku) {
              <span aria-hidden="true">·</span> {{ sku }}
            }
          </p>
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
            <p class="state" aria-live="polite">
              @if (missing(); as missing) {
                Choose a {{ missing.toLowerCase() }} first.
              }
            </p>
            <div class="buy">
              <button type="button" class="button" (click)="add()">
                Add to bag<span>, {{ price() }}</span>
              </button>
            </div>
          }
          @if (ask(); as ask) {
            <a class="button plain ask" [href]="ask" target="_blank" rel="noopener"
              >Ask about it on WhatsApp</a
            >
          }

          @if (product.description || product.measured) {
            <h2>About it</h2>
          }
          @if (product.description) {
            <p class="about">{{ product.description }}</p>
          }
          @if (product.measured) {
            <p class="soft">{{ product.measured }}</p>
          }
          @if (shop.details(); as shop) {
            <details>
              <summary>Delivery and collection</summary>
              <dl>
                @for (zone of shop.delivery_zones; track zone.id) {
                  <div>
                    <dt>{{ zone.name }}</dt>
                    <dd>{{ +zone.fee ? shillings(zone.fee) : 'Free' }}</dd>
                  </div>
                } @empty {
                  <div>
                    <dt>Delivery</dt>
                    <dd>{{ +shop.delivery_fee ? shillings(shop.delivery_fee) : 'Free' }}</dd>
                  </div>
                }
                <div>
                  <dt>Collecting from {{ shop.address || 'the shop' }}</dt>
                  <dd>Free</dd>
                </div>
              </dl>
            </details>
          }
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
    }
    .photos {
      display: grid;
      width: fit-content;
      max-width: 88vw;
      margin-inline: auto;
    }
    figure {
      display: grid;
      place-items: center;
      overflow: hidden;
    }
    figure img {
      width: auto;
      height: min(46svh, 36rem);
      transform: scale(var(--photo-zoom));
    }
    /* One shape for all, so that nothing moves from one photo to the next. */
    .several figure {
      background: var(--well);
    }
    .several figure img {
      aspect-ratio: 3 / 4;
      object-fit: contain;
      object-position: center;
      transform: none;
    }
    /* As wide as the photo above, however many there are. The rest is scrolled to. */
    .thumbnails {
      display: flex;
      gap: 0.5rem;
      width: 0;
      min-width: 100%;
      padding-top: 0.5rem;
      overflow-x: auto;
      overscroll-behavior-x: contain;
      scrollbar-width: thin;
      scrollbar-color: var(--line) transparent;
    }
    .thumbnails li {
      flex: none;
    }
    .thumbnails button {
      display: block;
      padding: 2px;
      border: 2px solid transparent;
      background: none;
      cursor: pointer;
    }
    .thumbnails button:hover {
      border-color: var(--line);
    }
    .thumbnails [aria-current] {
      border-color: var(--accent);
    }
    .thumbnails button:focus-visible {
      outline-offset: -4px;
    }
    .thumbnails img {
      width: 3.75rem;
      height: 5rem;
      object-fit: cover;
    }
    .photos > p {
      margin: auto;
      padding: 8rem 1rem;
    }
    .facts {
      display: grid;
      align-content: start;
      justify-items: start;
      gap: 0.5rem;
      padding: 1.25rem var(--edge) 0;
    }
    h1 {
      font-size: clamp(2rem, 1.4rem + 1.6vw, 2.75rem);
      text-wrap: pretty;
    }
    .kind {
      display: flex;
      gap: 0.5rem;
      color: var(--ink-soft);
      font-size: 0.75rem;
      letter-spacing: 0.06em;
    }
    .price {
      width: 100%;
      padding-bottom: 1.25rem;
      border-bottom: 1px solid var(--line);
      font-size: 1.25rem;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
    }
    .facts h2 {
      margin-top: 1.5rem;
      font: 600 0.8125rem/1.6 var(--font-text);
      letter-spacing: 0.02em;
    }
    .ask {
      width: 100%;
      border-color: var(--line);
    }
    fieldset {
      display: flex;
      flex-wrap: wrap;
      gap: 0.375rem;
      margin-top: 1.25rem;
    }
    legend {
      margin-bottom: 0.5rem;
      color: var(--ink-soft);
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
      min-width: 3.5rem;
      min-height: 3rem;
      padding: 0 1.125rem;
      border: 1px solid var(--line);
      transition: border-color 0.2s;
    }
    label:hover > span {
      border-color: var(--ink);
    }
    label input:checked + span {
      border-color: var(--primary);
      background: var(--primary);
      color: var(--on-primary);
    }
    label input:focus-visible + span {
      outline: 2px solid var(--accent);
      outline-offset: 3px;
    }
    .gone > span,
    .gone:hover > span {
      border-color: var(--line);
      background: linear-gradient(
        to top right,
        transparent calc(50% - 0.5px),
        var(--line) calc(50% - 0.5px) calc(50% + 0.5px),
        transparent calc(50% + 0.5px)
      );
      color: var(--ink-soft);
    }
    .gone input {
      cursor: not-allowed;
    }
    .state {
      min-height: 1.6em;
      color: var(--accent);
      font-weight: 500;
    }
    /* Within reach of the thumb for as long as the product is on the screen. */
    .buy {
      position: sticky;
      bottom: 0;
      z-index: 4;
      width: calc(100% + 2 * var(--edge));
      margin-inline: calc(-1 * var(--edge));
      padding: 0.75rem var(--edge);
      background: var(--paper);
    }
    .buy .button {
      width: 100%;
    }
    .about {
      max-width: 34rem;
    }
    details {
      width: 100%;
      margin-top: 1.25rem;
      border-block: 1px solid var(--line);
    }
    summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 3.5rem;
      list-style: none;
      cursor: pointer;
    }
    summary::-webkit-details-marker {
      display: none;
    }
    summary::after {
      content: '';
      width: 0.875rem;
      height: 0.875rem;
      background:
        linear-gradient(var(--ink), var(--ink)) center / 100% 1px no-repeat,
        linear-gradient(var(--ink), var(--ink)) center / 1px 100% no-repeat;
    }
    details[open] summary::after {
      background: linear-gradient(var(--ink), var(--ink)) center / 100% 1px no-repeat;
    }
    dl {
      padding-bottom: 1.25rem;
      font-size: 0.9375rem;
    }
    dl div {
      display: flex;
      justify-content: space-between;
      gap: 1.5rem;
      padding-block: 0.3125rem;
    }
    dt {
      color: var(--ink-soft);
    }
    dd {
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    section .shelf {
      margin-top: 2rem;
    }
    @media (min-width: 56rem) {
      article {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        width: min(100% - 2 * var(--edge), 80rem);
        margin-inline: auto;
        padding-top: 2rem;
      }
      .photos {
        max-width: 100%;
        align-self: start;
      }
      figure img {
        height: calc(100svh - var(--header) - 6rem - var(--thumbnails, 0rem));
        min-height: 28rem;
        max-height: 42rem;
        object-fit: cover;
        object-position: top;
      }
      .several {
        --thumbnails: 7rem;
      }
      .facts {
        position: sticky;
        top: var(--header);
        align-self: start;
        width: 100%;
        max-width: 34rem;
        padding: 1rem 0 3rem 4rem;
      }
      .buy {
        position: static;
        width: 100%;
        margin: 0;
        padding: 0;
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
  private photos = computed(() => photosFor(this.product()!, this.variation()));
  /** Always in the same order, so that they do not move when one is chosen. */
  protected all = computed(() => photosFor(this.product()!, null));
  private first = computed<Photo | undefined>(() => this.photos()[0]);
  /** The photo of what was chosen, until they look at another. */
  protected shown = linkedSignal(() => this.first());
  protected price = computed(() => {
    const price = this.variation()?.price;
    return price != null ? shillings(price) : priceText(this.product()!);
  });
  /** Known once it is clear which one they want. */
  protected sku = computed(() => this.variation()?.sku);
  protected ask = computed(() => {
    const [product, variation] = [this.product()!, this.variation()];
    const options = variation?.options.map(({ value }) => value).join(', ');
    const what = [product.name, options, variation?.sku].filter(Boolean).join(', ');
    return this.shop.whatsApp(
      `Hello, I would like to ask about this: ${what}\n${this.shop.addressOf(product)}`,
    );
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
    });
  }

  protected choose(attribute: string, value: string): void {
    this.choice.update((choice) => ({ ...choice, [attribute]: value }));
    this.missing.set('');
  }

  protected add(): void {
    const [product, variation] = [this.product()!, this.variation()];
    const open = product.available_options.find(({ attribute }) => !this.choice()[attribute]);
    this.missing.set(open?.attribute ?? '');
    if (!variation) return;
    const [photo] = this.photos();
    this.bag.add(product, variation, photo ? pictureUrl(photo.thumbnail ?? photo.image) : null);
  }
}
