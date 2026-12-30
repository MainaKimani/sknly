import { HttpErrorResponse } from '@angular/common/http';
import { afterRenderEffect, ElementRef, inject, signal } from '@angular/core';

/** Names what is sent, so that sending it again after the internet dropped counts once. */
export class Attempt {
  private body = '';
  private key = '';

  headers(body: object): { 'Idempotency-Key': string } {
    const text = JSON.stringify(body);
    if (text !== this.body || !this.key) {
      this.body = text;
      // Not randomUUID, which browsers keep from pages without https.
      this.key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (each) =>
        each.toString(16).padStart(2, '0'),
      ).join('');
    }
    return { 'Idempotency-Key': this.key };
  }

  /** It was done, or refused. The next one is new, even if it is the same. */
  over(): void {
    this.key = '';
  }
}

export type Problems = Record<string, string>;

/** What Blendy found wrong, by field. What belongs to no field shown is in `detail`. */
export function problemsIn({ status, error }: HttpErrorResponse, fields: string[]): Problems {
  if (status === 429) return { detail: 'That was tried too often. Wait a while, or message us.' };
  if (status !== 400 || !error || typeof error !== 'object') {
    return { detail: 'It did not go through. Check your connection and try again.' };
  }
  const problems: Problems = {};
  for (const [name, said] of Object.entries(error)) {
    const words = [said].flat(3).filter((each) => typeof each === 'string');
    problems[fields.includes(name) ? name : 'detail'] =
      words.join(' ') || 'This cannot be done online. Message us instead.';
  }
  return problems;
}

/** One form on its way to Blendy: whether it is being sent, and what was wrong with it. */
export class Sending {
  readonly now = signal(false);
  readonly problems = signal<Problems>({});

  /** Goes to the first field with a problem. Made where a component is, as in its constructor. */
  constructor() {
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      if (Object.keys(this.problems()).length) {
        page.querySelector<HTMLElement>('[aria-invalid]')?.focus();
      }
    });
  }

  /** Whether it went through. The fields are those that show their own problem. */
  async run(send: () => Promise<unknown>, fields: string[] = []): Promise<boolean> {
    if (this.now()) return false;
    this.now.set(true);
    this.problems.set({});
    try {
      await send();
      return true;
    } catch (error) {
      if (!(error instanceof HttpErrorResponse)) throw error;
      this.problems.set(problemsIn(error, fields));
      return false;
    } finally {
      this.now.set(false);
    }
  }
}

/** What is wrong if a new password was not typed the same twice, by the second field's name. */
export const NOT_THE_SAME = { password_again: 'This is not the same as the password above.' };

/** What was typed in a form, without spaces around it. Passwords stay as they are. */
export function typedIn(event: Event): Record<string, string> {
  event.preventDefault();
  const form = new FormData(event.target as HTMLFormElement);
  return Object.fromEntries(
    [...form].map(([name, value]) => [
      name,
      name.includes('password') ? String(value) : String(value).trim(),
    ]),
  );
}
