import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Page, Product } from '../../shared/catalogue';
import { collectionRequest } from '../../shared/collections';
import { CONTENT, SectionOf } from '../../shared/content';
import { ProductCard } from '../product-card';

@Component({
  selector: 'app-products-row',
  imports: [ProductCard, RouterLink],
  template: `
    @if (products().length) {
      <section class="section wrap" [attr.aria-labelledby]="section().collection">
        <div class="top">
          <h2 [id]="section().collection">{{ section().heading }}</h2>
          <a class="link" [routerLink]="['/collections', section().collection]">
            See all<span class="hidden"> of {{ section().heading }}</span>
          </a>
        </div>
        <ul class="shelf">
          @for (product of products(); track product.id) {
            <li><app-product-card [product]="product" /></li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    .top {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 0 2rem;
      margin-bottom: 1.5rem;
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
