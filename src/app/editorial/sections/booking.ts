import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import {
  afterNextRender,
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  Bookings,
  clock,
  daysAfter,
  longDay,
  OfferedService,
  shortDay,
  today,
} from '../../shared/bookings';
import { shillings } from '../../shared/catalogue';
import { CONTENT, SectionOf } from '../../shared/content';
import { Shop } from '../../shared/shop';

/** Days shown at once. */
const DAYS = 14;
/** As many services as Blendy takes for one appointment. */
const MOST = 10;

/**
 * Books straight into the diary in Blendy, which says what is free and has the last
 * word. If customers cannot book by themselves, it sends them to WhatsApp.
 */
@Component({
  selector: 'app-booking',
  template: `
    <section id="book" class="section wrap" aria-labelledby="booking">
      @if (done(); as made) {
        <div class="done" role="status">
          <h2 id="booking" tabindex="-1" #result>
            {{ made.asked ? 'Your request was sent' : 'You are booked' }}
          </h2>
          <p class="lead">{{ made.what }}<br />{{ made.when }}</p>
          <p>
            @if (made.asked) {
              We will answer by email to {{ made.email }}. The time is kept for you until then.
            } @else {
              The details are on their way to {{ made.email }}, with a link to move or cancel.
            }
          </p>
          <button type="button" class="button plain" (click)="done.set(null)">Book another</button>
        </div>
      } @else {
        <h2 id="booking">{{ section().heading }}</h2>
        <p class="soft">{{ section().text }}</p>
        @if (services().length) {
          <form (submit)="book($event)">
            @if (branches().length > 1) {
              <div class="field">
                <label for="branch">Which branch?</label>
                <select id="branch" (change)="branch.set($any($event.target).value)">
                  @for (each of branches(); track each.id) {
                    <option [value]="each.id" [selected]="each.id === branch()">
                      {{ each.name }}
                    </option>
                  }
                </select>
              </div>
            }
            @if (services().length > 1) {
              <fieldset>
                <legend>What would you like?</legend>
                <div class="choices">
                  @for (each of services(); track each.variation) {
                    <label>
                      <input
                        type="checkbox"
                        [checked]="ticked().includes(each.variation)"
                        [disabled]="chosen().length >= most && !ticked().includes(each.variation)"
                        (change)="toggle(each.variation)"
                      />
                      <span>
                        {{ each.name }}
                        <small>{{ facts([each]) }}</small>
                      </span>
                    </label>
                  }
                </div>
              </fieldset>
            }
            @if (problems()['services']; as problem) {
              <p class="problem" role="alert">{{ problem }}</p>
            }

            @if (chosen().length) {
              @if (people().length) {
                <div class="field">
                  <label for="person">Who would you like?</label>
                  <select id="person" (change)="person.set($any($event.target).value)">
                    <option value="" [selected]="!person()">
                      {{ mustPick() ? 'Choose somebody' : 'Anybody who is free' }}
                    </option>
                    @for (each of people(); track each.id) {
                      <option [value]="each.id" [selected]="each.id === person()">
                        {{ each.name }}
                      </option>
                    }
                  </select>
                </div>
              }
              @if (free.error()) {
                <p class="problem" role="alert">The free times could not be loaded.</p>
                <button type="button" class="button plain" (click)="free.reload()">
                  Try again
                </button>
              } @else if (free.hasValue()) {
                <fieldset>
                  <legend>Which day?</legend>
                  <div class="choices days">
                    @for (each of days(); track each.day) {
                      <label>
                        <input
                          type="radio"
                          name="day"
                          [checked]="each.day === day()"
                          (change)="day.set(each.day)"
                        />
                        <span>{{ shortDay(each.day) }}</span>
                      </label>
                    } @empty {
                      <p>Nothing is free from {{ longDay(from()) }} to {{ longDay(until()) }}.</p>
                    }
                  </div>
                  <div class="more">
                    @if (from() > start()) {
                      <button type="button" class="link" (click)="look(-1)">Earlier days</button>
                    }
                    @if (until() < lastDay()) {
                      <button type="button" class="link" (click)="look(1)">Later days</button>
                    }
                  </div>
                </fieldset>
                @if (times().length) {
                  <fieldset>
                    <legend>What time?</legend>
                    <div class="choices times">
                      @for (each of times(); track each) {
                        <label>
                          <input
                            type="radio"
                            name="time"
                            [checked]="each === time()"
                            (change)="time.set(each)"
                          />
                          <span>{{ clock(each) }}</span>
                        </label>
                      }
                    </div>
                  </fieldset>
                }
              } @else if (free.isLoading()) {
                <p class="soft" role="status">Looking for free times…</p>
              }
              @if (problems()['starts_at']; as problem) {
                <p class="problem" role="alert">{{ problem }}</p>
              }
            }

            @if (time()) {
              <fieldset class="details">
                <legend>Your details</legend>
                @for (each of fields; track each.name) {
                  <div class="field">
                    <label [for]="each.name">{{ each.label }}</label>
                    <input
                      required
                      [id]="each.name"
                      [name]="each.name"
                      [type]="each.type"
                      [autocomplete]="each.fill"
                      [attr.aria-invalid]="!!problems()[each.name] || null"
                      [attr.aria-describedby]="each.name + '-help'"
                    />
                    <p [id]="each.name + '-help'" [class.problem]="problems()[each.name]">
                      {{ problems()[each.name] || each.help }}
                    </p>
                  </div>
                }
              </fieldset>
              <div class="end">
                <p class="lead">{{ names() }}<br />{{ longDay(time()) }} at {{ clock(time()) }}</p>
                <p class="soft">{{ facts(chosen()) }}</p>
                @if (problems()['detail']; as problem) {
                  <p class="problem" role="alert">{{ problem }}</p>
                }
                <button type="submit" class="button" [disabled]="sending()">
                  {{ sending() ? 'Sending…' : needsApproval() ? 'Ask for this time' : 'Book' }}
                </button>
              </div>
            }
          </form>
        }
        @if (whatsApp(); as url) {
          <p class="other">
            @if (services().length) {
              Rather talk to us?
            }
            <a
              [class]="services().length ? 'link' : 'button'"
              target="_blank"
              rel="noopener"
              [href]="url"
            >
              Book on WhatsApp
            </a>
          </p>
        }
      }
    </section>
  `,
  styles: `
    section {
      max-width: 50rem;
      text-align: center;
    }
    h2:focus {
      outline: none;
    }
    h2 + p {
      margin-top: 0.75rem;
    }
    form {
      display: grid;
      gap: 2.5rem;
      margin-top: 2.5rem;
    }
    legend,
    .field > label {
      margin: 0 auto 1rem;
      font: 400 1.5rem/1.2 var(--font-display);
    }
    .choices {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.5rem;
    }
    .choices label {
      position: relative;
    }
    .choices input {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      margin: 0;
      opacity: 0;
      cursor: pointer;
    }
    .choices span {
      display: grid;
      place-content: center;
      min-height: 3rem;
      padding: 0.5rem 1.25rem;
      border: 1px solid var(--line);
      font-variant-numeric: tabular-nums;
      transition: border-color 0.2s;
    }
    .choices small {
      font-size: 0.875rem;
    }
    .choices label:hover span {
      border-color: var(--primary);
    }
    .choices input:checked + span {
      border-color: var(--primary);
      background: var(--primary);
      color: var(--on-primary);
    }
    .choices input:focus-visible + span {
      outline: 2px solid var(--ink);
      outline-offset: 2px;
    }
    .choices input:disabled + span {
      opacity: 0.5;
    }
    .days,
    .times {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(6.25rem, 1fr));
    }
    .days p {
      grid-column: 1 / -1;
    }
    .days span,
    .times span {
      padding-inline: 0.25rem;
    }
    @media (max-width: 40rem) {
      .choices:not(.days, .times) label {
        width: 100%;
      }
    }
    .more {
      display: flex;
      justify-content: center;
      gap: 2rem;
      margin-top: 0.75rem;
    }
    .more button {
      padding: 0;
      border: 0;
      background: none;
      text-decoration: underline;
    }
    .field > label {
      display: block;
    }
    select,
    .field input {
      width: 100%;
      max-width: 26rem;
      height: 3.25rem;
      padding: 0 1rem;
      border: 1px solid var(--line);
      border-radius: 0;
      background: var(--paper);
    }
    .field input[aria-invalid] {
      border-color: var(--primary);
    }
    .details {
      width: min(100%, 26rem);
      margin-inline: auto;
      text-align: left;
    }
    .details .field + .field {
      margin-top: 1.25rem;
    }
    .details .field > label {
      margin: 0 0 0.375rem;
      font: 500 1rem/1.4 var(--font-text);
    }
    .details .field p {
      margin-top: 0.375rem;
      color: var(--ink-soft);
      font-size: 0.875rem;
    }
    .problem,
    .details .field p.problem {
      color: var(--primary);
      font-weight: 500;
    }
    .end {
      display: grid;
      justify-items: center;
      gap: 0.75rem;
    }
    .end .button {
      width: min(100%, 26rem);
    }
    .other {
      margin-top: 2rem;
    }
    .other .link {
      margin-left: 0.25rem;
    }
    .done {
      display: grid;
      justify-items: center;
      gap: 1.25rem;
    }
  `,
})
export class Booking {
  private http = inject(HttpClient);
  private router = inject(Router);
  private bookings = inject(Bookings);
  private shop = inject(Shop);
  private store = inject(CONTENT);
  readonly section = input.required<SectionOf<'booking'>>();

  protected most = MOST;
  protected clock = clock;
  protected longDay = longDay;
  protected shortDay = shortDay;
  protected fields = [
    { name: 'customer_name', label: 'Name', type: 'text', fill: 'name', help: '' },
    {
      ...{ name: 'customer_phone', label: 'Phone', type: 'tel', fill: 'tel' },
      help: 'A Kenyan number, such as 0712 345 678.',
    },
    {
      ...{ name: 'customer_email', label: 'Email', type: 'email', fill: 'email' },
      help: 'For the details, a reminder, and a link to move or cancel.',
    },
  ];

  /** Free times are asked for by the browser, as they are old by the time a page arrives. */
  private isLive = signal(false);

  private offered = computed(() => {
    const here = new Set(
      this.bookings
        .services()
        .filter(({ category }) => category?.name === this.section().category)
        .flatMap(({ variations }) => variations.map(({ id }) => id)),
    );
    return this.bookings.offer()?.services.filter(({ variation }) => here.has(variation)) ?? [];
  });
  protected branches = computed(() =>
    (this.bookings.offer()?.branches ?? []).filter(({ id }) =>
      this.offered().some(({ branches }) => branches.includes(id)),
    ),
  );
  protected branch = linkedSignal(() => this.branches()[0]?.id ?? '');
  protected services = computed(() =>
    this.offered().filter(({ branches }) => branches.includes(this.branch())),
  );

  /** In the order they are chosen, which is the order they are done in. */
  protected ticked = signal<string[]>([]);
  protected chosen = computed(() => {
    const services = this.services();
    if (services.length === 1) return services;
    return this.ticked().flatMap((id) => services.filter(({ variation }) => variation === id));
  });

  protected people = computed(() => {
    if (this.bookings.offer()?.picks_person === 'NO') return [];
    const some = this.chosen()
      .flatMap(({ people }) => people)
      .filter(({ branches }) => branches.includes(this.branch()));
    return [...new Map(some.map((one) => [one.id, one])).values()];
  });
  /** Kept while what is chosen is done by them. */
  protected person = linkedSignal<{ id: string }[], string>({
    source: this.people,
    computation: (people, before) =>
      people.some(({ id }) => id === before?.value) ? before!.value : '',
  });
  protected mustPick = computed(() => this.bookings.offer()?.picks_person === 'REQUIRED');

  protected lastDay = computed(() => this.bookings.offer()?.last_day ?? '');
  protected start = signal(today());
  protected from = signal(today());
  protected until = computed(() => {
    const last = daysAfter(this.from(), DAYS - 1);
    return last < this.lastDay() ? last : this.lastDay();
  });
  protected free = httpResource<{ day: string; times: string[] }[]>(() => {
    const services = this.chosen().map(({ variation }) => variation);
    if (!this.isLive() || !services.length) return undefined;
    if (this.mustPick() && this.people().length && !this.person()) return undefined;
    return {
      url: this.bookings.address() + 'free-times/',
      params: {
        location: this.branch(),
        services: services.join(),
        first_day: this.from(),
        last_day: this.until(),
        ...(this.person() && { bookable: this.person() }),
      },
    };
  });
  /** Those with a free time. */
  protected days = computed(() =>
    this.free.hasValue() ? this.free.value().filter(({ times }) => times.length) : [],
  );
  protected day = linkedSignal<{ day: string }[], string>({
    source: this.days,
    computation: (days, before) =>
      days.some(({ day }) => day === before?.value) ? before!.value : (days[0]?.day ?? ''),
  });
  protected times = computed(() => this.days().find(({ day }) => day === this.day())?.times ?? []);
  protected time = linkedSignal<string[], string>({ source: this.times, computation: () => '' });

  protected names = computed(() =>
    this.chosen()
      .map(({ name }) => name)
      .join(', '),
  );
  protected needsApproval = computed(() => !!this.bookings.offer()?.needs_approval);
  protected whatsApp = computed(() =>
    this.shop.whatsApp(`Hello ${this.store.name}, ${this.section().message}`),
  );

  protected sending = signal(false);
  protected problems = signal<Record<string, string>>({});
  protected done = signal<{ asked: boolean; what: string; when: string; email: string } | null>(
    null,
  );
  private result = viewChild<ElementRef<HTMLElement>>('result');
  private element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Sent along, so that trying the same again does not book twice. */
  private attempt = { body: '', key: '' };

  constructor() {
    afterNextRender(() => this.isLive.set(true));
    // A "Book" button was pressed, here or on another page. Once for each press, as
    // the services may be loaded again meanwhile.
    let handled: unknown;
    afterRenderEffect(() => {
      const arrived = this.router.lastSuccessfulNavigation();
      const wanted = arrived?.finalUrl?.queryParams['service'];
      if (arrived === handled || !this.services().some((each) => each.variation === wanted)) return;
      handled = arrived;
      untracked(() => {
        this.done.set(null);
        this.ticked.set([wanted]);
        this.element.scrollIntoView();
      });
    });
    // So that it is read out, and seen.
    afterRenderEffect(() => {
      const heading = this.result()?.nativeElement;
      if (!heading) return;
      heading.focus({ preventScroll: true });
      this.element.scrollIntoView();
    });
  }

  protected facts(services: OfferedService[]): string {
    const minutes = services.reduce((sum, each) => sum + each.minutes, 0);
    const price = services.every((each) => each.price !== null)
      ? shillings(services.reduce((sum, each) => sum + Number(each.price), 0))
      : '';
    return [`${minutes} minutes`, price].filter(Boolean).join(', ');
  }

  protected toggle(variation: string): void {
    this.problems.set({});
    this.ticked.update((some) =>
      some.includes(variation) ? some.filter((each) => each !== variation) : [...some, variation],
    );
  }

  protected look(way: 1 | -1): void {
    const from = daysAfter(this.from(), way * DAYS);
    this.from.set(from < this.start() ? this.start() : from);
  }

  protected async book(event: Event): Promise<void> {
    event.preventDefault();
    if (this.sending() || !this.time()) return;
    const details = Object.fromEntries(new FormData(event.target as HTMLFormElement));
    const email = String(details['customer_email']).trim();
    const body = {
      location: this.branch(),
      services: this.chosen().map(({ variation, price }) => ({ variation, price })),
      bookable: this.person() || null,
      starts_at: this.time(),
      customer_name: String(details['customer_name']).trim(),
      customer_phone: String(details['customer_phone']).trim(),
      customer_email: email,
    };
    const made = {
      asked: this.needsApproval(),
      what: this.names(),
      when: `${longDay(this.time())} at ${clock(this.time())}`,
      email,
    };
    if (this.attempt.body !== JSON.stringify(body)) {
      this.attempt = {
        body: JSON.stringify(body),
        // Not randomUUID, which browsers keep from pages without https.
        key: [...crypto.getRandomValues(new Uint32Array(4))].map((n) => n.toString(36)).join('-'),
      };
    }
    this.sending.set(true);
    this.problems.set({});
    try {
      await firstValueFrom(
        this.http.post(this.bookings.address() + 'book/', body, {
          headers: { 'Idempotency-Key': this.attempt.key },
        }),
      );
      this.ticked.set([]);
      this.done.set(made);
      this.free.reload();
    } catch (error) {
      const problems = this.problemsIn(error as HttpErrorResponse);
      this.problems.set(problems);
      if (problems['starts_at']) this.free.reload();
      if (problems['services']) this.bookings.refresh();
    } finally {
      this.sending.set(false);
    }
  }

  /** What Blendy found wrong, by field. What has no place of its own goes above the button. */
  private problemsIn({ status, error }: HttpErrorResponse): Record<string, string> {
    if (status === 429) return { detail: 'That was tried too often. Wait a while, or message us.' };
    if (status !== 400 || !error || typeof error !== 'object') {
      return { detail: 'It could not be booked. Check your connection and try again.' };
    }
    const shown = ['services', 'starts_at', ...this.fields.map(({ name }) => name)];
    const problems: Record<string, string> = {};
    for (const [name, said] of Object.entries(error)) {
      const words = [said].flat(3).filter((each) => typeof each === 'string');
      problems[shown.includes(name) ? name : 'detail'] =
        words.join(' ') || 'This cannot be booked online. Message us instead.';
    }
    return problems;
  }
}
