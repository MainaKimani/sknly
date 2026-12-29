import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Page, Product } from '../../shared/catalogue';
import { collectionRequest } from '../../shared/collections';
import { CONTENT, SectionOf } from '../../shared/content';
import { Accent } from '../accent';
import { ProductCard } from '../product-card';

@Component({
  selector: 'app-products-row',
  imports: [Accent, ProductCard, RouterLink],
  template: `
    @if (products().length) {
      <section [class.tinted]="section().tinted" [attr.aria-labelledby]="section().collection">
        <div class="section wrap">
          <div class="top">
            <div>
              @if (section().brow; as brow) {
                <p class="brow">{{ brow }}</p>
              }
              <h2 [id]="section().collection"><app-accent [text]="section().heading" /></h2>
            </div>
            <a class="link onward" [routerLink]="['/collections', section().collection]">
              See all<span class="hidden"> of {{ section().heading.replaceAll('*', '') }}</span>
            </a>
          </div>
          <ul class="shelf">
            @for (product of products(); track product.id) {
              <li><app-product-card [product]="product" /></li>
            }
          </ul>
        </div>
      </section>
    }
  `,
  styles: `
    .tinted {
      background: var(--tint);
    }
    .top {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      justify-content: space-between;
      gap: 0.5rem 2rem;
      margin-bottom: clamp(1.75rem, 4vw, 3rem);
      padding-bottom: 1.25rem;
      border-bottom: 1px solid var(--line);
    }
    .brow {
      margin-bottom: 0.5rem;
    }
  `,
})
export class ProductsRow {
  private store = inject(CONTENT);
  readonly section = input.required<SectionOf<'products'>>();

  private asked = httpResource<Page<Product>>(() => {
    const collection = this.store.collections.find(
      ({ slug }) => slug === this.section().collection,
    );
    return collection && collectionRequest(collection, { page_size: 4 });
  });
  protected products = computed(() => (this.asked.hasValue() ? this.asked.value().results : []));
}
