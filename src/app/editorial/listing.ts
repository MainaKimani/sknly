import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Category, Page, Product, slug } from '../shared/catalogue';
import { collectionRequest } from '../shared/collections';
import { CONTENT } from '../shared/content';
import { PageInfo } from '../shared/page-info';
import { NotFound } from './not-found';
import { ProductCard } from './product-card';

const PER_PAGE = 24;
const SORTS = [
  { value: '', label: 'Newest first' },
  { value: 'price', label: 'Lowest price first' },
  { value: '-price', label: 'Highest price first' },
];

/** Everything, a category, a collection, or what a search finds. The address says which. */
@Component({
  selector: 'app-listing',
  imports: [NotFound, ProductCard, RouterLink],
  template: `
    @if (isUnknown()) {
      <app-not-found />
    } @else {
      <div class="page wrap">
        <div class="top">
          <h1>{{ heading() }}</h1>

          <p class="soft" aria-live="polite">
            @if (found(); as found) {
              {{ found.total_items === 1 ? '1 item' : found.total_items + ' items' }}
            } @else if (!failed()) {
              Loading…
            }
          </p>
        </div>

        <div class="tools">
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
                      : 'Nothing here at the moment.'
                }}
              </p>
              <a class="button plain" [routerLink]="size() ? [] : '/shop'">{{
                size() ? 'Show all sizes' : 'Shop everything'
              }}</a>
            </div>
          }
          @if (found.total_pages > 1) {
            <nav aria-label="Pages">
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
    .page {
      padding-bottom: 6rem;
    }
    .top {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0.25rem 1.25rem;
      padding-block: clamp(2rem, 5vw, 4rem) 1rem;
    }
    /* Stays under the header, as sizes are what people look for most. */
    .tools {
      position: sticky;
      top: var(--header);
      z-index: 5;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      min-height: 3.5rem;
      margin-bottom: 0.75rem;
      background: var(--paper);
      font-size: 0.9375rem;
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
      flex: none;
      margin-left: auto;
    }
    label span {
      position: absolute;
      clip-path: inset(50%);
    }
    select {
      height: 2.75rem;
      padding: 0;
      border: 0;
      background: var(--paper);
      text-align: right;
    }
    .none {
      padding-block: 3rem;
    }
    .none p {
      margin-bottom: 1.5rem;
      font-size: 1.125rem;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 1rem 1.5rem;
      margin-top: 5rem;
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
  readonly page = input<string>();

  protected sorts = SORTS;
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
    if (this.q()) return `Results for “${this.q()}”`;
    return this.theCategory()?.name ?? this.theCollection()?.name ?? 'Shop everything';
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

  /** Another size or order begins at the first page again. */
  protected go(queryParams: { size?: string | null; sort?: string | null }): void {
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
