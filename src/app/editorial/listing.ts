import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Category, Page, Product, slug } from '../shared/catalogue';
import { collectionRequest } from '../shared/collections';
import { CONTENT } from '../shared/content';
import { PageInfo } from '../shared/page-info';
import { FollowsCurrent } from './follows-current';
import { NotFound } from './not-found';
import { ProductCard } from './product-card';

const PER_PAGE = 24;
const SORTS = [
  { value: '', label: 'Newest first' },
  { value: 'price', label: 'Lowest price first' },
  { value: '-price', label: 'Highest price first' },
];

const PRICES = [
  { value: '', label: 'All prices' },
  { value: '-5000', label: 'Up to KSh 5,000' },
  { value: '5000-15000', label: 'KSh 5,000 to 15,000' },
  { value: '15000-', label: 'KSh 15,000 and over' },
];

/** Everything, a category, a collection, or what a search finds. The address says which. */
@Component({
  selector: 'app-listing',
  imports: [FollowsCurrent, NotFound, ProductCard, RouterLink],
  template: `
    @if (isUnknown()) {
      <app-not-found />
    } @else {
      <nav class="wrap trail" aria-label="Where you are">
        <a routerLink="/">Home</a>
        @if (path() === '/shop') {
          <span aria-current="page">Shop</span>
        } @else {
          <a routerLink="/shop">Shop</a>
          <span aria-current="page">{{ heading() }}</span>
        }
      </nav>
      <header>
        <div class="words">
          @if (banner()?.brow; as brow) {
            <p class="brow">{{ brow }}</p>
          }
          <h1>{{ heading() }}</h1>
          @if (banner()?.text; as text) {
            <p class="lead">{{ text }}</p>
          }
          @if (parts.length) {
            <nav class="parts" aria-label="Parts of the shop" [appFollowsCurrent]="path()">
              @for (part of parts; track part.path) {
                <a
                  [routerLink]="part.path"
                  [attr.aria-current]="part.path === path() ? 'page' : null"
                  >{{ part.label }}</a
                >
              }
            </nav>
          }
        </div>
        @if (banner()?.photo; as photo) {
          <img
            [src]="photo"
            alt=""
            width="1200"
            height="900"
            [style.object-position]="banner()?.focus"
          />
        }
      </header>
      <div class="page wrap">
        <div class="tools">
          <p class="soft" aria-live="polite">
            @if (found(); as found) {
              {{ found.total_items === 1 ? '1 item' : found.total_items + ' items' }}
            } @else if (!failed()) {
              Loading…
            }
          </p>
          @if (sizes().length) {
            <fieldset>
              <legend>Size</legend>
              @for (each of sizes(); track each) {
                <button
                  type="button"
                  [attr.aria-pressed]="each === size()"
                  (click)="go({ size: each === size() ? null : each })"
                >
                  {{ each }}
                </button>
              }
            </fieldset>
          }
          @if (canSort()) {
            <form role="search" (submit)="search($event)">
              <input
                name="q"
                type="search"
                autocomplete="off"
                placeholder="Search here"
                aria-label="Search here"
                [value]="q() ?? ''"
              />
            </form>
            <label>
              <span>Price</span>
              <select (change)="go({ price: $any($event.target).value || null })">
                @for (each of prices; track each.value) {
                  <option [value]="each.value" [selected]="each.value === (price() ?? '')">
                    {{ each.label }}
                  </option>
                }
              </select>
            </label>
            <label>
              <span>Order</span>
              <select (change)="go({ sort: $any($event.target).value || null })">
                @for (each of sorts; track each.value) {
                  <option [value]="each.value" [selected]="each.value === (sort() ?? '')">
                    {{ each.label }}
                  </option>
                }
              </select>
            </label>
          }
        </div>

        @if (found(); as found) {
          @if (found.results.length) {
            <ul class="shelf">
              @for (product of found.results; track product.id; let place = $index) {
                <li><app-product-card [product]="product" [eager]="place < 4" /></li>
              }
            </ul>
          } @else {
            <div class="none">
              <p>
                {{
                  q()
                    ? 'Nothing matches “' + q() + '”. Try a shorter word.'
                    : size()
                      ? 'Nothing here in size ' + size() + '.'
                      : price()
                        ? 'Nothing here at that price.'
                        : 'Nothing here at the moment.'
                }}
              </p>
              <a class="button plain" [routerLink]="isNarrowed() ? [] : '/shop'">{{
                isNarrowed() ? 'Clear the filters' : 'Shop everything'
              }}</a>
            </div>
          }
          @if (found.total_pages > 1) {
            <nav class="pages" aria-label="Pages">
              @if (pageNumber() > 1) {
                <a
                  class="button plain"
                  [routerLink]="[]"
                  [queryParams]="{ page: pageNumber() - 1 }"
                  queryParamsHandling="merge"
                  >Previous</a
                >
              }
              <span>Page {{ pageNumber() }} of {{ found.total_pages }}</span>
              @if (pageNumber() < found.total_pages) {
                <a
                  class="button plain"
                  [routerLink]="[]"
                  [queryParams]="{ page: pageNumber() + 1 }"
                  queryParamsHandling="merge"
                  >Next</a
                >
              }
            </nav>
          }
        } @else if (failed()) {
          <div class="none" role="alert">
            <p>The shop could not be loaded. Check your connection and try again.</p>
            <button type="button" class="button" (click)="retry()">Try again</button>
          </div>
        }
      </div>
    }
  `,
  styles: `
    .trail {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 0.5rem;
      padding-block: 0.75rem;
      color: var(--ink-soft);
      font-size: 0.8125rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .trail a {
      text-decoration: none;
    }
    .trail a:hover {
      color: var(--ink);
    }
    .trail a::after {
      content: '›';
      margin-left: 0.5rem;
      opacity: 0.6;
    }
    .trail span {
      color: var(--accent);
    }
    .page {
      padding-bottom: 6rem;
    }
    header {
      background: var(--tint);
      border-bottom: 1px solid var(--line);
    }
    .words {
      display: grid;
      align-content: center;
      gap: 0.875rem;
      padding: clamp(2rem, 5vw, 4rem) var(--edge) 0;
    }
    h1 {
      font-size: clamp(2.5rem, 1.6rem + 2.4vw, 3.75rem);
    }
    .lead {
      max-width: 33rem;
    }
    .parts {
      display: flex;
      gap: 1.75rem;
      margin: 0.75rem calc(-1 * var(--edge)) 0;
      padding-inline: var(--edge);
      overflow-x: auto;
      scrollbar-width: none;
    }
    .parts a {
      flex: none;
      padding-block: 0.875rem;
      border-bottom: 2px solid transparent;
      color: var(--ink-soft);
      font-size: 0.8125rem;
      letter-spacing: 0.08em;
      text-decoration: none;
      text-transform: uppercase;
    }
    .parts a:hover,
    .parts [aria-current] {
      border-color: var(--accent);
      color: var(--ink);
    }
    .parts a:focus-visible {
      outline-offset: -2px;
    }
    header img {
      display: none;
      width: 100%;
      object-fit: cover;
    }
    .tools > p {
      flex: none;
      margin-right: 0.75rem;
    }
    /* Stays under the header, as sizes are what people look for most. */
    .tools {
      position: sticky;
      top: var(--header);
      z-index: 5;
      display: flex;
      align-items: center;
      gap: 0.5rem 1.25rem;
      min-height: 4rem;
      margin-block: 0.75rem 1.25rem;
      border-bottom: 1px solid var(--line);
      background: var(--paper);
      font-size: 0.875rem;
    }
    fieldset {
      display: flex;
      align-items: center;
      min-width: 0;
      margin-left: -0.5rem;
      overflow-x: auto;
      scrollbar-width: none;
    }
    legend {
      position: absolute;
      clip-path: inset(50%);
    }
    fieldset button {
      flex: none;
      min-width: 2.5rem;
      height: 2.75rem;
      padding: 0 0.5rem;
      border: 0;
      background: none;
    }
    fieldset button[aria-pressed='true'] {
      background: var(--primary);
      color: var(--on-primary);
    }
    fieldset button:focus-visible {
      outline-offset: -2px;
    }
    label {
      display: flex;
      flex: none;
      align-items: center;
      gap: 0.75rem;
    }
    form {
      flex: 0 1 12rem;
      min-width: 6rem;
      margin-left: auto;
    }
    form input {
      width: 100%;
      height: 2.75rem;
      padding: 0;
      border: 0;
      border-bottom: 1px solid var(--line);
      border-radius: 0;
      outline: none;
      background: none;
    }
    form input:focus {
      border-color: var(--ink);
    }
    form input::placeholder {
      color: var(--ink-soft);
    }
    label span {
      color: var(--ink-soft);
    }
    select {
      width: clamp(8.5rem, 12.5vw, 11rem);
      height: 2.75rem;
      padding-inline: 0 0.25rem;
      border: 0;
      border-bottom: 1px solid var(--line);
      background-position-x: calc(100% - 0.25rem);
    }
    .none {
      padding-block: 3rem;
    }
    .none p {
      margin-bottom: 1.5rem;
      font-size: 1.125rem;
    }
    .pages {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 1rem 1.5rem;
      margin-top: 5rem;
    }
    /* Two lines on a phone, too tall to stay in sight. */
    @media (max-width: 55.99rem) {
      .tools {
        position: static;
        flex-wrap: wrap;
        padding-block: 0.75rem;
      }
      fieldset {
        margin-left: 0;
      }
      form {
        flex: 1 0 100%;
        order: 1;
        margin: 0;
      }
      label {
        display: block;
        flex: 1;
        order: 2;
        min-width: 0;
      }
      label select {
        width: 100%;
        min-width: 0;
      }
    }
    @media (min-width: 56rem) {
      header:has(img) {
        display: grid;
        grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
      }
      header .words {
        padding-left: max(var(--edge), (100vw - 87.5rem) / 2);
      }
      header img {
        display: block;
        height: 100%;
        max-height: 25rem;
      }
    }
  `,
})
export class Listing {
  private router = inject(Router);
  private store = inject(CONTENT);

  // From the address.
  readonly category = input<string>();
  readonly collection = input<string>();
  readonly q = input<string>();
  readonly size = input<string>();
  readonly sort = input<string>();
  /** The least and the most, as "5000-15000". Either can be missing. */
  readonly price = input<string>();
  readonly page = input<string>();

  protected sorts = SORTS;
  protected prices = PRICES;
  protected isNarrowed = computed(() => !!(this.size() || this.price()));
  /** The parts of the shop that are in the menu. */
  protected parts = this.store.menu.filter(({ path }) => /^\/(shop|collections)\b/.test(path));
  protected path = computed(() => {
    if (this.collection()) return `/collections/${this.collection()}`;
    if (this.category()) return `/shop/${this.category()}`;
    // What a search finds is no part of the shop.
    return this.q() ? '' : '/shop';
  });
  protected banner = computed(() => this.store.banners?.[this.path()]);
  protected pageNumber = computed(() => Math.max(1, Math.trunc(Number(this.page())) || 1));

  private categories = httpResource<Page<Category>>(() =>
    this.category() ? '/api/products/categories/?page_size=100' : undefined,
  );
  private options = httpResource<{ attribute: string; values: string[] }[]>(
    () => '/api/products/options/',
  );

  private theCategory = computed(() =>
    this.categories.hasValue()
      ? this.categories.value().results.find(({ name }) => slug(name) === this.category())
      : undefined,
  );
  private theCollection = computed(() =>
    this.store.collections.find((each) => each.slug === this.collection()),
  );
  protected isUnknown = computed(() => {
    if (this.collection()) return !this.theCollection();
    return !!this.category() && this.categories.hasValue() && !this.theCategory();
  });

  protected heading = computed(() => {
    const name = this.theCategory()?.name ?? this.theCollection()?.name;
    return name ?? (this.q() ? `Results for “${this.q()}”` : 'Shop everything');
  });
  /** Best sellers have an order of their own. */
  protected canSort = computed(() => this.theCollection()?.from !== 'best-sellers');

  private products = httpResource<Page<Product>>(() => {
    const params: Record<string, string | number> = {
      page: this.pageNumber(),
      page_size: PER_PAGE,
    };
    const [q, size, sort] = [this.q(), this.size(), this.sort()];
    if (q) params['search'] = q;
    if (size) params['sizes'] = size;
    if (PRICES.some(({ value }) => value && value === this.price())) {
      const [least, most] = this.price()!.split('-');
      if (least) params['min_price'] = least;
      if (most) params['max_price'] = most;
    }
    if (this.canSort() && SORTS.some(({ value }) => value && value === sort)) {
      params['ordering'] = sort!;
    }
    if (this.collection()) {
      const collection = this.theCollection();
      return collection && collectionRequest(collection, params);
    }
    if (this.category()) {
      const category = this.theCategory();
      if (!category) return undefined;
      params['category'] = category.id;
    }
    return { url: '/api/products/', params };
  });
  protected found = computed(() => (this.products.hasValue() ? this.products.value() : null));
  protected failed = computed(() => this.products.error() ?? this.categories.error());

  /** Only where something shown has a size, so not over skincare. */
  protected sizes = computed(() => {
    const sized = this.found()?.results.some(({ available_options }) =>
      available_options.some(({ attribute }) => attribute === 'Size'),
    );
    if ((!sized && !this.size()) || !this.options.hasValue()) return [];
    return this.options.value().find(({ attribute }) => attribute === 'Size')?.values ?? [];
  });

  constructor() {
    const info = inject(PageInfo);
    effect(() => {
      if (this.isUnknown()) return;
      info.set(this.heading());
      const error = this.failed();
      // A page number past the last one.
      if (error) info.status((error as HttpErrorResponse).status === 404 ? 404 : 502);
    });
  }

  protected search(event: Event): void {
    event.preventDefault();
    const q = String(new FormData(event.target as HTMLFormElement).get('q')).trim();
    this.go({ q: q || null });
  }

  /** Another size or order begins at the first page again. */
  protected go(queryParams: Partial<Record<'q' | 'size' | 'sort' | 'price', string | null>>): void {
    this.router.navigate([], {
      queryParams: { ...queryParams, page: null },
      queryParamsHandling: 'merge',
    });
  }

  protected retry(): void {
    if (this.categories.error()) this.categories.reload();
    this.products.reload();
  }
}
