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
      <h3>{{ product().name }}</h3>
      <p class="tabular">{{ price() }}</p>
      @if (soldOut()) {
        <p class="soft">Sold out</p>
      } @else if (sizes().length) {
        <p class="soft">{{ sizes().length > 1 ? 'Sizes' : 'Size' }} {{ sizes().join(', ') }}</p>
      }
    </a>
  `,
  styles: `
    a {
      display: block;
      text-decoration: none;
    }
    .photo {
      aspect-ratio: 3 / 4;
      margin-bottom: 0.75rem;
      background: var(--tint);
      overflow: hidden;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top;
    }
    .gone img {
      opacity: 0.55;
    }
    h3 {
      font-weight: 500;
    }
    a:hover h3 {
      text-decoration: underline;
      text-underline-offset: 0.25em;
    }
    p {
      font-size: 0.9375rem;
    }
    .tabular {
      font-weight: 600;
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
