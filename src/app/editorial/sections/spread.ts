import { Component, input } from '@angular/core';
import { SectionOf } from '../../shared/content';
import { SmartLink } from '../smart-link';

@Component({
  selector: 'app-spread',
  imports: [SmartLink],
  template: `
    <section class="section wrap" [attr.aria-label]="section().label">
      @for (item of section().items; track item.heading) {
        <article class="covered">
          <div class="figure">
            <img
              [src]="item.photo"
              alt=""
              width="1200"
              height="900"
              loading="lazy"
              [style.object-position]="item.focus"
            />
          </div>
          @if (item.brow; as brow) {
            <p class="brow">{{ brow }}</p>
          }
          <h2>{{ item.heading }}</h2>
          <p class="soft">{{ item.text }}</p>
          <app-smart-link look="link onward" [link]="item.link" />
        </article>
      }
    </section>
  `,
  styles: `
    section {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
      gap: 3.5rem clamp(2rem, 4vw, 4rem);
    }
    .figure {
      margin-bottom: 1.5rem;
      overflow: hidden;
    }
    img {
      width: 100%;
      aspect-ratio: 4 / 3;
      object-fit: cover;
      transition: transform 0.7s ease-out;
    }
    article:hover img {
      transform: scale(1.03);
    }
    h2 {
      transition: color 0.2s;
    }
    article:hover h2 {
      color: var(--accent);
    }
    h2 {
      margin-block: 0.375rem 0.5rem;
      font-size: clamp(1.875rem, 1.5rem + 1vw, 2.375rem);
    }
    .soft {
      max-width: 28rem;
      margin-bottom: 0.5rem;
    }
  `,
})
export class Spread {
  readonly section = input.required<SectionOf<'spread'>>();
}
