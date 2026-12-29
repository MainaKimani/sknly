import { HttpClient } from '@angular/common/http';
import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { Category, Page, Product, slug } from '../../shared/catalogue';
import { SectionOf } from '../../shared/content';
import { Pictures } from '../../shared/pictures';
import { Accent } from '../accent';

/** The categories of the content file, each with the photo chosen for it. */
@Component({
  selector: 'app-categories',
  imports: [Accent, RouterLink],
  template: `
    @if (tiles.value(); as tiles) {
      @if (tiles.length) {
        <section class="section wrap" aria-labelledby="categories">
          <header>
            @if (section().brow; as brow) {
              <p class="brow">{{ brow }}</p>
            }
            <h2 id="categories"><app-accent [text]="section().heading" /></h2>
          </header>
          <ul>
            @for (tile of tiles; track tile.name) {
              <li>
                <a [routerLink]="['/shop', tile.slug]">
                  <div class="photo">
                    <img [src]="tile.photo" alt="" width="600" height="800" loading="lazy" />
                  </div>
                  <div class="name">
                    @if (tile.items) {
                      <p>{{ tile.items === 1 ? '1 piece' : tile.items + ' pieces' }}</p>
                    }
                    <h3 class="arrow">{{ tile.name }}</h3>
                  </div>
                </a>
              </li>
            }
          </ul>
        </section>
      }
    }
  `,
  styles: `
    header {
      text-align: center;
    }
    .brow {
      margin-bottom: 0.5rem;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
      margin-top: clamp(1.75rem, 4vw, 3rem);
    }
    a {
      position: relative;
      display: block;
      text-decoration: none;
    }
    .photo {
      aspect-ratio: 3 / 4;
    }
    .photo::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to top,
        rgb(29 14 20 / 0.8),
        rgb(29 14 20 / 0.1) 45%,
        transparent
      );
    }
    .photo img {
      transition: transform 0.7s ease-out;
    }
    a:hover .photo img {
      transform: scale(calc(var(--photo-zoom) * 1.05));
    }
    .name {
      position: absolute;
      inset: auto 1rem 1.125rem;
      color: #fff;
    }
    .name p {
      margin-bottom: 0.25rem;
      color: #e8c5d0;
      font-size: 0.625rem;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      font-variant-numeric: tabular-nums;
    }
    h3 {
      display: flex;
      align-items: end;
      justify-content: space-between;
      gap: 0.5rem;
      font: 300 clamp(1.5rem, 1.1rem + 1.4vw, 2rem) / 1 var(--font-display);
    }
    .arrow::after {
      width: 1rem;
      height: 0.75rem;
      margin-bottom: 0.25rem;
      background: #e8c5d0;
    }
    a:hover h3::after {
      transform: translateX(0.25rem);
    }
    @media (min-width: 56rem) {
      ul {
        grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
        gap: 1.25rem;
      }
      .name {
        inset: auto 1.5rem 1.75rem;
      }
    }
  `,
})
export class Categories {
  private http = inject(HttpClient);
  private pictures = inject(Pictures);
  readonly section = input.required<SectionOf<'categories'>>();
  readonly categories = input.required<Category[]>();

  protected tiles = rxResource({
    params: () => {
      const { pictures } = this.section();
      return Object.entries(pictures).flatMap(([name, search]) => {
        const category = this.categories().find((each) => each.name === name);
        return category ? [{ name, params: { category: category.id, search } }] : [];
      });
    },
    stream: ({ params }) =>
      (params.length
        ? forkJoin(
            params.map(({ name, params }) =>
              forkJoin({
                photo: this.pictures.first({ url: '/api/products/', params }),
                items: this.count(params.category),
              }).pipe(map((found) => ({ ...found, name, slug: slug(name) }))),
            ),
          )
        : of([])
      ).pipe(map((tiles) => tiles.filter(({ photo }) => photo))),
  });

  private count = (category: string) =>
    this.http.get<Page<Product>>('/api/products/', { params: { category, page_size: 1 } }).pipe(
      map(({ total_items }) => total_items),
      catchError(() => of(0)),
    );
}
