import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import {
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
  Appointment,
  Bookings,
  clock,
  dateAndMonth,
  dateOf,
  daysAfter,
  depositTerms,
  longDay,
  OfferedService,
  today,
  weekday,
} from '../../shared/bookings';
import { shillings } from '../../shared/catalogue';
import { CONTENT, SectionOf } from '../../shared/content';
import { Attempt, Problems, problemsIn } from '../../shared/sending';
import { Shop } from '../../shared/shop';
import { PayByPhone } from '../pay-by-phone';
import { SmartLink } from '../smart-link';

/** Days shown at once. */
const DAYS = 14;
/** As many services as Blendy takes for one appointment. */
const MOST = 10;

/** What was booked, to say it again. */
interface Made {
  what: string;
  when: string;
  email: string;
  phone: string;
}

/**
 * Books straight into the diary in Blendy, which says what is free and has the last
 * word. It all happens in one window, opened by any link that ends in "#book". A
 * deposit is paid there too, and until then the time is only kept. If customers
 * cannot book by themselves, it sends them to WhatsApp.
 */
@Component({
  selector: 'app-booking',
  imports: [PayByPhone, SmartLink],
  template: `
    <section class="section wrap" aria-labelledby="booking">
      <div class="box">
        <div>
          @if (section().brow; as brow) {
            <p class="brow">{{ brow }}</p>
          }
          <h2 id="booking">{{ section().heading }}</h2>
          <p class="soft">{{ section().text }}</p>
        </div>
        <div class="links">
          @if (services().length) {
            <button type="button" class="button open" (click)="open()">See free times</button>
          } @else if (whatsApp(); as url) {
            <a class="button" target="_blank" rel="noopener" [href]="url">Book on WhatsApp</a>
          }
          @if (section().more; as more) {
            <app-smart-link look="button plain" [link]="more" />
          }
        </div>
      </div>
    </section>

    <dialog
      #panel
      class="panel window"
      aria-labelledby="visit-heading"
      (click)="leave($event)"
      (close)="closed()"
    >
      @if (wasOpened()) {
        <button type="button" class="close" aria-label="Close" (click)="panel.close()">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
        @if (done(); as made) {
          <div class="done" role="status">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M7.5 12.5l3 3 6-7" />
            </svg>
            <h2 id="visit-heading" tabindex="-1" #result>
              {{ made.asked ? 'Your request was sent' : 'You are booked' }}
            </h2>
            <dl>
              <dt>Service</dt>
              <dd>{{ made.what }}</dd>
              <dt>When</dt>
              <dd>{{ made.when }}</dd>
              @if (place(); as place) {
                <dt>Where</dt>
                <dd>{{ place }}</dd>
              }
            </dl>
            <p class="soft">
              @if (made.asked) {
                We will answer by email to {{ made.email }}. The time is kept for you until then.
              } @else {
                The details are on their way to {{ made.email }}, with a link to view your booking
                details.
              }
            </p>
            <button type="button" class="button" (click)="panel.close()">Done</button>
          </div>
        } @else if (held(); as made) {
          <div class="done">
            @if (due(); as due) {
              <h2 id="visit-heading" tabindex="-1" #result>
                Pay {{ shillings(due.amount) }} to book
              </h2>
              <p>{{ made.what }}, {{ made.when }}</p>
              <p class="soft">This time is kept for you for 30 minutes. {{ terms() }}</p>
              <app-pay-by-phone
                [sale]="due.sale"
                [amount]="due.amount"
                [phone]="made.phone"
                (paid)="check()"
                (unsure)="check()"
              />
              <button type="button" class="button plain" [disabled]="sending()" (click)="giveUp()">
                Give up this time
              </button>
            } @else if (isLost()) {
              <h2 id="visit-heading" tabindex="-1" #result>This time is not kept any more</h2>
              <p>
                {{ made.what }}, {{ made.when }}, was not booked. If you have paid, message us and
                we will sort it out.
              </p>
              <button type="button" class="button" (click)="again()">Choose another time</button>
            } @else {
              <h2 id="visit-heading" tabindex="-1" #result>One more step</h2>
              @if (problems()['detail']) {
                <p class="problem" role="alert">
                  Your time is kept, but the deposit could not be loaded.
                </p>
                <button type="button" class="button" (click)="check()">Try again</button>
              } @else {
                <p class="soft" role="status">Getting your deposit ready…</p>
              }
            }
            @if (whatsApp(); as url) {
              <p class="other">
                Any trouble?
                <a target="_blank" rel="noopener" [href]="url">Message us on WhatsApp</a>
              </p>
            }
          </div>
        } @else if (services().length) {
          <form (submit)="book($event)">
            <div class="when">
              <h2 id="visit-heading">Book your visit</h2>
              @if (branches().length > 1) {
                <div class="field">
                  <label for="branch">Branch</label>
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
                  <div class="services">
                    @for (each of services(); track each.variation) {
                      <label>
                        <input
                          type="checkbox"
                          [checked]="ticked().includes(each.variation)"
                          [disabled]="chosen().length >= most && !ticked().includes(each.variation)"
                          (change)="toggle(each.variation)"
                        />
                        <span>{{ each.name }}</span>
                        <small>{{ facts([each]) }}</small>
                      </label>
                    }
                  </div>
                </fieldset>
              }
              @if (problems()['services']; as problem) {
                <p class="problem" role="alert">{{ problem }}</p>
              }
              @if (chosen().length && (people().length > 1 || (mustPick() && people().length))) {
                <div class="field">
                  <label for="person">With</label>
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

              @if (!chosen().length) {
                <p class="soft">Choose a treatment to see the free times.</p>
              } @else if (free.error()) {
                <div>
                  <p class="problem" role="alert">The free times could not be loaded.</p>
                  <button type="button" class="button plain" (click)="free.reload()">
                    Try again
                  </button>
                </div>
              } @else if (free.hasValue()) {
                <fieldset>
                  <legend>Day</legend>
                  <div class="span">
                    <button
                      type="button"
                      aria-label="Earlier days"
                      [disabled]="from() <= start()"
                      (click)="look(-1)"
                    >
                      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M15 5l-7 7 7 7" />
                      </svg>
                    </button>
                    <span aria-live="polite"
                      >{{ dateAndMonth(from()) }} to {{ dateAndMonth(until()) }}</span
                    >
                    <button
                      type="button"
                      aria-label="Later days"
                      [disabled]="until() >= lastDay()"
                      (click)="look(1)"
                    >
                      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                  <div class="choices days">
                    @for (each of free.value(); track each.day) {
                      <label>
                        <input
                          type="radio"
                          name="day"
                          [attr.aria-label]="longDay(each.day)"
                          [checked]="each.day === day()"
                          [disabled]="!each.times.length"
                          (change)="day.set(each.day)"
                        />
                        <span
                          ><small>{{ weekday(each.day) }}</small
                          >{{ dateOf(each.day) }}</span
                        >
                      </label>
                    }
                  </div>
                  @if (!days().length) {
                    <p class="none">Nothing is free on these days. Try later ones.</p>
                  }
                </fieldset>
                @if (times().length) {
                  <fieldset>
                    <legend>Time on {{ longDay(day()) }}</legend>
                    <div class="choices times">
                      @for (each of times(); track each) {
                        <label>
                          <input
                            type="radio"
                            name="time"
                            required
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
            </div>

            <div class="who">
              <fieldset>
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
                @if (chosen().length) {
                  <div class="chosen" aria-live="polite">
                    <p>
                      <strong>{{ names() }}</strong>
                      <span>{{
                        time() ? longDay(time()) + ' at ' + clock(time()) : 'Choose a time'
                      }}</span>
                    </p>
                    <p>{{ facts(chosen()) }}</p>
                  </div>
                }
                @if (terms(); as terms) {
                  <p class="soft terms">{{ terms }}</p>
                }
                @if (problems()['detail']; as problem) {
                  <p class="problem" role="alert">{{ problem }}</p>
                }
                <button type="submit" class="button" [disabled]="sending() || !time()">
                  {{
                    sending()
                      ? 'Sending…'
                      : terms()
                        ? 'Continue to the deposit'
                        : needsApproval()
                          ? 'Ask for this time'
                          : 'Book'
                  }}
                </button>
              </div>
              @if (whatsApp(); as url) {
                <p class="other">
                  Rather talk to us?
                  <a target="_blank" rel="noopener" [href]="url">Book on WhatsApp</a>
                </p>
              }
            </div>
          </form>
        }
      }
    </dialog>
  `,
  styles: `
    .box {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 2rem;
      padding: clamp(2rem, 4.5vw, 3.5rem);
      border: 1px solid var(--line);
      background: var(--tint);
    }
    .box > div:first-child {
      flex: 1 1 22rem;
      max-width: 40rem;
    }
    .box h2 {
      margin-block: 0.5rem 0.625rem;
      font-size: clamp(1.75rem, 1.4rem + 1.2vw, 2.25rem);
    }
    .links {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
    }

    .window {
      --from: translateY(1.5rem);
      width: min(62rem, 100vw - 2rem);
      max-height: calc(100dvh - 2rem);
      margin: auto;
      padding: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    .window h2 {
      font-size: 2.125rem;
    }
    .window h2:focus {
      outline: none;
    }
    .window .close {
      position: absolute;
      top: 0.5rem;
      right: 0.75rem;
      z-index: 2;
      height: 2.75rem;
      margin: 0;
    }
    .when,
    .who {
      display: grid;
      align-content: start;
      gap: 1.5rem;
      min-width: 0;
      padding: 1.75rem var(--edge);
    }
    .who {
      background: var(--tint);
    }
    fieldset {
      position: relative;
      min-width: 0;
    }
    legend,
    .field > label {
      margin-bottom: 0.625rem;
      font-size: 0.9375rem;
      font-weight: 600;
    }
    .services label {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      min-height: 3rem;
      padding: 0.5rem 0.875rem;
      border: 1px solid var(--line);
      cursor: pointer;
      transition:
        background 0.2s,
        border-color 0.2s;
    }
    .services label + label {
      margin-top: -1px;
    }
    .services label:hover {
      background: var(--tint);
    }
    .services label:has(:checked) {
      position: relative;
      border-color: var(--primary);
      background: var(--tint);
    }
    .services input {
      width: 1.125rem;
      height: 1.125rem;
      margin: 0;
      accent-color: var(--primary);
    }
    .services small {
      margin-left: auto;
      color: var(--ink-soft);
      font-size: 0.875rem;
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
    .span {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 0.5rem;
      font-size: 0.875rem;
    }
    .span button {
      display: grid;
      place-items: center;
      width: 2.75rem;
      height: 2.75rem;
      padding: 0;
      border: 0;
      background: none;
    }
    .span button:disabled {
      opacity: 0.25;
      cursor: default;
    }
    .span .icon {
      width: 1.125rem;
      height: 1.125rem;
    }
    /* A week to a line. */
    .days {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: 0.375rem;
    }
    .days span {
      min-height: 3.5rem;
      padding: 0.25rem;
      font-size: 1.0625rem;
      line-height: 1.3;
      text-align: center;
    }
    .days small {
      font-size: 0.75rem;
    }
    .days input:disabled {
      cursor: default;
    }
    .days input:disabled + span {
      border-color: transparent;
      opacity: 0.4;
    }
    .times {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(5.25rem, 1fr));
      gap: 0.375rem;
    }
    .times span {
      min-height: 2.75rem;
      padding: 0.25rem;
      font-size: 0.875rem;
    }
    .none {
      margin-top: 0.75rem;
    }
    .who .field + .field {
      margin-top: 1rem;
    }
    .who .field > label {
      margin-bottom: 0.25rem;
      font-size: 0.875rem;
      font-weight: 500;
    }
    .field > :is(input, select) {
      min-height: 3rem;
    }
    .end {
      display: grid;
      gap: 0.75rem;
      padding-top: 1.25rem;
      border-top: 1px solid var(--line);
    }
    .chosen {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.25rem 1rem;
      font-size: 0.875rem;
      font-variant-numeric: tabular-nums;
    }
    .chosen strong,
    .chosen span {
      display: block;
    }
    .chosen strong {
      font-size: 1rem;
    }
    .end .button {
      width: 100%;
    }
    .end .button:disabled {
      opacity: 0.45;
      cursor: default;
    }
    .terms,
    .other {
      font-size: 0.875rem;
    }
    .done {
      display: grid;
      justify-items: start;
      gap: 1.25rem;
      max-width: 38rem;
      margin-inline: auto;
      padding: 3.5rem var(--edge);
    }
    .done app-pay-by-phone {
      width: 100%;
    }
    .done .icon {
      width: 2.5rem;
      height: 2.5rem;
      color: var(--accent);
      stroke-width: 1;
    }
    dl {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 0.625rem 2rem;
      width: 100%;
      padding: 1.25rem 1.5rem;
      background: var(--tint);
    }
    dt {
      color: var(--ink-soft);
    }
    dd {
      font-weight: 500;
      text-align: right;
    }
    @media (max-width: 55.99rem) {
      .window {
        width: 100vw;
        height: 100dvh;
        max-height: none;
      }
    }
    @media (min-width: 56rem) {
      form {
        display: grid;
        grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
      }
      .when,
      .who {
        padding: 2.5rem;
      }
      .who {
        padding-top: 3.5rem;
      }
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
  protected dateAndMonth = dateAndMonth;
  protected dateOf = dateOf;
  protected weekday = weekday;
  protected fields = [
    { name: 'customer_name', label: 'Name', type: 'text', fill: 'name', help: '' },
    {
      ...{ name: 'customer_phone', label: 'Phone', type: 'tel', fill: 'tel' },
      help: 'A Kenyan number, such as 0712 345 678.',
    },
    {
      ...{ name: 'customer_email', label: 'Email', type: 'email', fill: 'email' },
      help: 'For a reminder, and a link to view your booking details.',
    },
  ];

  /** Stays there when it is closed, so that nothing typed is lost. */
  protected wasOpened = signal(false);
  private isOpen = signal(false);
  private panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');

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
    if (!this.isOpen() || !services.length) return undefined;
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

  protected place = computed(
    () =>
      this.branches().find(({ id }) => id === this.branch())?.address ||
      this.shop.details()?.address,
  );
  protected names = computed(() =>
    this.chosen()
      .map(({ name }) => name)
      .join(', '),
  );
  protected needsApproval = computed(() => !!this.bookings.offer()?.needs_approval);
  protected terms = computed(() => {
    const offer = this.bookings.offer();
    return offer ? depositTerms(offer) : '';
  });
  protected whatsApp = computed(() =>
    this.shop.whatsApp(`Hello ${this.store.name}, ${this.section().message}`),
  );

  protected sending = signal(false);
  protected problems = signal<Problems>({});
  protected done = signal<(Made & { asked: boolean }) | null>(null);
  /** A time that waits for its deposit. Stays if the window is closed, to be paid later. */
  protected held = signal<(Made & { token: string }) | null>(null);
  protected due = signal<Appointment['to_pay']>(null);
  protected isLost = signal(false);
  protected shillings = shillings;
  private result = viewChild<ElementRef<HTMLElement>>('result');
  private element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private attempt = new Attempt();

  constructor() {
    // A link to book was pressed, here or on another page. Once for each press, as
    // the services may be loaded again meanwhile.
    let handled: unknown;
    afterRenderEffect(() => {
      const arrived = this.router.lastSuccessfulNavigation();
      const url = arrived?.finalUrl;
      if (arrived === handled || url?.fragment !== 'book') return;
      const services = this.services();
      if (!services.length && !this.bookings.isOff()) return;
      handled = arrived;
      untracked(() => {
        const wanted = url.queryParams['service'];
        if (services.some(({ variation }) => variation === wanted)) this.ticked.set([wanted]);
        const path = (each = url) => each.toString().split(/[?#]/)[0];
        if (!services.length) this.element.scrollIntoView();
        else if (path(arrived?.previousNavigation?.finalUrl) !== path()) scrollTo(0, 0);
        if (services.length) this.open();
      });
    });
    // So that it is read out, and seen.
    afterRenderEffect(() => {
      const heading = this.result()?.nativeElement;
      if (!heading) return;
      heading.focus({ preventScroll: true });
      this.panel().nativeElement.scrollTop = 0;
    });
  }

  protected open(): void {
    this.wasOpened.set(true);
    this.isOpen.set(true);
    const panel = this.panel().nativeElement;
    if (!panel.open) panel.showModal();
    // The time may have run out meanwhile.
    if (this.held()) this.check();
  }

  protected closed(): void {
    this.isOpen.set(false);
    this.done.set(null);
  }

  /** Closes outside the window. */
  protected leave({ target }: Event): void {
    const panel = this.panel().nativeElement;
    if (target === panel) panel.close();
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
    const made: Made = {
      what: this.names(),
      when: `${longDay(this.time())} at ${clock(this.time())}`,
      email,
      phone: body.customer_phone,
    };
    const hasDeposit = !!this.terms();
    this.sending.set(true);
    this.problems.set({});
    try {
      const { token } = await firstValueFrom(
        this.http.post<{ token: string }>(this.bookings.address() + 'book/', body, {
          headers: this.attempt.headers(body),
        }),
      );
      // Or the same time could not be booked again after giving it up.
      this.attempt.over();
      this.ticked.set([]);
      this.free.reload();
      if (hasDeposit) {
        this.held.set({ ...made, token });
        await this.check();
      } else {
        this.done.set({ ...made, asked: this.needsApproval() });
      }
    } catch (error) {
      const problems = problemsIn(error as HttpErrorResponse, [
        ...['services', 'starts_at'],
        ...this.fields.map(({ name }) => name),
      ]);
      this.problems.set(problems);
      if (problems['starts_at']) this.free.reload();
      if (problems['services']) this.bookings.refresh();
    } finally {
      this.sending.set(false);
    }
  }

  private mine = (token: string) => `/api/appointments/mine/${encodeURIComponent(token)}/`;

  /** Asks Blendy whether it is booked, or what is still to be paid. */
  protected async check(): Promise<void> {
    const made = this.held();
    if (!made) return;
    this.problems.set({});
    try {
      const { status, to_pay } = await firstValueFrom(
        this.http.get<Appointment>(this.mine(made.token)),
      );
      if (this.held() !== made) return;
      if (status === 'CONFIRMED' || status === 'REQUESTED') {
        this.again();
        this.done.set({ ...made, asked: status === 'REQUESTED' });
        return;
      }
      this.due.set(to_pay);
      this.isLost.set(!to_pay);
    } catch (error) {
      this.problems.set(problemsIn(error as HttpErrorResponse, []));
    }
  }

  protected async giveUp(): Promise<void> {
    const made = this.held();
    if (!made || this.sending()) return;
    this.sending.set(true);
    try {
      await firstValueFrom(this.http.post(this.mine(made.token) + 'cancel/', {}));
      this.again();
    } catch {
      // It may have been paid or have run out just now.
      await this.check();
    } finally {
      this.sending.set(false);
    }
  }

  /** Back to choosing. */
  protected again(): void {
    this.held.set(null);
    this.due.set(null);
    this.isLost.set(false);
    this.free.reload();
  }
}
