import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app/app.routes';
import { Product, Variation } from './app/shared/catalogue';
import { Content, CONTENT } from './app/shared/content';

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
};

/** Another business than SKNLY, as the template serves them all. */
export const content: Content = {
  name: 'Duka',
  description: 'A shop.',
  menu: [],
  social: [],
  collections: [
    { slug: 'best-sellers', name: 'Best sellers', from: 'best-sellers' },
    { slug: 'acne', name: 'Acne', from: { tag: 'concern-acne' } },
  ],
  home: [
    { type: 'categories', heading: 'Categories', pictures: { Skincare: 'SKN-1' } },
    { type: 'products', heading: 'Best sellers', collection: 'best-sellers' },
    { type: 'visit', heading: 'Visit', text: 'Come.' },
  ],
};

/** A page of the store without a backend. */
export async function openPage(url: string) {
  localStorage.clear();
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
    /** Answers the one request that is about this path. */
    answer: async (path: string, body: object | null, status = 200) => {
      const sent = http.expectOne(({ url: asked }) => asked.split('?')[0] === path);
      sent.flush(body, { status, statusText: 'x' });
      await settle();
      return sent.request;
    },
  };
}
