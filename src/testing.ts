import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app/app.routes';
import { Product, Variation } from './app/shared/catalogue';
import { Content, CONTENT } from './app/shared/content';
import { Branch } from './app/shared/hours';
import { Order } from './app/shared/orders';

export const variation = (
  id: string,
  options: Record<string, string> = {},
  more: Partial<Variation> = {},
): Variation => ({
  id,
  sku: id.toUpperCase(),
  price: 1000,
  in_stock: true,
  options: Object.entries(options).map(([attribute, value]) => ({ attribute, value })),
  ...more,
});

export const product = (more: Partial<Product> = {}): Product => ({
  id: 'p1',
  name: 'Tea Toner',
  description: 'A toner.',
  category: { id: 'c1', name: 'Skincare' },
  measured: '120 ml',
  images: [],
  variations: [variation('only')],
  available_options: [],
  ...more,
});

export const pageOf = <T>(...results: T[]) => ({
  results,
  total_items: results.length,
  total_pages: 1,
});

export const shop = {
  name: 'Duka',
  contact_email: null,
  contact_phone: '0712 345 678',
  address: 'Moi Avenue',
  delivery_fee: '300.00',
  delivery_zones: [] as { id: string; name: string; fee: string; note: string }[],
  allow_pay_on_delivery: false,
  booking_name: 'duka',
  branches: [] as Branch[],
};

export const order = (more: Partial<Order>): Order => ({
  ...{ sale: 'abcdef12-0000', stage: 'PLACED', method: 'DELIVERY', items: [] },
  ...{ pay_on_delivery: false, payment_status: 'UNPAID', is_cancelled: false, expired: false },
  ...{ can_pay: true, shipping_fee: '250.00', coupon_discount: '0.00' },
  ...{ total_amount: '2250.00', balance_due: '2250.00' },
  ...{ courier_name: '', courier_phone: '', courier_reference: '' },
  timeline: [{ step: 'PLACED', at: '2026-12-30T09:00:00+03:00' }],
  ...more,
});

/** Another business than SKNLY, as the template serves them all. */
export const content: Content = {
  name: 'Duka',
  description: 'A shop.',
  menu: [
    { label: 'Everything', path: '/shop' },
    { label: 'Skincare', path: '/shop/skincare' },
    { label: 'Care', path: '/care' },
  ],
  footer: { links: [], help: 'A question?' },
  banners: { '/shop/skincare': { text: 'For every skin.', photo: '/campaign/skin.jpg' } },
  social: [],
  collections: [
    { slug: 'best-sellers', name: 'Best sellers', from: 'best-sellers' },
    { slug: 'acne', name: 'Acne', from: { tag: 'concern-acne' } },
  ],
  home: [
    {
      type: 'hero',
      label: 'Our shop',
      slides: [
        {
          ...{ heading: 'Soap and more', text: 'All of it.', photo: 'H-1', name: 'Soap' },
          button: { label: 'Shop soap', to: '/shop/soap' },
        },
        {
          ...{ heading: 'Our salon', text: 'Come in.', photo: '/salon.jpg', name: 'Salon' },
          button: { label: 'Visit', to: '/shop' },
        },
      ],
    },
    {
      ...{ type: 'services', heading: 'Salon', text: 'By appointment.' },
      ...{ category: 'Spa', page: '/care' },
    },
    { type: 'categories', heading: 'Our *categories*', pictures: { Skincare: 'SKN-1' } },
    { type: 'products', heading: 'Best sellers', collection: 'best-sellers' },
    { type: 'visit', heading: 'Visit', text: 'Come.' },
  ],
  pages: [
    {
      slug: 'about',
      title: 'About',
      description: 'Who we are.',
      sections: [
        {
          ...{ type: 'feature', id: 'top', heading: 'Who we are', text: 'Two sisters.' },
          button: { label: 'Shop', to: '/shop' },
        },
      ],
    },
    {
      slug: 'guide',
      title: 'Guide',
      description: 'What suits you.',
      sections: [
        {
          ...{ type: 'guide', heading: 'Guide', note: 'No diagnosis.', result: 'For you.' },
          questions: [
            {
              question: 'What bothers you?',
              answers: [
                { label: 'Acne', note: 'Spots', collection: 'acne' },
                { label: 'Nothing', note: 'Lucky', collection: 'best-sellers' },
              ],
            },
          ],
          link: { label: 'Ask us', to: '/care' },
        },
      ],
    },
    {
      slug: 'returns',
      title: 'Returns',
      description: 'Sending it back.',
      sections: [
        {
          ...{ type: 'words', heading: 'Returns' },
          parts: [
            { heading: 'Cost', text: ['By area.'], areas: true },
            { heading: 'Time', text: ['Soon.'], undecided: 'How many days.' },
          ],
        },
        { type: 'contact', heading: 'Ask us', text: 'Any day.' },
      ],
    },
    {
      slug: 'care',
      title: 'Care',
      description: 'We care.',
      sections: [
        {
          ...{ type: 'services', heading: 'Our care', text: 'By appointment.' },
          ...{ category: 'Spa', page: '/care' },
        },
        {
          ...{ type: 'booking', heading: 'Book', text: 'Choose.' },
          ...{ category: 'Spa', message: 'I would like to come.' },
        },
        { type: 'steps', heading: 'How', steps: [{ heading: 'Call', text: 'Any day.' }] },
      ],
    },
  ],
};

/** A page of the store without a backend. */
export async function openPage(url: string, keepsStorage = false) {
  if (!keepsStorage) localStorage.clear();
  // The test browser has no windows of its own.
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true;
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: CONTENT, useValue: content },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const harness = await RouterTestingHarness.create(url);
  const element = harness.routeNativeElement!;
  const settle = async () => {
    for (let turn = 0; turn < 3; turn++) {
      harness.detectChanges();
      await new Promise((done) => setTimeout(done));
    }
  };
  await settle();
  return {
    harness,
    settle,
    text: () => element.textContent!.replace(/\s+/g, ' '),
    find: <T extends HTMLElement>(css: string) => element.querySelector<T>(css)!,
    press: async (label: string) => {
      const found = [...element.querySelectorAll<HTMLElement>('button, a')].find(
        (each) => each.textContent!.trim() === label,
      );
      if (!found) throw new Error(`No button "${label}" in: ${element.textContent}`);
      found.click();
      await settle();
    },
    /** Answers the one request with this in its address. */
    answerWhere: async (name: string, value: string, body: object) => {
      const sent = http.expectOne(({ params }) => params.get(name) === value);
      sent.flush(body);
      await settle();
      return sent.request;
    },
    /** Answers the one request that is about this path. */
    answer: async (path: string, body: object | null, status = 200) => {
      const sent = http.expectOne(({ url: asked }) => asked.split('?')[0] === path);
      sent.flush(body, { status, statusText: 'x' });
      await settle();
      return sent.request;
    },
  };
}
