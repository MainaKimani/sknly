import { httpResource } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { Page, Product, shillings } from './catalogue';
import { Shop } from './shop';

/** What customers can book by themselves, from Blendy. */
export interface Offer {
  picks_person: 'NO' | 'OPTIONAL' | 'REQUIRED';
  needs_approval: boolean;
  last_day: string;
  deposit: {
    deposit_type: 'NONE' | 'PERCENT' | 'AMOUNT';
    deposit_value: string | null;
    /** Whoever cancels late, or does not come, loses it. */
    keeps_missed_deposit: boolean;
    /** Until this many hours before, it is given back. */
    free_change_hours: number;
  };
  branches: { id: string; name: string; address: string | null }[];
  services: OfferedService[];
}
export interface OfferedService {
  variation: string;
  name: string;
  /** Null if the business has not set one. */
  price: string | null;
  minutes: number;
  branches: string[];
  people: { id: string; name: string; branches: string[] }[];
}

/** An appointment as Blendy shows it to whoever has its link. */
export interface Appointment {
  status: string;
  /** The deposit that it waits for. */
  to_pay: { sale: string; amount: string } | null;
}

/** What is paid to book, and when it is given back. Empty without a deposit. */
export function depositTerms({ deposit }: Offer): string {
  const { deposit_type, deposit_value, keeps_missed_deposit, free_change_hours: hours } = deposit;
  if (deposit_type === 'NONE') return '';
  const much =
    deposit_type === 'PERCENT' ? `${Number(deposit_value)}%` : shillings(Number(deposit_value));
  const until = !keeps_missed_deposit
    ? 'if you cancel'
    : hours
      ? `if you cancel at least ${hours === 1 ? 'an hour' : hours + ' hours'} before`
      : 'if you cancel before it starts';
  return `You pay a deposit of ${much} by M-Pesa to book. It comes off the price, and you get it back ${until}.`;
}

const KENYA = 'Africa/Nairobi';
const format = (options: Intl.DateTimeFormatOptions, locale = 'en-GB') =>
  new Intl.DateTimeFormat(locale, { timeZone: KENYA, ...options });
const clocks = format({ hour: 'numeric', minute: '2-digit', hour12: true });
const longDays = format({ weekday: 'long', day: 'numeric', month: 'long' });
const weekdays = format({ weekday: 'short' });
const dates = format({ day: 'numeric' });
const datesOfMonths = format({ day: 'numeric', month: 'long' });
const isoDays = format({ year: 'numeric', month: '2-digit', day: '2-digit' }, 'en-CA');

/** "9:30 am", wherever the customer's own clock is. */
export const clock = (time: string) => clocks.format(new Date(time));
/** "Wednesday 30 December", of a time or a day. */
export const longDay = (time: string) => longDays.format(new Date(time)).replace(',', '');
/** "Wed". */
export const weekday = (day: string) => weekdays.format(new Date(day));
/** "30". */
export const dateOf = (day: string) => dates.format(new Date(day));
/** "30 December". */
export const dateAndMonth = (day: string) => datesOfMonths.format(new Date(day));
export const today = () => isoDays.format(new Date());
export const daysAfter = (day: string, days: number) =>
  new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10);

/** The services of the business, and which of them can be booked here. */
@Injectable({ providedIn: 'root' })
export class Bookings {
  private shop = inject(Shop);

  private listed = httpResource<Page<Product>>(() => ({
    url: '/api/products/',
    params: { kind: 'SERVICE', ordering: '-price', page_size: 50 },
  }));
  readonly services = computed(() => (this.listed.hasValue() ? this.listed.value().results : []));

  /** Where Blendy takes this business's bookings. Undefined if customers cannot book. */
  readonly address = computed(() => {
    const name = this.shop.details()?.booking_name;
    return name ? `/api/appointments/online/${encodeURIComponent(name)}/` : undefined;
  });
  private asked = httpResource<Offer>(() => this.address());
  /** Null if nothing can be booked here. */
  readonly offer = computed(() => (this.asked.hasValue() ? this.asked.value() : null));

  /** It is certain that nothing can be booked here, and not only still loading. */
  readonly isOff = computed(
    () =>
      !!this.shop.details() &&
      !this.offer() &&
      (!this.address() || ['resolved', 'error'].includes(this.asked.status())),
  );

  canBook = (service: Product) =>
    !!this.offer()?.services.some((each) =>
      service.variations.some(({ id }) => id === each.variation),
    );

  /** After something was refused, as prices and services may have changed. */
  refresh(): void {
    this.asked.reload();
  }
}
