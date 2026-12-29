import { httpResource } from '@angular/common/http';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { linkTo, Page, photosFor, pictureUrl, priceText, Product } from '../shared/catalogue';

/** The first products for what is being typed, or the newest while nothing is. */
@Component({
  selector: 'app-found',
  imports: [RouterLink],
  template: `
    @if (page(); as page) {
      <div class="line">
        <p class="soft" aria-live="polite">
          {{ q() ? page.total_items + (page.total_items === 1 ? ' piece' : ' pieces') : 'New in' }}
        </p>
        @if (page.total_items) {
          <a class="unlined" routerLink="/shop" [queryParams]="q() ? { q: q() } : null"
            >See all in the shop</a
          >
        }
      </div>
      <ul>
        @for (product of page.results; track product.id) {
          <li>
            <a [routerLink]="linkTo(product)">
              <div class="photo">
                @if (photo(product); as photo) {
                  <img [src]="photo" alt="" width="300" height="375" />
                }
              </div>
              <p class="kind">{{ product.category?.name }}</p>
              <p class="name">{{ product.name }}</p>
              <p class="soft">{{ price(product) }}</p>
            </a>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host {
      display: block;
      min-height: 20rem;
      margin-top: 1.5rem;
    }
    .line {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.25rem;
      font-size: 0.75rem;
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }
    .line a {
      color: var(--accent);
    }
    ul {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.5rem;
      font-size: 0.75rem;
    }
    li a {
      display: block;
      text-decoration: none;
    }
    .photo {
      aspect-ratio: 4 / 5;
      margin-bottom: 0.75rem;
    }
    img {
      transition: transform 0.5s;
    }
    li a:hover img {
      transform: scale(calc(var(--photo-zoom) * 1.05));
    }
    .kind,
    li a:hover .name {
      color: var(--accent);
    }
    .name {
      overflow: hidden;
      font: 400 1.125rem/1.4 var(--font-display);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    @media (min-width: 48rem) {
      ul {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }
  `,
})
export class Found {
  readonly q = input.required<string>();

  private asked = httpResource<Page<Product>>(() => ({
    url: '/api/products/',
    params: { page_size: 4, ...(this.q() && { search: this.q() }) },
  }));
  protected page = computed(() => (this.asked.hasValue() ? this.asked.value() : null));
  protected linkTo = linkTo;
  protected price = priceText;
  protected photo(product: Product): string | null {
    const [first] = photosFor(product, null);
    return first ? pictureUrl(first.thumbnail ?? first.image) : null;
  }
}
