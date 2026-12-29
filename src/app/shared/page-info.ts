import { inject, Injectable, RESPONSE_INIT } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { CONTENT } from './content';

/** What browsers, search engines and shared links say about a page. */
@Injectable({ providedIn: 'root' })
export class PageInfo {
  private title = inject(Title);
  private meta = inject(Meta);
  private store = inject(CONTENT);
  private response = inject(RESPONSE_INIT, { optional: true });

  set(heading?: string, description = this.store.description): void {
    const title = heading ? `${heading} | ${this.store.name}` : this.store.name;
    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.removeTag('name="robots"');
  }

  /** Keeps a shopper's own page out of search engines, until the next page is set. */
  hide(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex' });
  }

  /** Tells search engines and caches, which do not read the page's words. */
  status(status: 404 | 502): void {
    if (this.response) this.response.status = status;
  }
}
