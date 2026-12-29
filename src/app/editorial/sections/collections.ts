import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin, map, of } from 'rxjs';
import { collectionRequest } from '../../shared/collections';
import { CONTENT, SectionOf } from '../../shared/content';
import { Pictures } from '../../shared/pictures';

/** Collections by name alone, as a quiet place between the photos. */
@Component({
  selector: 'app-collections',
  imports: [RouterLink],
  template: `
    @if (collections.value(); as collections) {
      @if (collections.length) {
        <section class="section wrap" aria-labelledby="collections">
          <h2 id="collections">{{ section().heading }}</h2>
          <p class="soft">{{ section().text }}</p>
          <ul>
            @for (each of collections; track each.slug) {
              <li>
                <a class="button plain" [routerLink]="['/collections', each.slug]">{{
                  each.name
                }}</a>
              </li>
            }
          </ul>
        </section>
      }
    }
  `,
  styles: `
    section {
      text-align: center;
    }
    p {
      margin-top: 0.5rem;
    }
    ul {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.75rem;
      margin-top: 2rem;
    }
    .button {
      min-height: 3rem;
      padding-inline: 1.5rem;
      border-color: var(--line);
      font-weight: 400;
    }
  `,
})
export class Collections {
  private store = inject(CONTENT);
  private pictures = inject(Pictures);
  readonly section = input.required<SectionOf<'collections'>>();

  /** Only those with something in them. */
  protected collections = rxResource({
    params: () => {
      const { collections } = this.section();
      return this.store.collections.filter(({ slug }) => collections.includes(slug));
    },
    stream: ({ params }) =>
      (params.length
        ? forkJoin(
            params.map((each) =>
              this.pictures
                .first(collectionRequest(each, {}))
                .pipe(map((photo) => ({ ...each, photo }))),
            ),
          )
        : of([])
      ).pipe(map((found) => found.filter(({ photo }) => photo))),
  });
}
