import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { clock, longDay } from '../shared/bookings';
import { pictureUrl, shillings } from '../shared/catalogue';
import { Order, orderNumber, standing, steps } from '../shared/orders';
import { PageInfo } from '../shared/page-info';
import { Shop } from '../shared/shop';
import { PayByPhone } from './pay-by-phone';

/** An order for whoever has its link: paying for it, and where it is. */
@Component({
  selector: 'app-order-page',
  imports: [NgTemplateOutlet, PayByPhone, RouterLink],
  template: `
    <div class="wrap page">
      @if (order(); as order) {
        <h1>Order {{ number(order) }}</h1>
        <p class="lead" role="status">
          {{
            justPaid() && order.payment_status === 'PAID' && !order.is_cancelled
              ? 'Thank you, your payment has arrived. '
              : ''
          }}{{ standing(order) }}
        </p>
        <div class="parts">
          <div>
            @if (order.can_pay) {
              <section class="pay" aria-labelledby="pay">
                @if (order.pay_on_delivery) {
                  <h2 id="pay">{{ payLater(order) }}</h2>
                  @if (order.stage !== 'DELIVERED') {
                    <p>There is nothing to pay now.</p>
                  }
                  <details>
                    <summary class="link">Pay by M-Pesa instead</summary>
                    <ng-container [ngTemplateOutlet]="mpesa" />
                  </details>
                } @else {
                  <h2 id="pay">Pay by M-Pesa</h2>
                  <ng-container [ngTemplateOutlet]="mpesa" />
                }
                <ng-template #mpesa>
                  <app-pay-by-phone
                    [sale]="order.sale"
                    [amount]="order.balance_due"
                    (paid)="paid()"
                    (unsure)="asked.reload()"
                  />
                </ng-template>
              </section>
            }
            @if (!order.is_cancelled) {
              <section aria-labelledby="progress">
                <h2 id="progress">Where it is</h2>
                <ol>
                  @for (step of steps(order); track step.name) {
                    <li [class.reached]="step.at">
                      <p>{{ step.name }}</p>
                      <p class="soft">
                        {{ step.at ? longDay(step.at) + ', ' + clock(step.at) : 'Not yet' }}
                      </p>
                    </li>
                  }
                </ol>
                @if (order.stage === 'DISPATCHED' && (order.courier_name || order.courier_phone)) {
                  <p>
                    Brought by {{ order.courier_name || 'our rider' }}.
                    @if (order.courier_phone) {
                      <a [href]="'tel:' + order.courier_phone">Call {{ order.courier_phone }}</a>
                    }
                  </p>
                }
                @if (order.stage === 'DISPATCHED' && order.courier_reference) {
                  <p>Parcel number {{ order.courier_reference }}</p>
                }
              </section>
            }
          </div>
          <section class="summary" aria-labelledby="ordered">
            <h2 id="ordered">What you ordered</h2>
            <ul>
              @for (item of order.items; track item.id) {
                <li>
                  <div class="photo">
                    @if (item.photo) {
                      <img [src]="pictureUrl(item.photo)" alt="" width="60" height="80" />
                    }
                  </div>
                  <p>
                    {{ item.product_name }}
                    <span class="soft">
                      {{ item.variation_label }}{{ item.quantity > 1 ? ' × ' + item.quantity : '' }}
                    </span>
                  </p>
                  <p>{{ shillings(item.total_price) }}</p>
                </li>
              }
            </ul>
            <dl>
              @if (+order.coupon_discount) {
                <div>
                  <dt>Coupon</dt>
                  <dd>−{{ shillings(order.coupon_discount) }}</dd>
                </div>
              }
              <div>
                <dt>{{ order.method === 'DELIVERY' ? 'Delivery' : 'Collection' }}</dt>
                <dd>{{ +order.shipping_fee ? shillings(order.shipping_fee) : 'Free' }}</dd>
              </div>
              <div class="total">
                <dt>Total</dt>
                <dd>{{ shillings(order.total_amount) }}</dd>
              </div>
            </dl>
            @if (help(); as url) {
              <a class="link" target="_blank" rel="noopener" [href]="url">Ask about this order</a>
            }
          </section>
        </div>
      } @else if (isMissing()) {
        <h1>This link does not work</h1>
        <p class="lead">Use the link in the newest email about your order, or message us.</p>
        <a class="button" routerLink="/">Back to the shop</a>
      } @else if (asked.error()) {
        <h1>Your order</h1>
        <p class="lead">It could not be loaded.</p>
        <button type="button" class="button" (click)="asked.reload()">Try again</button>
      }
    </div>
  `,
  styles: `
    .page {
      min-height: 60vh;
      padding-block: 2rem 5rem;
    }
    .page > .lead {
      margin: 0.75rem 0 2rem;
    }
    .parts,
    .parts > div {
      display: grid;
      gap: 3rem;
      align-content: start;
      min-width: 0;
    }
    h2 {
      margin-bottom: 1rem;
      font-size: 1.5rem;
    }
    .pay {
      padding: 1.5rem;
      background: var(--tint);
    }
    details[open] > summary {
      margin-bottom: 0.75rem;
    }
    summary {
      cursor: pointer;
      text-decoration: underline;
    }
    ol {
      list-style: none;
    }
    ol li {
      position: relative;
      padding: 0 0 1.25rem 2rem;
    }
    /* A line from each step to the next, as far as the order has come. */
    ol li::before,
    ol li:not(:last-child)::after {
      content: '';
      position: absolute;
      left: 0.375rem;
      top: 0.4375rem;
    }
    ol li::before {
      left: 0;
      z-index: 1;
      width: 0.8125rem;
      height: 0.8125rem;
      border: 1px solid var(--ink-soft);
      border-radius: 50%;
      background: var(--paper);
    }
    ol li:not(:last-child)::after {
      width: 1px;
      height: 100%;
      background: var(--line);
    }
    ol .reached::before {
      border-color: var(--primary);
      background: var(--primary);
    }
    ol .reached p:first-child {
      font-weight: 600;
    }
    ol .soft {
      font-size: 0.875rem;
    }
    .summary {
      font-variant-numeric: tabular-nums;
    }
    .summary li {
      display: grid;
      grid-template-columns: 3.75rem 1fr auto;
      gap: 1rem;
      padding-block: 1rem;
      border-top: 1px solid var(--line);
    }
    .summary .photo {
      aspect-ratio: 3 / 4;
    }
    .summary span {
      display: block;
      font-size: 0.875rem;
    }
    dl {
      padding-block: 1rem;
      border-top: 1px solid var(--line);
    }
    dl div {
      display: flex;
      justify-content: space-between;
      padding-block: 0.25rem;
    }
    .total {
      font-size: 1.125rem;
      font-weight: 600;
    }
    @media (min-width: 60rem) {
      .parts {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 5rem;
      }
    }
  `,
})
export class OrderPage {
  private shop = inject(Shop);
  /** From the address. Whoever has it can see the order. */
  readonly token = input.required<string>();

  protected asked = httpResource<Order>(
    () => `/api/orders/track/${encodeURIComponent(this.token())}/`,
  );
  /** Stays on the page if asking again fails. */
  protected order = linkedSignal<Order | null, Order | null>({
    source: () => (this.asked.hasValue() ? this.asked.value() : null),
    computation: (now, before) => now ?? before?.value ?? null,
  });
  protected isMissing = computed(
    () => (this.asked.error() as HttpErrorResponse | undefined)?.status === 404,
  );
  protected justPaid = signal(false);
  protected help = computed(() =>
    this.shop.whatsApp(`Hello, I have a question about order ${orderNumber(this.order()!)}.`),
  );

  protected payLater = ({ balance_due, method, stage }: Order) =>
    stage === 'DELIVERED'
      ? `${shillings(balance_due)} is still to be paid`
      : `You pay ${shillings(balance_due)} when ${method === 'COLLECTION' ? 'you collect it' : 'it is delivered'}`;

  protected number = orderNumber;
  protected standing = standing;
  protected steps = steps;
  protected clock = clock;
  protected longDay = longDay;
  protected shillings = shillings;
  protected pictureUrl = pictureUrl;

  constructor() {
    const info = inject(PageInfo);
    info.set('Your order');
    info.hide();
  }

  protected paid(): void {
    this.justPaid.set(true);
    this.asked.reload();
  }
}
