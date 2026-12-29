import { Component, input } from '@angular/core';
import { SectionOf } from '../../shared/content';

/** A thin line of short facts. */
@Component({
  selector: 'app-facts',
  template: `
    <ul class="wrap">
      @for (fact of section().facts; track fact) {
        <li>
          <span aria-hidden="true">0{{ $index + 1 }}</span
          >{{ fact }}
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      border-bottom: 1px solid var(--line);
    }
    ul {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.75rem 2rem;
      padding-block: 1.375rem;
    }
    li {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      color: var(--ink-soft);
      font-size: 0.75rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }
    span {
      color: var(--rose);
      font: italic 400 1.0625rem/1 var(--font-display);
      letter-spacing: 0;
    }
  `,
})
export class Facts {
  readonly section = input.required<SectionOf<'facts'>>();
}
