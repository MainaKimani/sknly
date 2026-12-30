import { Component, input, signal } from '@angular/core';

/**
 * One line to fill in, with its name over it and help, or what is wrong, under it. A password can be
 * shown and hidden again.
 */
@Component({
  selector: 'app-form-field',
  template: `
    <div class="field">
      <label [for]="name()">{{ label() }}</label>
      <input
        [id]="name()"
        [name]="name()"
        [type]="isShown() ? 'text' : type()"
        [value]="value()"
        [required]="!optional()"
        [autocomplete]="fill()"
        maxlength="255"
        [attr.aria-invalid]="!!problem() || null"
        [attr.aria-describedby]="name() + '-help'"
      />
      @if (type() === 'password') {
        <button
          type="button"
          [attr.aria-label]="(isShown() ? 'Hide: ' : 'Show: ') + label()"
          [attr.aria-controls]="name()"
          (click)="isShown.set(!isShown())"
        >
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" />
            <circle cx="12" cy="12" r="2.75" />
            @if (isShown()) {
              <path d="M4 20L20 4" />
            }
          </svg>
        </button>
      }
      <p [id]="name() + '-help'" [class.problem]="problem()">{{ problem() || help() }}</p>
    </div>
  `,
  styles: `
    /* Inside the end of the box. */
    button {
      position: relative;
      display: grid;
      place-items: center;
      width: 3.25rem;
      height: 3.25rem;
      margin: -3.25rem 0 0 auto;
      padding: 0;
      border: 0;
      background: none;
      color: var(--ink-soft);
    }
    button:hover {
      color: var(--ink);
    }
    input:has(+ button) {
      padding-right: 3.25rem;
    }
  `,
})
export class FormField {
  readonly name = input.required<string>();
  readonly label = input.required<string>();
  readonly type = input('text');
  /** What the browser may fill in by itself. */
  readonly fill = input('off');
  readonly help = input('');
  readonly value = input('');
  readonly optional = input(false);
  readonly problem = input<string>();
  protected isShown = signal(false);
}
