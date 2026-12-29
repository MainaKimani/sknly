import { HttpErrorResponse } from '@angular/common/http';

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
