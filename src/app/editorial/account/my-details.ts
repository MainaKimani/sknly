import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { Account, Me } from '../../shared/account';
import { NOT_THE_SAME, Sending, typedIn } from '../../shared/sending';
import { FormField } from '../form-field';
import { NewPassword } from './new-password';

type Form = 'details' | 'email' | 'password' | 'close';

@Component({
  selector: 'app-my-details',
  imports: [FormField, NewPassword, NgTemplateOutlet],
  template: `
    <section aria-labelledby="details">
      <h2 id="details">Your details</h2>
      @if (said(); as said) {
        <p class="said" role="status">{{ said }}</p>
      }
      @switch (open()) {
        @case ('details') {
          <form (submit)="saveDetails($event)">
            <app-form-field
              name="name"
              label="Full name"
              fill="name"
              [value]="me().name"
              [problem]="sending.problems()['name']"
            />
            <app-form-field
              name="phone"
              label="Phone"
              type="tel"
              fill="tel"
              [value]="me().phone"
              [problem]="sending.problems()['phone']"
            />
            <ng-container
              [ngTemplateOutlet]="end"
              [ngTemplateOutletContext]="{ $implicit: 'Save' }"
            />
          </form>
        }
        @case ('email') {
          <form (submit)="saveEmail($event)">
            <app-form-field
              name="email"
              label="New email"
              type="email"
              fill="email"
              help="It changes once you open the link that we send there."
              [problem]="sending.problems()['email']"
            />
            <app-form-field
              name="password"
              label="Your password"
              type="password"
              fill="current-password"
              [problem]="sending.problems()['password']"
            />
            <ng-container
              [ngTemplateOutlet]="end"
              [ngTemplateOutletContext]="{ $implicit: 'Send the link' }"
            />
          </form>
        }
        @case ('password') {
          <form (submit)="savePassword($event)">
            <app-form-field
              name="password"
              label="Your password now"
              type="password"
              fill="current-password"
              [problem]="sending.problems()['password']"
            />
            <app-new-password
              name="new_password"
              label="New password"
              help="Other phones and computers are signed out."
              [problems]="sending.problems()"
            />
            <ng-container
              [ngTemplateOutlet]="end"
              [ngTemplateOutletContext]="{ $implicit: 'Change password' }"
            />
          </form>
        }
        @case ('close') {
          <form (submit)="close($event)">
            <p>
              Your account and saved addresses are removed for good. We keep our records of what you
              bought.
            </p>
            <app-form-field
              name="password"
              label="Your password"
              type="password"
              fill="current-password"
              [problem]="sending.problems()['password']"
            />
            <ng-container
              [ngTemplateOutlet]="end"
              [ngTemplateOutletContext]="{ $implicit: 'Close my account' }"
            />
          </form>
        }
        @default {
          <dl>
            <dt>Name</dt>
            <dd>{{ me().name }}</dd>
            <dt>Phone</dt>
            <dd>{{ me().phone }}</dd>
            <dt>Email</dt>
            <dd>{{ me().email }}</dd>
          </dl>
          <p class="acts">
            <button type="button" class="link" (click)="show('details')">
              Change name or phone
            </button>
            <button type="button" class="link" (click)="show('email')">Change email</button>
            <button type="button" class="link" (click)="show('password')">Change password</button>
            <button type="button" class="link" (click)="show('close')">Close account</button>
          </p>
        }
      }
      <ng-template #end let-label>
        @if (sending.problems()['detail']; as problem) {
          <p class="problem" role="alert">{{ problem }}</p>
        }
        <p class="acts">
          <button type="submit" class="button" [disabled]="sending.now()">{{ label }}</button>
          <button type="button" class="link" (click)="open.set(null)">Never mind</button>
        </p>
      </ng-template>
    </section>
  `,
  styleUrl: './account.css',
  styles: `
    dl {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 0.5rem 1.5rem;
      margin-bottom: 0.75rem;
      overflow-wrap: anywhere;
    }
    dt {
      color: var(--ink-soft);
    }
    form {
      padding: 1.5rem;
      background: var(--well);
    }
    .said {
      margin-bottom: 1rem;
      font-weight: 500;
    }
  `,
})
export class MyDetails {
  private account = inject(Account);
  readonly me = input.required<Me>();
  protected sending = new Sending();
  protected open = signal<Form | null>(null);
  protected said = signal('');

  protected show(form: Form): void {
    this.sending.problems.set({});
    this.said.set('');
    this.open.set(form);
  }

  private async send(what: () => Promise<unknown>, fields: string[], said: string) {
    if (!(await this.sending.run(what, fields))) return;
    this.open.set(null);
    this.said.set(said);
  }

  protected saveDetails(event: Event) {
    const typed = typedIn(event);
    return this.send(() => this.account.change(typed), ['name', 'phone'], 'Saved.');
  }

  protected saveEmail(event: Event) {
    const typed = typedIn(event);
    return this.send(
      () => this.account.changeEmail(typed),
      ['email', 'password'],
      `Look in the email of ${typed['email']} for a link. Until you open it, nothing changes.`,
    );
  }

  protected async savePassword(event: Event) {
    const { password_again, ...typed } = typedIn(event);
    if (typed['new_password'] !== password_again) return this.sending.problems.set(NOT_THE_SAME);
    return this.send(
      () => this.account.changePassword(typed),
      ['password', 'new_password'],
      'Your password is changed.',
    );
  }

  protected close(event: Event) {
    const { password } = typedIn(event);
    return this.sending.run(() => this.account.close(password), ['password']);
  }
}
