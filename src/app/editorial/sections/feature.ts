import { Component, input } from '@angular/core';
import { SectionOf } from '../../shared/content';
import { SmartLink } from '../smart-link';

@Component({
  selector: 'app-feature',
  imports: [SmartLink],
  template: `
    <section [id]="section().id" [attr.aria-labelledby]="section().id + '-heading'">
      <div class="wrap section">
        <h2 [id]="section().id + '-heading'">{{ section().heading }}</h2>
        <div>
          <p>{{ section().text }}</p>
          <app-smart-link [link]="section().button" />
        </div>
      </div>
    </section>
  `,
  styles: `
    section {
      background: var(--tint);
    }
    .wrap {
      display: grid;
      gap: 1.5rem 4rem;
    }
    h2 {
      font-size: clamp(2.25rem, 5vw, 4rem);
    }
    p {
      max-width: 34rem;
      margin-bottom: 1.75rem;
      font-size: 1.125rem;
    }
    @media (min-width: 48rem) {
      .wrap {
        grid-template-columns: 1fr 1fr;
        align-items: end;
      }
    }
  `,
})
export class Feature {
  readonly section = input.required<SectionOf<'feature'>>();
}
