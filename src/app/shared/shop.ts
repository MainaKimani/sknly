import { httpResource } from '@angular/common/http';
import { Location } from '@angular/common';
import { computed, DOCUMENT, inject, Injectable } from '@angular/core';
import { linkTo, shillings } from './catalogue';
import { Link } from './content';
import { Branch } from './hours';

export interface ShopDetails {
  name: string;
  contact_email: string | null;
  contact_phone: string | null;
  address: string | null;
  delivery_fee: string;
  delivery_zones: { id: string; name: string; fee: string; note: string }[];
  allow_pay_on_delivery: boolean;
  /** By which Blendy takes its bookings. Empty if customers cannot book by themselves. */
  booking_name: string;
  /** Where shoppers can go, the main one first. */
  branches: Branch[];
  /** Said on top of every page. Only a demo has one. */
  notice?: string;
}

/** The business's contacts and how it delivers, from Blendy. */
@Injectable({ providedIn: 'root' })
export class Shop {
  private document = inject(DOCUMENT);
  private location = inject(Location);

  private asked = httpResource<ShopDetails>(() => '/api/organization/shop/');
  readonly details = computed(() => {
    if (!this.asked.hasValue()) return null;
    const shop = this.asked.value();
    return { ...shop, delivery_zones: [...shop.delivery_zones].sort((a, b) => +a.fee - +b.fee) };
  });

  readonly failed = computed(() => !!this.asked.error());
  reload = () => this.asked.reload();

  /** "Delivery from KSh 250". Empty until it is known. */
  readonly delivery = computed(() => {
    const shop = this.details();
    if (!shop) return '';
    const fees = shop.delivery_zones.map(({ fee }) => +fee);
    if (!fees.length) fees.push(+shop.delivery_fee);
    const [least, most] = [Math.min(...fees), Math.max(...fees)];
    if (!most) return 'Free delivery';
    if (!least) return 'Free delivery in some areas';
    return `Delivery ${most > least ? 'from ' : ''}${shillings(least)}`;
  });

  /** Null when the business has no phone. */
  whatsApp(message: string): string | null {
    const digits = this.details()?.contact_phone?.replace(/\D/g, '').replace(/^0/, '254');
    return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
  }

  /** The whole address of a product's page, for messages. */
  addressOf(product: { id: string; name: string }): string {
    const path = this.location.prepareExternalUrl(linkTo(product).join('/'));
    return this.document.location.origin + path;
  }

  /** Where a link goes: a path in the store, or an address elsewhere. */
  resolve({ to }: Link): { path: string } | { url: string } | null {
    if (typeof to === 'string') return { path: to };
    const url = this.whatsApp(to.whatsapp);
    return url ? { url } : null;
  }
}
