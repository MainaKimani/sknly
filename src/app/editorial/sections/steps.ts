import { Component, input } from '@angular/core';
import { SectionOf } from '../../shared/content';

/** What happens, in the order that it happens. */
@Component({
  selector: 'app-steps',
  template: `
    <section class="section wrap" aria-labelledby="steps">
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
    section {
      text-align: center;
    }
    ol {
      display: grid;
      gap: 2.5rem clamp(2rem, 5vw, 5rem);
      margin-block: clamp(2rem, 4vw, 3.5rem);
      list-style: none;
      counter-reset: step;
    }
    li {
      counter-increment: step;
    }
    li::before {
      content: counter(step);
      display: block;
      margin-bottom: 0.75rem;
      color: var(--primary);
      font: 400 3.5rem/1 var(--font-display);
    }
    h3 {
      margin-bottom: 0.5rem;
      font: 400 1.5rem/1.2 var(--font-display);
    }
    li p {
      max-width: 22rem;
      margin-inline: auto;
    }
    @media (min-width: 48rem) {
      ol {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
  `,
})
export class Steps {
  readonly section = input.required<SectionOf<'steps'>>();
}
