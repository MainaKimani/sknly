import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  isSoldOut,
  linkTo,
  photosFor,
  pictureUrl,
  priceText,
  Product,
  sizesLeft,
} from '../shared/catalogue';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink],
  template: `
    <a [routerLink]="linkTo(product())">
      <div class="photo" [class.gone]="soldOut()">
        @if (photo(); as photo) {
          <img
            [src]="photo"
            alt=""
            width="600"
            height="800"
            [loading]="eager() ? 'eager' : 'lazy'"
          />
        }
      </div>
      <div class="words">
        <h3>{{ product().name }}</h3>
        <p class="price">{{ price() }}</p>
        @if (soldOut()) {
          <p class="soft">Sold out</p>
        } @else if (sizes().length) {
          <p class="soft">{{ sizes().length > 1 ? 'Sizes' : 'Size' }} {{ sizes().join(', ') }}</p>
        }
      </div>
    </a>
  `,
  styles: `
    a {
      display: block;
      text-decoration: none;
    }
    .photo {
      aspect-ratio: 3 / 4;
    }
    .gone img {
      opacity: 0.5;
    }
    .words {
      display: grid;
      gap: 0.125rem;
      padding-top: 0.875rem;
      font-size: 0.875rem;
    }
    a:hover h3 {
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 0.3em;
    }
    .price {
      font-size: 0.9375rem;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class ProductCard {
  readonly product = input.required<Product>();
  /** Seen at once, so not worth waiting to load. */
  readonly eager = input(false);

  protected linkTo = linkTo;
  protected price = computed(() => priceText(this.product()));
  protected soldOut = computed(() => isSoldOut(this.product()));
  protected sizes = computed(() => sizesLeft(this.product()));
  protected photo = computed(() => {
    const [first] = photosFor(this.product(), null);
    return first ? pictureUrl(first.image) : null;
  });
}
