import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Bag } from '../shared/bag';
import {
  canBuy,
  isSoldOut,
  linkTo,
  photosFor,
  pictureUrl,
  priceText,
  Product,
  sizesLeft,
  Variation,
} from '../shared/catalogue';

/**
 * A product, with a button over its photo that puts it in the bag. If there is something to
 * choose, that is asked in the same place. The button comes up under the mouse or the
 * keyboard, and is always there on a touch screen.
 */
@Component({
  selector: 'app-product-card',
  imports: [RouterLink],
  template: `
    <article (mouseleave)="choosing.set(false)">
      <div class="top">
        <a
          class="photo"
          tabindex="-1"
          aria-hidden="true"
          [class.gone]="soldOut()"
          [routerLink]="linkTo(product())"
        >
          @if (photo(); as photo) {
            <img
              [src]="photo"
              alt=""
              width="600"
              height="750"
              [loading]="eager() ? 'eager' : 'lazy'"
            />
          }
        </a>
        @if (soldOut()) {
          <p class="tag">Sold out</p>
        } @else if (choosing()) {
          <div class="add choices" role="group" [attr.aria-label]="'Which ' + product().name + '?'">
            @for (variation of left(); track variation.id) {
              <button type="button" (click)="add(variation)">{{ nameOf(variation) }}</button>
            }
          </div>
        } @else {
          <button
            type="button"
            class="add"
            [attr.aria-label]="'Quick add: ' + product().name"
            (click)="quickAdd($event)"
          >
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 4v16M4 12h16" />
            </svg>
            Quick add
          </button>
        }
      </div>
      <a class="words" [routerLink]="linkTo(product())">
        @if (product().category; as category) {
          <p class="kind">{{ category.name }}</p>
        }
        <h3>{{ product().name }}</h3>
        @if (sizes().length) {
          <p class="soft">{{ sizes().length > 1 ? 'Sizes' : 'Size' }} {{ sizes().join(', ') }}</p>
        } @else if (product().measured) {
          <p class="soft">{{ product().measured }}</p>
        }
        <p class="price">{{ price() }}</p>
      </a>
    </article>
  `,
  styles: `
    .top {
      position: relative;
      overflow: hidden;
    }
    .photo {
      display: block;
      aspect-ratio: 4 / 5;
    }
    .photo img {
      transition: transform 0.7s ease-out;
    }
    .gone img {
      opacity: 0.5;
    }
    .tag {
      position: absolute;
      top: 0.875rem;
      left: 0.875rem;
      padding: 0.25rem 0.625rem;
      background: rgb(from var(--paper) r g b / 0.92);
      font-size: 0.75rem;
      font-weight: 500;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      pointer-events: none;
    }
    .add {
      position: absolute;
      inset: auto 0 0;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-height: 2.75rem;
      padding: 0 0.5rem;
      border: 0;
      background: rgb(from var(--primary) r g b / 0.92);
      color: var(--on-primary);
      font-size: 0.75rem;
      font-weight: 500;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      transition:
        transform 0.3s ease-out,
        background 0.3s;
    }
    button.add:hover {
      background: var(--accent);
    }
    .add .icon {
      width: 0.875rem;
      height: 0.875rem;
    }
    .choices {
      flex-wrap: wrap;
      gap: 0;
    }
    .choices button {
      flex: 1 0 auto;
      min-width: 2.75rem;
      min-height: 2.75rem;
      padding: 0 0.5rem;
      border: 0;
      background: none;
      font-size: 0.75rem;
      letter-spacing: 0.06em;
      transition: background 0.2s;
    }
    .choices button:hover {
      background: var(--accent);
    }
    .add:focus-visible,
    .choices button:focus-visible {
      outline-color: var(--on-primary);
      outline-offset: -4px;
    }
    /* Not for fingers, which cannot hover. */
    @media not (pointer: coarse) {
      .add:not(.choices, :focus-visible) {
        transform: translateY(101%);
      }
      article:hover .add {
        transform: none;
      }
      article:hover .photo img {
        transform: scale(calc(var(--photo-zoom) * 1.04));
      }
      article:hover h3 {
        color: var(--accent);
      }
    }
    .words {
      display: grid;
      justify-items: center;
      gap: 0.375rem;
      padding: 1.25rem 0.25rem 0;
      font-size: 0.8125rem;
      text-align: center;
      text-decoration: none;
    }
    .kind {
      color: var(--accent);
      letter-spacing: 0.12em;
    }
    h3 {
      font: 400 clamp(1.1875rem, 1.05rem + 0.4vw, 1.375rem) / 1.2 var(--font-display);
      text-wrap: balance;
      transition: color 0.2s;
    }
    .price {
      margin-top: 0.25rem;
      font-size: 0.875rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class ProductCard {
  private bag = inject(Bag);
  private injector = inject(Injector);
  readonly product = input.required<Product>();
  /** Seen at once, so not worth waiting to load. */
  readonly eager = input(false);

  protected choosing = signal(false);
  protected left = computed(() => this.product().variations.filter(canBuy));
  protected linkTo = linkTo;
  protected price = computed(() => priceText(this.product()));
  protected soldOut = computed(() => isSoldOut(this.product()));
  protected sizes = computed(() => sizesLeft(this.product()));
  protected photo = computed(() => this.photoOf(null)?.image);

  private photoOf(variation: Variation | null) {
    const [first] = photosFor(this.product(), variation);
    return (
      first && { image: pictureUrl(first.image), small: pictureUrl(first.thumbnail ?? first.image) }
    );
  }

  protected nameOf = ({ options, sku }: Variation) =>
    options.map(({ value }) => value).join(', ') || sku;

  protected quickAdd({ target }: Event): void {
    const [only, ...others] = this.left();
    if (!others.length) return this.add(only);
    const place = (target as Element).closest('article')!;
    this.choosing.set(true);
    // The button that had the keyboard is gone.
    afterNextRender(() => place.querySelector<HTMLElement>('.choices button')?.focus(), {
      injector: this.injector,
    });
  }

  protected add(variation: Variation): void {
    this.bag.add(this.product(), variation, this.photoOf(variation)?.small ?? null);
    this.choosing.set(false);
  }
}
