import { Component, input } from '@angular/core';
import { SectionOf } from '../../shared/content';
import { Accent } from '../accent';
import { SmartLink } from '../smart-link';

/** One thing worth stopping for, with a photo beside it or on its own. */
@Component({
  selector: 'app-feature',
  imports: [Accent, SmartLink],
  template: `
    <section
      [id]="section().id"
      [class.dark]="section().dark"
      [class.split]="section().photo"
      [attr.aria-labelledby]="section().id + '-heading'"
    >
      @if (section().photo; as photo) {
        <img
          [src]="photo"
          alt=""
          width="1200"
          height="900"
          [loading]="first() ? 'eager' : 'lazy'"
          [style.object-position]="section().focus"
        />
      }
      <div class="words">
        @if (section().brow; as brow) {
          <p class="brow">{{ brow }}</p>
        }
        @if (first()) {
          <h1 [id]="section().id + '-heading'"><app-accent [text]="section().heading" /></h1>
        } @else {
          <h2 [id]="section().id + '-heading'"><app-accent [text]="section().heading" /></h2>
        }
        <p class="lead">{{ section().text }}</p>
        @if (section().points; as points) {
          <ul>
            @for (point of points; track point) {
              <li>{{ point }}</li>
            }
          </ul>
        }
        <div class="links">
          <app-smart-link look="button" [link]="section().button" />
          @if (section().more; as more) {
            <app-smart-link look="link onward" [link]="more" />
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    section:not(.dark) {
      background: var(--tint);
    }
    .words {
      display: grid;
      align-content: center;
      justify-items: center;
      gap: 1.5rem;
      padding: clamp(3.5rem, 7vw, 6.5rem) var(--edge);
      text-align: center;
    }
    h1,
    h2 {
      max-width: 18ch;
      font-size: clamp(2.5rem, 1.6rem + 2.6vw, 3.75rem);
      line-height: 1.04;
    }
    .lead {
      max-width: 30rem;
    }
    .split .lead,
    ul {
      color: rgb(from var(--ink) r g b / 0.8);
      font-size: 0.9375rem;
    }
    ul {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem 2rem;
      width: 100%;
      max-width: 32rem;
      padding-bottom: 2.25rem;
      border-bottom: 1px solid var(--line);
    }
    .links {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem 2rem;
    }
    .split .words {
      justify-items: start;
      text-align: left;
    }
    img {
      width: 100%;
      height: 22rem;
      object-fit: cover;
    }
    @media (min-width: 56rem) {
      .split {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        min-height: 37.5rem;
      }
      .split img {
        height: 100%;
        min-height: 0;
        max-height: 44rem;
      }
      .split .words {
        padding-inline: clamp(3rem, 6vw, 6rem);
      }
      /* The words line up with the rest of the page. */
      .split:not(.dark) .words {
        order: -1;
        padding-left: max(var(--edge), (100vw - 87.5rem) / 2);
      }
    }
  `,
})
export class Feature {
  readonly section = input.required<SectionOf<'feature'>>();
  /** Tops the page, so that it has the main heading. */
  readonly first = input(false);
}
