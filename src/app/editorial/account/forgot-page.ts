import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Account } from '../../shared/account';
import { PageInfo } from '../../shared/page-info';
import { Sending, typedIn } from '../../shared/sending';
import { FormField } from '../form-field';

@Component({
  selector: 'app-forgot-page',
  imports: [FormField, RouterLink],
  template: `
    <div class="wrap page">
      <div class="narrow">
        @if (sentTo(); as email) {
          <h1>Look in your email</h1>
          <!-- It is not said whether there is an account. -->
          <p class="lead" role="status">
            If {{ email }} has an account here, a link to choose another password is on its way. If
            it is not there in a few minutes, look under spam.
          </p>
          <button type="button" class="link" (click)="sentTo.set('')">Use another email</button>
        } @else {
          <h1>Forgot your password?</h1>
          <p class="lead">Enter your email, and we send you a link to choose another.</p>
          <form (submit)="send($event)">
            <app-form-field
              name="email"
              label="Email"
              type="email"
              fill="username"
              [problem]="sending.problems()['email']"
            />
            @if (sending.problems()['detail']; as problem) {
              <p class="problem" role="alert">{{ problem }}</p>
            }
            <button type="submit" class="button" [disabled]="sending.now()">
              {{ sending.now() ? 'Sending…' : 'Send the link' }}
            </button>
          </form>
          <a class="link" routerLink="/account">Back to sign in</a>
        }
      </div>
    </div>
  `,
  styleUrl: './account.css',
  styles: `
    form + .link {
      margin-top: 1rem;
    }
  `,
})
export class ForgotPage {
  private account = inject(Account);
  protected sending = new Sending();
  protected sentTo = signal('');

  constructor() {
    const info = inject(PageInfo);
    info.set('Forgot your password?');
    info.hide();
  }

  protected async send(event: Event): Promise<void> {
    const { email } = typedIn(event);
    if (await this.sending.run(() => this.account.forgot(email), ['email'])) {
      this.sentTo.set(email);
    }
  }
}
