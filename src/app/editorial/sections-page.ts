import { httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, input } from '@angular/core';
import { Category, Page } from '../shared/catalogue';
import { CONTENT, isDraft } from '../shared/content';
import { PageInfo } from '../shared/page-info';
import { NotFound } from './not-found';
import { Booking } from './sections/booking';
import { Categories } from './sections/categories';
import { Collections } from './sections/collections';
import { Contact } from './sections/contact';
import { Facts } from './sections/facts';
import { Feature } from './sections/feature';
import { Guide } from './sections/guide';
import { Hero } from './sections/hero';
import { ProductsRow } from './sections/products-row';
import { Services } from './sections/services';
import { Spread } from './sections/spread';
import { Steps } from './sections/steps';
import { Visit } from './sections/visit';
import { Words } from './sections/words';

/**
 * The home page, or a page of the content file, with its sections in their order.
 * One with nothing to show hides itself.
 */
@Component({
  selector: 'app-sections-page',
  imports: [
    Booking,
    Categories,
    Collections,
    Contact,
    Facts,
    Feature,
    Guide,
    Hero,
    NotFound,
    ProductsRow,
    Services,
    Spread,
    Steps,
    Visit,
    Words,
  ],
  template: `
    @for (section of sections(); track section) {
      @switch (section.type) {
        @case ('hero') {
          <app-hero [section]="section" />
        }
        @case ('facts') {
          <app-facts [section]="section" />
        }
        @case ('guide') {
          <app-guide [section]="section" />
        }
        @case ('services') {
          <app-services [section]="section" [first]="$first" />
        }
        @case ('booking') {
          <app-booking [section]="section" />
        }
        @case ('steps') {
          <app-steps [section]="section" />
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
          <app-feature [section]="section" [first]="$first" />
        }
        @case ('spread') {
          <app-spread [section]="section" />
        }
        @case ('visit') {
          <app-visit [section]="section" />
        }
        @case ('words') {
          <app-words [section]="section" [first]="$first" />
        }
        @case ('contact') {
          <app-contact [section]="section" />
        }
      }
    } @empty {
      <app-not-found />
    }
  `,
})
export class SectionsPage {
  private store = inject(CONTENT);
  /** From the address. None on the home page. */
  readonly page = input<string>();

  private found = computed(() => this.store.pages.find(({ slug }) => slug === this.page()));
  protected sections = computed(() =>
    this.page() ? (this.found()?.sections ?? []) : this.store.home,
  );

  private asked = httpResource<Page<Category>>(() =>
    this.sections().some(({ type }) => type === 'categories')
      ? '/api/products/categories/?page_size=100'
      : undefined,
  );
  protected categories = computed(() => (this.asked.hasValue() ? this.asked.value().results : []));

  constructor() {
    const info = inject(PageInfo);
    effect(() => {
      const found = this.found();
      if (found) {
        info.set(found.title, found.description);
        if (isDraft(found)) info.hide();
      } else if (!this.page()) info.set();
    });
  }
}
