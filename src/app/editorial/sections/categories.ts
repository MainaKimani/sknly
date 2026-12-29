import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin, map, of } from 'rxjs';
import { Category, slug } from '../../shared/catalogue';
import { SectionOf } from '../../shared/content';
import { Pictures } from '../../shared/pictures';

/** The categories of the content file, each with the photo chosen for it. */
@Component({
  selector: 'app-categories',
  imports: [RouterLink],
  template: `
    @if (tiles.value(); as tiles) {
      @if (tiles.length) {
        <section class="section wrap" aria-labelledby="categories">
          <h2 id="categories">{{ section().heading }}</h2>
          <ul>
            @for (tile of tiles; track tile.name) {
              <li>
                <a [routerLink]="['/shop', tile.slug]">
                  <div class="photo">
                    <img [src]="tile.photo" alt="" width="600" height="800" loading="lazy" />
                  </div>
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
    h2 {
      text-align: center;
    }
    ul {
      display: flex;
      justify-content: center;
      gap: clamp(0.75rem, 4vw, 3.5rem);
      margin-top: clamp(1.75rem, 4vw, 3rem);
    }
    li {
      flex: 0 1 16rem;
    }
    a {
      display: block;
      text-align: center;
      text-decoration: none;
    }
    .photo {
      aspect-ratio: 3 / 4;
    }
    span {
      display: block;
      padding-top: 1rem;
    }
    a:hover span {
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-underline-offset: 0.45em;
    }
  `,
})
export class Categories {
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
              this.pictures
                .first({ url: '/api/products/', params })
                .pipe(map((photo) => ({ name, photo, slug: slug(name) }))),
            ),
          )
        : of([])
      ).pipe(map((tiles) => tiles.filter(({ photo }) => photo))),
  });
}
