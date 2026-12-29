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
        <p class="lead">{{ section().text }}</p>
        <app-smart-link look="button" [link]="section().button" />
      </div>
    </section>
  `,
  styles: `
    section {
      background: var(--tint);
    }
    .wrap {
      display: grid;
      justify-items: center;
      gap: 1.75rem;
      text-align: center;
    }
    h2 {
      max-width: 16ch;
      font-size: clamp(2rem, 1.3rem + 2.2vw, 3.25rem);
      line-height: 1.1;
    }
    p {
      max-width: 35rem;
    }
  `,
})
export class Feature {
  readonly section = input.required<SectionOf<'feature'>>();
}
