import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Account } from '../../shared/account';
import { PageInfo } from '../../shared/page-info';
import { Sending, typedIn } from '../../shared/sending';
import { AddressFields } from '../address-fields';
import { FormField } from '../form-field';

/** Asking for an account. It opens once the link in the email is used. */
@Component({
  selector: 'app-register-page',
  imports: [AddressFields, FormField, RouterLink],
  template: `
    <div class="wrap page">
      <div class="narrow">
        @if (sentTo(); as email) {
          <h1>Look in your email</h1>
          <p class="lead" role="status">
            We sent a link to {{ email }}. Open it to choose a password. If it is not there in a few
            minutes, look under spam.
          </p>
          <button type="button" class="link" (click)="sentTo.set('')">Use another email</button>
        } @else {
          <h1>Create an account</h1>
          <p class="lead">
            Follow your orders in one place, and check out without typing it all again.
          </p>
          <form (submit)="register($event)">
            <app-form-field
              name="name"
              label="Full name"
              fill="name"
              [problem]="sending.problems()['name']"
            />
            <app-form-field
              name="phone"
              label="Phone"
              type="tel"
              fill="tel"
              help="A Kenyan number, such as 0712 345 678."
              [problem]="sending.problems()['phone']"
            />
            <app-form-field
              name="email"
              label="Email"
              type="email"
              fill="email"
              help="We send a link here, to choose your password."
              [problem]="sending.problems()['email']"
            />
            <fieldset>
              <legend>Delivery address <span class="soft">(optional)</span></legend>
              <app-address-fields
                [optional]="true"
                [(zone)]="zone"
                [problems]="sending.problems()"
              />
            </fieldset>
            @if (sending.problems()['detail']; as problem) {
              <p class="problem" role="alert">{{ problem }}</p>
            }
            <button type="submit" class="button" [disabled]="sending.now()">
              {{ sending.now() ? 'Sending…' : 'Create account' }}
            </button>
          </form>
          <a class="link" routerLink="/account">I have an account already</a>
        }
      </div>
    </div>
  `,
  styleUrl: './account.css',
  styles: `
    legend {
      margin-block: 0.75rem 1rem;
      font: 400 1.5rem/1.2 var(--font-display);
    }
    form + .link {
      margin-top: 1rem;
    }
  `,
})
export class RegisterPage {
  private account = inject(Account);
  protected sending = new Sending();
  protected zone = signal('');
  protected sentTo = signal('');

  constructor() {
    const info = inject(PageInfo);
    info.set('Create an account');
    info.hide();
  }

  protected async register(event: Event): Promise<void> {
    const typed = typedIn(event);
    const body = { ...typed, delivery_zone: (typed['address'] && this.zone()) || null };
    const fields = ['name', 'phone', 'email', 'address', 'delivery_zone'];
    if (await this.sending.run(() => this.account.register(body), fields)) {
      this.sentTo.set(typed['email']);
    }
  }
}
