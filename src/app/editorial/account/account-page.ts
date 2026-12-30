import { Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Account } from '../../shared/account';
import { PageInfo } from '../../shared/page-info';
import { Sending, typedIn } from '../../shared/sending';
import { FormField } from '../form-field';
import { MyAddresses } from './my-addresses';
import { MyDetails } from './my-details';
import { MyOrders } from './my-orders';

/** The shopper's account, or the way into it. */
@Component({
  selector: 'app-account-page',
  imports: [FormField, MyAddresses, MyDetails, MyOrders, RouterLink],
  template: `
    <div class="wrap page">
      @if (account.me(); as me) {
        <header>
          <h1>Hello, {{ me.name }}</h1>
          <button type="button" class="link" [disabled]="sending.now()" (click)="signOut()">
            Sign out
          </button>
        </header>
        @if (sending.problems()['detail']; as problem) {
          <p class="problem" role="alert">{{ problem }}</p>
        }
        <div class="parts">
          <app-my-orders />
          <div>
            <app-my-addresses [me]="me" />
            <app-my-details [me]="me" />
          </div>
        </div>
      } @else if (account.failed()) {
        <h1>Your account</h1>
        <p class="lead">It could not be loaded.</p>
        <button type="button" class="button" (click)="account.load()">Try again</button>
      } @else if (account.isReady()) {
        <div class="narrow">
          <h1>Sign in</h1>
          <p class="lead">To see your orders, and have your address filled in at checkout.</p>
          <form (submit)="signIn($event)">
            <app-form-field name="email" label="Email" type="email" fill="username" />
            <app-form-field
              name="password"
              label="Password"
              type="password"
              fill="current-password"
            />
            @if (sending.problems()['detail']; as problem) {
              <p class="problem" role="alert">{{ problem }}</p>
            }
            <button type="submit" class="button" [disabled]="sending.now()">
              {{ sending.now() ? 'Signing in…' : 'Sign in' }}
            </button>
          </form>
          <p class="ways">
            <a class="link" routerLink="/account/new">Create an account</a>
            <a class="link" routerLink="/account/forgot">I forgot my password</a>
          </p>
          <p class="soft">You can also order without an account.</p>
        </div>
      }
    </div>
  `,
  styleUrl: './account.css',
  styles: `
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.5rem 2rem;
    }
    .parts,
    .parts > div {
      display: grid;
      gap: 3.5rem;
      align-content: start;
      min-width: 0;
    }
    .parts {
      margin-top: 2.5rem;
    }
    .ways {
      display: flex;
      flex-wrap: wrap;
      gap: 0 2rem;
      margin-top: 1rem;
    }
    @media (min-width: 60rem) {
      .parts {
        grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
        gap: 5rem;
      }
    }
  `,
})
export class AccountPage {
  private router = inject(Router);
  protected account = inject(Account);
  protected sending = new Sending();
  /** Where they were going, from the address. */
  readonly next = input<string>();

  constructor() {
    const info = inject(PageInfo);
    info.set('Your account');
    info.hide();
  }

  protected async signIn(event: Event): Promise<void> {
    const typed = typedIn(event);
    const isIn = await this.sending.run(() => this.account.signIn(typed));
    // One of the store's own pages, and nothing else that a link may say.
    if (isIn && this.next() === '/checkout') await this.router.navigateByUrl('/checkout');
  }

  protected signOut = () => this.sending.run(() => this.account.signOut());
}
