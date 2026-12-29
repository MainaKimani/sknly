import { Component, input } from '@angular/core';
import { SectionOf } from '../../shared/content';

/** What happens, in the order that it happens. */
@Component({
  selector: 'app-steps',
  template: `
    <section class="section wrap" aria-labelledby="steps">
      @if (section().brow; as brow) {
        <p class="brow">{{ brow }}</p>
      }
      <h2 id="steps">{{ section().heading }}</h2>
      <ol>
        @for (step of section().steps; track $index) {
          <li>
            <h3>{{ step.heading }}</h3>
            <p>{{ step.text }}</p>
          </li>
        }
      </ol>
      @if (section().note; as note) {
        <p class="soft">{{ note }}</p>
      }
    </section>
  `,
  styles: `
    .brow {
      margin-bottom: 0.75rem;
    }
    ol {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
      gap: 2.5rem;
      margin-block: clamp(1.75rem, 3vw, 2.5rem) 2.5rem;
      padding-top: clamp(1.75rem, 3vw, 2.5rem);
      border-top: 1px solid var(--line);
      list-style: none;
      counter-reset: step;
    }
    li {
      counter-increment: step;
    }
    li::before {
      content: counter(step, decimal-leading-zero);
      display: block;
      margin-bottom: 0.75rem;
      color: var(--rose);
      font: italic 400 2rem/1 var(--font-display);
      font-variant-numeric: lining-nums;
    }
    h3 {
      margin-bottom: 0.5rem;
      font: 400 1.75rem/1.2 var(--font-display);
    }
    li p {
      max-width: 24rem;
    }
  `,
})
export class Steps {
  readonly section = input.required<SectionOf<'steps'>>();
}
