import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Account } from '../../shared/account';
import { PageInfo } from '../../shared/page-info';
import { NOT_THE_SAME, Sending, typedIn } from '../../shared/sending';
import { NewPassword } from './new-password';

/** Where the link in an email leads: choosing the first password, or another one. */
@Component({
  selector: 'app-password-page',
  imports: [NewPassword, RouterLink],
  template: `
    <div class="wrap page">
      <div class="narrow">
        @if (isDead()) {
          <h1>This link does not work</h1>
          <p class="lead" role="status">
            It was used already, or is too old. If you have chosen a password, sign in with it.
          </p>
          <p class="acts">
            <a class="button" routerLink="/account">Sign in</a>
            <a class="link" routerLink="/account/forgot">Send me another link</a>
            <a class="link" routerLink="/account/new">Create an account</a>
          </p>
        } @else if (checked.isLoading()) {
          <p class="lead" role="status">Checking your link…</p>
        } @else {
          <h1>Choose a password</h1>
          <p class="lead">You are signed in once you have.</p>
          <form (submit)="choose($event)">
            <app-new-password [problems]="sending.problems()" />
            @if (sending.problems()['detail']; as problem) {
              <p class="problem" role="alert">{{ problem }}</p>
            }
            <button type="submit" class="button" [disabled]="sending.now()">
              {{ sending.now() ? 'Saving…' : 'Save password' }}
            </button>
          </form>
        }
      </div>
    </div>
  `,
  styleUrl: './account.css',
})
export class PasswordPage {
  private router = inject(Router);
  private account = inject(Account);
  protected sending = new Sending();
  /** After the #, so that no server on the way writes it down. */
  private token = toSignal(inject(ActivatedRoute).fragment);
  /** Asked before they type anything. */
  protected checked = httpResource(() => {
    const token = this.token();
    return token
      ? { url: '/api/shoppers/check-link/', method: 'POST', body: { token } }
      : undefined;
  });
  /** If it could not be checked they may still try, and saving tells. */
  protected isDead = computed(
    () =>
      !this.token() ||
      !!this.sending.problems()['token'] ||
      (this.checked.error() as HttpErrorResponse | undefined)?.status === 400,
  );

  constructor() {
    const info = inject(PageInfo);
    info.set('Choose a password');
    info.hide();
    // Another link, opened in the same tab.
    effect(() => {
      this.token();
      this.sending.problems.set({});
    });
  }

  protected async choose(event: Event): Promise<void> {
    const { password, password_again } = typedIn(event);
    if (password !== password_again) return this.sending.problems.set(NOT_THE_SAME);
    const isIn = await this.sending.run(
      () => this.account.choosePassword(this.token()!, password),
      ['token', 'password'],
    );
    if (isIn) await this.router.navigate(['/account'], { replaceUrl: true });
  }
}
