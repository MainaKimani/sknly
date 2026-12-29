import { httpResource } from '@angular/common/http';
import { afterNextRender, ApplicationRef, Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Category, Page } from '../shared/catalogue';
import { CONTENT } from '../shared/content';
import { PageInfo } from '../shared/page-info';
import { Categories } from './sections/categories';
import { Collections } from './sections/collections';
import { Feature } from './sections/feature';
import { ProductsRow } from './sections/products-row';
import { Rail } from './sections/rail';
import { Visit } from './sections/visit';

/** The sections of the content file, in its order. One with nothing to show hides itself. */
@Component({
  selector: 'app-home',
  imports: [Categories, Collections, Feature, ProductsRow, Rail, Visit],
  template: `
    @for (section of store.home; track $index) {
      @switch (section.type) {
        @case ('rail') {
          <app-rail [section]="section" [categories]="categories()" />
        }
        @case ('categories') {
          <app-categories [section]="section" [categories]="categories()" />
        }
        @case ('products') {
          <app-products-row [section]="section" />
        }
        @case ('collections') {
          <app-collections [section]="section" />
        }
        @case ('feature') {
          <app-feature [section]="section" />
        }
        @case ('visit') {
          <app-visit [section]="section" />
        }
      }
    }
  `,
})
export class Home {
  protected store = inject(CONTENT);
  private asked = httpResource<Page<Category>>(() => '/api/products/categories/?page_size=100');
  protected categories = computed(() => (this.asked.hasValue() ? this.asked.value().results : []));

  constructor() {
    inject(PageInfo).set();
    // The router goes to a section before those above it have loaded and pushed it down.
    const { fragment } = inject(ActivatedRoute).snapshot;
    const app = inject(ApplicationRef);
    afterNextRender(async () => {
      if (!fragment) return;
      await app.whenStable();
      document.getElementById(fragment)?.scrollIntoView();
    });
  }
}
