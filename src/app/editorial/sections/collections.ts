import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTENT, SectionOf } from '../../shared/content';

/** Collections by name alone, in large letters. */
@Component({
  selector: 'app-collections',
  imports: [RouterLink],
  template: `
    <section aria-labelledby="collections">
      <div class="wrap section">
        <div>
          <h2 id="collections">{{ section().heading }}</h2>
          <p>{{ section().text }}</p>
        </div>
        <ul>
          @for (each of collections(); track each.slug) {
            <li>
              <a [routerLink]="['/collections', each.slug]">{{ each.name }}</a>
            </li>
          }
        </ul>
      </div>
    </section>
  `,
  styles: `
    section {
      background: var(--second);
    }
    .wrap {
      display: grid;
      gap: 2rem;
    }
    h2 {
      font-size: 1.75rem;
    }
    p {
      margin-top: 0.75rem;
    }
    a {
      display: block;
      padding: 0.35rem 0;
      font: 400 clamp(2.125rem, 5.4vw, 4.5rem) / 1.1 var(--font-display);
      text-decoration: none;
    }
    a:hover {
      color: var(--action-strong);
      text-decoration: underline;
      text-decoration-thickness: 2px;
      text-underline-offset: 0.15em;
    }
    @media (min-width: 48rem) {
      .wrap {
        grid-template-columns: 1fr 2fr;
      }
    }
  `,
})
export class Collections {
  private store = inject(CONTENT);
  readonly section = input.required<SectionOf<'collections'>>();
  protected collections = computed(() =>
    this.store.collections.filter(({ slug }) => this.section().collections.includes(slug)),
  );
}
