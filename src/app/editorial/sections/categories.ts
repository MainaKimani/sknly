import { HttpClient } from '@angular/common/http';
import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { Category, Page, photosFor, pictureUrl, Product, slug } from '../../shared/catalogue';
import { SectionOf } from '../../shared/content';

/** Each category that has something to buy, with the photo chosen for it. */
@Component({
  selector: 'app-categories',
  imports: [RouterLink],
  template: `
    @if (tiles.value(); as tiles) {
      @if (tiles.length > 1) {
        <section class="section wrap" aria-labelledby="categories">
          <h2 id="categories">{{ section().heading }}</h2>
          <ul>
            @for (tile of tiles; track tile.id) {
              <li>
                <a [routerLink]="['/shop', tile.slug]">
                  <img [src]="tile.photo" alt="" width="600" height="800" loading="lazy" />
                  <span>{{ tile.name }}</span>
                </a>
              </li>
            }
          </ul>
        </section>
      }
    }
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
      margin-top: 2rem;
    }
    a {
      display: block;
      background: var(--tint);
      text-decoration: none;
    }
    img {
      width: 100%;
      aspect-ratio: 1;
      object-fit: cover;
      object-position: top;
    }
    span {
      display: block;
      padding: 0.875rem 1rem 1rem;
      font: 400 1.375rem/1.2 var(--font-display);
    }
    a:hover span {
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 0.25em;
    }
    @media (min-width: 48rem) {
      ul {
        grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
        gap: 1.25rem;
      }
      span {
        font-size: 1.625rem;
      }
    }
  `,
})
export class Categories {
  private http = inject(HttpClient);
  readonly section = input.required<SectionOf<'categories'>>();
  readonly categories = input.required<Category[]>();

  protected tiles = rxResource({
    params: () => this.categories(),
    stream: ({ params }) =>
      (params.length ? forkJoin(params.map((each) => this.tile(each))) : of([])).pipe(
        map((tiles) => tiles.filter((tile) => tile !== null)),
      ),
  });

  private tile(category: Category) {
    const picture = this.section().pictures[category.name];
    const params = { category: category.id, page_size: 1, ...(picture && { search: picture }) };
    return this.http.get<Page<Product>>('/api/products/', { params }).pipe(
      map(({ results: [product] }) => {
        if (!product?.images.length) return null;
        const photo = pictureUrl(photosFor(product, null)[0].image);
        return { id: category.id, name: category.name, slug: slug(category.name), photo };
      }),
      // One that failed is only left out.
      catchError(() => of(null)),
    );
  }
}
