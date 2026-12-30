import { Component, computed, input, signal } from '@angular/core';
import { Problems } from '../../shared/sending';
import { FormField } from '../form-field';

/** Blendy's own rules. It also refuses common passwords, and those like the name or email. */
const RULES = [
  { name: 'At least 8 characters', test: (text: string) => [...text].length >= 8 },
  { name: 'A capital letter', test: (text: string) => /\p{Lu}/u.test(text) },
  { name: 'A small letter', test: (text: string) => /\p{Ll}/u.test(text) },
  { name: 'A number', test: (text: string) => /\p{Nd}/u.test(text) },
  { name: 'A symbol, such as ! or -', test: (text: string) => /[^\p{L}\p{N}\s]/u.test(text) },
];

/** A new password, typed twice, with what it needs ticked off while typing. */
@Component({
  selector: 'app-new-password',
  imports: [FormField],
  template: `
    <div>
      <app-form-field
        type="password"
        fill="new-password"
        [name]="name()"
        [label]="label()"
        [help]="help()"
        [problem]="problems()[name()]"
        (input)="typed.set($any($event.target).value)"
      />
      <ul aria-label="What the password needs">
        @for (rule of rules(); track rule.name) {
          <li [class.met]="rule.isMet">
            <svg viewBox="0 0 12 12" aria-hidden="true">
              @if (rule.isMet) {
                <path d="M2 6.5 4.75 9.25 10 3" />
              } @else {
                <circle cx="6" cy="6" r="4" />
              }
            </svg>
            {{ rule.name }}<span class="hidden">{{ rule.isMet ? ', done' : ', not yet' }}</span>
          </li>
        }
      </ul>
    </div>
    <app-form-field
      name="password_again"
      type="password"
      fill="new-password"
      [label]="label() + ' again'"
      [problem]="problems()['password_again']"
    />
  `,
  styles: `
    :host {
      display: grid;
      gap: 1.25rem;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
      gap: 0.25rem 1rem;
      margin-top: 0.75rem;
      font-size: 0.875rem;
    }
    li {
      position: relative;
      display: flex;
      gap: 0.5rem;
      align-items: center;
      color: var(--ink-soft);
    }
    .met {
      color: var(--ink);
      font-weight: 500;
    }
    svg {
      flex: none;
      width: 0.875rem;
      height: 0.875rem;
      fill: none;
      stroke: currentColor;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .met svg {
      color: var(--accent);
      stroke-width: 2;
    }
  `,
})
export class NewPassword {
  /** What it is called when it is sent. The second one is password_again. */
  readonly name = input('password');
  readonly label = input('Password');
  readonly help = input('');
  readonly problems = input<Problems>({});

  protected typed = signal('');
  protected rules = computed(() =>
    RULES.map(({ name, test }) => ({ name, isMet: test(this.typed()) })),
  );
}
