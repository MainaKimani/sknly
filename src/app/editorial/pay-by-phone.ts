import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, input, linkedSignal, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { shillings } from '../shared/catalogue';
import { Attempt, Problems, problemsIn } from '../shared/sending';

/** Asks a phone for the money by M-Pesa, and waits until it is paid. */
@Component({
  selector: 'app-pay-by-phone',
  template: `
    @if (waiting()) {
      <div class="waiting">
        <p class="lead" role="status">Enter your M-Pesa PIN on {{ number() }}</p>
        <p>This page updates by itself once you have paid.</p>
        <button type="button" class="button plain" (click)="stop()">
          I did not get the message
        </button>
      </div>
    } @else {
      <form (submit)="pay($event)">
        @if (failed()) {
          <p class="problem" role="alert">
            The payment did not go through. Try again. If you have paid already, wait a minute: we
            email you once it has arrived.
          </p>
        }
        <div class="field">
          <label for="mpesa">M-Pesa number</label>
          <input
            id="mpesa"
            name="phone"
            type="tel"
            autocomplete="tel"
            required
            [value]="number()"
            [attr.aria-invalid]="!!problems()['phone_number'] || null"
            aria-describedby="mpesa-help"
          />
          <p id="mpesa-help" [class.problem]="problems()['phone_number']">
            {{ problems()['phone_number'] || 'A Safaricom number. We send it a request to pay.' }}
          </p>
        </div>
        @if (problems()['detail']; as problem) {
          <p class="problem" role="alert">{{ problem }}</p>
        }
        <button type="submit" class="button" [disabled]="sending()">
          {{ sending() ? 'Asking…' : 'Pay ' + shillings(amount()) }}
        </button>
      </form>
    }
  `,
  styles: `
    form,
    .waiting {
      display: grid;
      gap: 1rem;
    }
  `,
})
export class PayByPhone {
  /** How often to ask whether it was paid, in milliseconds. */
  static askEvery = 3000;

  private http = inject(HttpClient);
  readonly sale = input.required<string>();
  readonly amount = input.required<string>();
  /** As typed before, if that was on the same page. */
  readonly phone = input('');
  readonly paid = output();
  /** It may have been paid, or have been cancelled. */
  readonly unsure = output();

  /** At first as typed at checkout. The order itself does not show it. */
  protected number = linkedSignal<string>(() => this.phone() || (history.state?.phone ?? ''));
  protected sending = signal(false);
  protected problems = signal<Problems>({});
  /** The payment that is waited for. */
  protected waiting = signal('');
  protected failed = signal(false);
  protected shillings = shillings;
  private attempt = new Attempt();
  private isOpen = true;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.isOpen = false));
  }

  protected async pay(event: Event): Promise<void> {
    event.preventDefault();
    if (this.sending()) return;
    const typed = new FormData(event.target as HTMLFormElement).get('phone');
    this.number.set(String(typed).trim());
    const body = {
      ...{ sale: this.sale(), amount: this.amount(), provider: 'MPESA' },
      phone_number: this.number(),
    };
    this.sending.set(true);
    this.problems.set({});
    this.failed.set(false);
    try {
      const headers = this.attempt.headers(body);
      const { id } = await firstValueFrom(
        this.http.post<{ id: string }>('/api/payments/payments/', body, { headers }),
      );
      this.attempt.over();
      this.wait(id);
    } catch (error) {
      const { status } = error as HttpErrorResponse;
      this.problems.set(problemsIn(error as HttpErrorResponse, ['phone_number']));
      if (status >= 400 && status < 500) this.attempt.over();
      if (status === 400) this.unsure.emit();
    } finally {
      this.sending.set(false);
    }
  }

  private async wait(id: string): Promise<void> {
    this.waiting.set(id);
    const goesOn = () => this.isOpen && this.waiting() === id;
    while (goesOn()) {
      await new Promise((done) => setTimeout(done, PayByPhone.askEvery));
      if (!goesOn()) return;
      try {
        const { status } = await firstValueFrom(
          this.http.get<{ status: string }>(`/api/payments/payments/${id}/status/`),
        );
        if (!goesOn()) return;
        if (status === 'INITIATED' || status === 'PENDING') continue;
        this.waiting.set('');
        if (status === 'SUCCEEDED') this.paid.emit();
        else this.failed.set(true);
      } catch {
        // No internet for a moment. The next round asks again.
      }
    }
  }

  protected stop(): void {
    this.waiting.set('');
    this.failed.set(true);
    this.unsure.emit();
  }
}
