import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Account } from '../../shared/account';
import { PageInfo } from '../../shared/page-info';
import { Sending } from '../../shared/sending';

/** Where the link sent to a new email leads. A button, as mail scanners open links too. */
@Component({
  selector: 'app-email-page',
  imports: [RouterLink],
  template: `
    <div class="wrap page">
      <div class="narrow">
        @if (moved(); as email) {
          <h1>Your email is changed</h1>
          <p class="lead" role="status">From now on, sign in with {{ email }}.</p>
          <a class="button" routerLink="/account">Go to your account</a>
        } @else if (!token || sending.problems()['token']) {
          <h1>This link does not work</h1>
          <p class="lead" role="status">
            It was used already, or is too old. You can ask for another in your account.
          </p>
          <a class="button" routerLink="/account">Go to your account</a>
        } @else {
          <h1>Confirm your new email</h1>
          <p class="lead">Your account uses it from then on.</p>
          @if (sending.problems()['detail']; as problem) {
            <p class="problem" role="alert">{{ problem }}</p>
          }
          <button type="button" class="button" [disabled]="sending.now()" (click)="confirm()">
            Confirm
          </button>
        }
      </div>
    </div>
  `,
  styleUrl: './account.css',
})
export class EmailPage {
  private account = inject(Account);
  protected sending = new Sending();
  protected token = inject(ActivatedRoute).snapshot.fragment;
  protected moved = signal('');

  constructor() {
    const info = inject(PageInfo);
    info.set('Confirm your new email');
    info.hide();
  }

  protected confirm = () =>
    this.sending.run(
      async () => this.moved.set(await this.account.confirmEmail(this.token!)),
      ['token'],
    );
}
