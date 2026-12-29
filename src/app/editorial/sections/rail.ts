import { httpResource } from '@angular/common/http';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  Category,
  isSoldOut,
  linkTo,
  Page,
  photosFor,
  pictureUrl,
  priceText,
  Product,
} from '../../shared/catalogue';
import { SectionOf } from '../../shared/content';
import { SmartLink } from '../smart-link';

const HANGING = 8;

/** Tall photos edge to edge, like clothes on a rail, that run off the side of the page. */
@Component({
  selector: 'app-rail',
  imports: [RouterLink, SmartLink],
  template: `
    <section aria-labelledby="rail">
      <div class="words">
        <h1 id="rail">{{ section().heading }}</h1>
        <p>{{ section().text }}</p>
        <app-smart-link [link]="section().button" />
      </div>
      @if (hanging().length) {
        <ul class="rail" tabindex="0" aria-label="Some of what we have">
          @for (each of hanging(); track each.id; let place = $index) {
            <li>
              <a [routerLink]="each.link">
                <img
                  [src]="each.photo"
                  alt=""
                  width="600"
                  height="800"
                  [attr.fetchpriority]="place < 2 ? 'high' : null"
                />
                <span>{{ each.name }}<br />{{ each.price }}</span>
              </a>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    section {
      background: var(--tint);
      overflow: hidden;
    }
    .words {
      display: grid;
      justify-items: start;
      gap: 1.25rem;
      padding: 2.25rem 1.25rem;
    }
    h1 {
      font-size: clamp(2.375rem, 4.4vw, 4.25rem);
      line-height: 1.04;
    }
    p {
      max-width: 26rem;
      font-size: 1.125rem;
    }
    .rail {
      display: flex;
      overflow-x: auto;
      scroll-snap-type: x proximity;
      scrollbar-width: thin;
      scrollbar-color: var(--ink) transparent;
    }
    .rail:focus-visible {
      outline-offset: -3px;
    }
    li {
      flex: 0 0 62vw;
      scroll-snap-align: start;
    }
    a {
      display: block;
      text-decoration: none;
    }
    a:focus-visible {
      outline-offset: -3px;
    }
    img {
      width: 100%;
      height: 27rem;
      object-fit: cover;
      object-position: top;
    }
    span {
      display: block;
      padding: 0.75rem 0.875rem 1rem;
      font-size: 0.9375rem;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
    }
    a:hover span {
      text-decoration: underline;
      text-underline-offset: 0.25em;
    }
    @media (min-width: 48rem) {
      section {
        display: grid;
        grid-template-columns: minmax(20rem, 34%) minmax(0, 1fr);
      }
      .words {
        align-content: center;
        padding: 3rem 3rem 3rem max(1.25rem, calc((100vw - 84rem) / 2));
      }
      li {
        flex-basis: clamp(15rem, 21vw, 21rem);
      }
      img {
        height: clamp(28rem, 72vh, 44rem);
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      .rail {
        animation: hang 0.9s cubic-bezier(0.2, 0.7, 0.2, 1);
      }
      @keyframes hang {
        from {
          transform: translateX(18%);
        }
      }
    }
  `,
})
export class Rail {
  readonly section = input.required<SectionOf<'rail'>>();
  readonly categories = input.required<Category[]>();

  private products = httpResource<Page<Product>>(() => {
    const category = this.categories().find(({ name }) => name === this.section().category);
    return category && { url: '/api/products/', params: { category: category.id, page_size: 60 } };
  });

  protected hanging = computed(() => {
    if (!this.products.hasValue()) return [];
    const { first } = this.section();
    const place = ({ variations }: Product) => {
      const found = first.findIndex((sku) => variations.some((each) => each.sku.startsWith(sku)));
      return found < 0 ? first.length : found;
    };
    return this.products
      .value()
      .results.filter((each) => each.images.length && !isSoldOut(each))
      .sort((a, b) => place(a) - place(b))
      .slice(0, HANGING)
      .map((each) => ({
        id: each.id,
        name: each.name,
        price: priceText(each),
        link: linkTo(each),
        photo: pictureUrl(photosFor(each, null)[0].image),
      }));
  });
}
