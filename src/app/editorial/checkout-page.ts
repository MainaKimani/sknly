import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Account, Address } from '../shared/account';
import { Bag } from '../shared/bag';
import { shillings } from '../shared/catalogue';
import { PageInfo } from '../shared/page-info';
import { Attempt, Problems, problemsIn } from '../shared/sending';
import { Shop } from '../shared/shop';
import { AddressFields } from './address-fields';
import { FormField } from './form-field';

/** Where the order goes and who it is for. Paying comes after, on the order's own page. */
@Component({
  selector: 'app-checkout-page',
  imports: [AddressFields, FormField, RouterLink],
  template: `
    <div class="wrap page">
      <h1>Checkout</h1>
      @if (bag.lines().length && account.isReady() && shop.details(); as details) {
        <form (submit)="place($event)">
          <div class="fields">
            <fieldset>
              <legend>How would you like to get it?</legend>
              <div class="choices">
                <label>
                  <input
                    type="radio"
                    name="method"
                    [checked]="!collects()"
                    (change)="collects.set(false)"
                  />
                  <span>Delivery</span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="method"
                    [checked]="collects()"
                    (change)="collects.set(true)"
                  />
                  <span>Collect it, free</span>
                </label>
              </div>
              @if (collects()) {
                <p class="where">{{ details.address }}. We tell you when it is ready.</p>
              } @else {
                @if (addresses().length) {
                  <div class="saved" role="radiogroup" aria-label="Your addresses">
                    @for (each of addresses(); track each.id) {
                      <label>
                        <input
                          type="radio"
                          name="saved"
                          [checked]="each === saved()"
                          (change)="chosen.set(each.id)"
                        />
                        <span>
                          @if (each.label) {
                            <b>{{ each.label }}</b>
                          }
                          {{ each.address }}
                        </span>
                      </label>
                    }
                    <label>
                      <input
                        type="radio"
                        name="saved"
                        [checked]="!saved()"
                        (change)="chosen.set('')"
                      />
                      <span>Another address</span>
                    </label>
                  </div>
                }
                @if (!saved() || !isOffered(saved()!)) {
                  <app-address-fields
                    name="shipping_address"
                    [onlyArea]="!!saved()"
                    [(zone)]="zone"
                    [problems]="problems()"
                  />
                } @else if (problems()['delivery_zone'] || problems()['shipping_address']) {
                  <p class="problem" role="alert">
                    {{ problems()['delivery_zone'] || problems()['shipping_address'] }}
                  </p>
                }
                @if (account.me() && !saved()) {
                  <label class="keep">
                    <input type="checkbox" name="keep" checked />
                    <span>Save this address to my account</span>
                  </label>
                }
              }
            </fieldset>

            <fieldset>
              <legend>Your details</legend>
              @if (!account.me() && !details.notice) {
                <p class="soft">
                  Have an account?
                  <a routerLink="/account" [queryParams]="{ next: '/checkout' }">Sign in</a> to fill
                  this in.
                </p>
              }
              @for (each of fields(); track each.name) {
                <app-form-field
                  [name]="each.name"
                  [label]="each.label"
                  [type]="each.type"
                  [fill]="each.fill"
                  [help]="each.help"
                  [value]="each.value"
                  [problem]="problems()[each.name]"
                />
              }
            </fieldset>

            @if (details.allow_pay_on_delivery) {
              <fieldset>
                <legend>When would you like to pay?</legend>
                <div class="choices">
                  <label>
                    <input
                      type="radio"
                      name="pay"
                      [checked]="!paysLater()"
                      (change)="paysLater.set(false)"
                    />
                    <span>Now, by M-Pesa</span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="pay"
                      [checked]="paysLater()"
                      (change)="paysLater.set(true)"
                    />
                    <span>{{ collects() ? 'When I collect it' : 'When it is delivered' }}</span>
                  </label>
                </div>
              </fieldset>
            }
          </div>

          <section class="summary" aria-labelledby="summary">
            <h2 id="summary">Your order</h2>
            <ul>
              @for (line of bag.lines(); track line.variation) {
                <li>
                  <p>
                    {{ line.name }}
                    <span class="soft">
                      {{ line.options }}{{ line.quantity > 1 ? ' × ' + line.quantity : '' }}
                    </span>
                  </p>
                  <p>{{ shillings(line.price * line.quantity) }}</p>
                </li>
              }
              <li>
                <p>{{ collects() ? 'Collection' : 'Delivery' }}</p>
                <p>{{ delivery() === null ? 'Choose your area' : fee(delivery()!) }}</p>
              </li>
              <li class="total">
                <p>Total</p>
                <p>{{ shillings(bag.total() + (delivery() ?? 0)) }}</p>
              </li>
            </ul>
            @if (problems()['items']) {
              <p class="problem" role="alert">
                A price has changed, or something has sold out.
                <a routerLink="/bag">Look at your bag</a>, then try again.
              </p>
            }
            @if (problems()['detail']; as problem) {
              <p class="problem" role="alert">{{ problem }}</p>
            }
            <button type="submit" class="button" [disabled]="sending()">
              {{ sending() ? 'Placing your order…' : paysLater() ? 'Place order' : 'Go on to pay' }}
            </button>
            <a class="link" routerLink="/bag">Change your bag</a>
          </section>
        </form>
      } @else if (bag.isReady() && !bag.lines().length && !sending()) {
        <p class="empty">There is nothing in your bag yet.</p>
        <a class="button" routerLink="/shop">Shop everything</a>
      } @else if (shop.failed()) {
        <p class="empty">Checkout could not be opened.</p>
        <button type="button" class="button" (click)="shop.reload()">Try again</button>
      }
    </div>
  `,
  styles: `
    .page {
      min-height: 60vh;
      padding-block: 2rem 5rem;
    }
    form {
      display: grid;
      gap: 3rem;
      margin-top: 2rem;
    }
    .fields,
    fieldset {
      display: grid;
      gap: 1.25rem;
      align-content: start;
      min-width: 0;
    }
    .fields {
      gap: 3rem;
    }
    legend {
      margin-bottom: 1rem;
      font: 400 1.75rem/1.2 var(--font-display);
    }
    .summary {
      align-self: start;
      padding: 1.5rem;
      background: var(--well);
    }
    .summary h2 {
      font-size: 1.75rem;
    }
    .summary ul {
      margin-block: 1rem 1.25rem;
      font-variant-numeric: tabular-nums;
    }
    .summary li {
      display: flex;
      justify-content: space-between;
      gap: 1.5rem;
      padding-block: 0.625rem;
      border-bottom: 1px solid var(--line);
    }
    .summary li p + p {
      white-space: nowrap;
    }
    .summary li span {
      display: block;
      font-size: 0.875rem;
    }
    .summary .total {
      border: 0;
      font-size: 1.125rem;
      font-weight: 600;
    }
    .summary .problem {
      margin-bottom: 1rem;
    }
    .summary .button {
      width: 100%;
    }
    .saved {
      display: grid;
      border-bottom: 1px solid var(--line);
    }
    .saved label,
    .keep {
      display: flex;
      gap: 0.875rem;
      align-items: baseline;
      padding-block: 0.875rem;
      cursor: pointer;
    }
    .saved label {
      border-top: 1px solid var(--line);
    }
    .saved input,
    .keep input {
      flex: none;
      accent-color: var(--primary);
    }
    .saved b {
      display: block;
      font-weight: 600;
    }
    .empty {
      margin: 1rem 0 1.75rem;
    }
    @media (min-width: 60rem) {
      form {
        grid-template-columns: minmax(0, 1fr) 24rem;
        gap: 5rem;
      }
      .summary {
        position: sticky;
        top: calc(var(--header) + 1.5rem);
      }
    }
  `,
})
export class CheckoutPage {
  private http = inject(HttpClient);
  private router = inject(Router);
  protected bag = inject(Bag);
  protected shop = inject(Shop);
  protected account = inject(Account);

  protected shillings = shillings;
  protected fee = (amount: number | string) => (+amount ? shillings(amount) : 'Free');
  /** Filled in for whoever is signed in. */
  protected fields = computed(() => {
    const me = this.account.me();
    return [
      {
        ...{ name: 'customer_name', label: 'Name', type: 'text', fill: 'name', help: '' },
        value: me?.name ?? '',
      },
      {
        ...{ name: 'customer_phone', label: 'Phone', type: 'tel', fill: 'tel' },
        help: 'A Kenyan number, such as 0712 345 678.',
        value: me?.phone ?? '',
      },
      {
        ...{ name: 'customer_email', label: 'Email', type: 'email', fill: 'email' },
        help: 'For your receipt, and a link to follow your order.',
        value: me?.email ?? '',
      },
    ];
  });

  protected collects = signal(false);
  protected paysLater = signal(false);
  private zones = computed(() => this.shop.details()?.delivery_zones ?? []);
  protected addresses = computed(() => this.account.me()?.addresses ?? []);
  /** The id of a saved address, or empty for another one. */
  protected chosen = linkedSignal(
    () => this.addresses().find(({ is_preferred }) => is_preferred)?.id ?? '',
  );
  protected saved = computed(() => this.addresses().find(({ id }) => id === this.chosen()));
  /** Whether its area is known, and still delivered to. */
  protected isOffered = ({ delivery_zone }: Address) =>
    !this.zones().length || this.zones().some(({ id }) => id === delivery_zone);
  /** The saved address's own. Chosen already if there is only one. */
  protected zone = linkedSignal(() => {
    const saved = this.saved();
    if (saved?.delivery_zone && this.isOffered(saved)) return saved.delivery_zone;
    return this.zones().length === 1 ? this.zones()[0].id : '';
  });
  protected chosenZone = computed(() => this.zones().find(({ id }) => id === this.zone()));
  /** For show, as Blendy sets it. Null until an area is chosen. */
  protected delivery = computed(() => {
    if (this.collects()) return 0;
    if (!this.zones().length) return Number(this.shop.details()?.delivery_fee ?? 0);
    const zone = this.chosenZone();
    return zone ? +zone.fee : null;
  });

  protected sending = signal(false);
  protected problems = signal<Problems>({});
  private attempt = new Attempt();

  constructor() {
    inject(PageInfo).set('Checkout');
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      if (Object.keys(this.problems()).length) {
        page.querySelector<HTMLElement>('[aria-invalid]')?.focus();
      }
    });
  }

  protected async place(event: Event): Promise<void> {
    event.preventDefault();
    if (this.sending()) return;
    const typed = new FormData(event.target as HTMLFormElement);
    const text = (name: string) => String(typed.get(name) ?? '').trim();
    const phone = text('customer_phone');
    const body = {
      // With the price that was shown, so that nobody pays another one unawares.
      items: this.bag.lines().map(({ variation, quantity, price }) => ({
        ...{ product_variation: variation, quantity, unit_price: price },
      })),
      ...{ customer_name: text('customer_name'), customer_phone: phone },
      customer_email: text('customer_email'),
      pay_on_delivery: this.paysLater(),
      ...(!this.collects() && {
        shipping_address: this.saved()?.address ?? text('shipping_address'),
        delivery_zone: this.zone() || null,
      }),
    };
    this.sending.set(true);
    this.problems.set({});
    try {
      const { order_token } = await firstValueFrom(
        this.http.post<{ order_token: string }>('/api/sales/sales/', body, {
          headers: this.attempt.headers(body),
        }),
      );
      if (typed.has('keep')) {
        const { shipping_address: address, delivery_zone } = body;
        // The order is placed, whether this works or not.
        this.account.saveAddress({ address, delivery_zone }).catch(() => {});
      }
      // The order's page replaces this one, so that going back does not order again.
      await this.router.navigate(['/orders', order_token], { state: { phone }, replaceUrl: true });
      this.bag.clear();
    } catch (error) {
      const names = this.fields().map(({ name }) => name);
      this.problems.set(
        problemsIn(error as HttpErrorResponse, [
          ...['items', 'delivery_zone', 'shipping_address'],
          ...names,
        ]),
      );
      if (this.problems()['delivery_zone']) this.shop.reload();
    } finally {
      this.sending.set(false);
    }
  }
}
