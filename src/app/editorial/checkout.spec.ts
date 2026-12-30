import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { openPage, order, shop } from '../../testing';
import { Bag } from '../shared/bag';
import { PayByPhone } from './pay-by-phone';

const SALES = '/api/sales/sales/';
const PAYMENTS = '/api/payments/payments/';
const zones = [
  { id: 'z1', name: 'Lavington', fee: '250.00', note: 'Same day' },
  { id: 'z2', name: 'Elsewhere', fee: '450.00', note: '' },
];

const opened = async (more: Partial<typeof shop> = {}) => {
  localStorage.setItem('bag', JSON.stringify([line]));
  const page = await openPage('/checkout', true);
  await page.answer('/api/organization/shop/', { ...shop, delivery_zones: zones, ...more });
  const press = async (css: string) => {
    page.find(css).click();
    await page.settle();
  };
  const type = (name: string, value: string) =>
    (page.find<HTMLInputElement>(`:is(input, textarea)[name=${name}]`).value = value);
  const zone = async (id: string) => {
    const box = page.find<HTMLSelectElement>('#zone');
    box.value = id;
    box.dispatchEvent(new Event('change'));
    await page.settle();
  };
  const details = () => {
    type('customer_name', ' Wanjiku ');
    type('customer_phone', '0712 345 678');
    type('customer_email', 'w@example.test');
  };
  return { ...page, press, type, zone, details, send: () => press('[type=submit]') };
};
const line = {
  ...{ variation: 'v1', product: 'p1', name: 'Tea Toner', sku: 'T', options: '' },
  ...{ price: 1000, photo: null, quantity: 2 },
};

describe('checkout', () => {
  it('sends the order at the prices shown, and goes to its page', async () => {
    const page = await opened();
    expect(page.text()).toContain('Choose your area');
    await page.zone('z1');
    expect(page.find('.total').textContent).toContain('KSh 2,250');
    page.details();
    page.type('shipping_address', 'House 4');
    await page.send();
    const sent = await page.answer(SALES, { order_token: 'tok' }, 201);
    expect(sent.body).toEqual({
      items: [{ product_variation: 'v1', quantity: 2, unit_price: 1000 }],
      ...{ customer_name: 'Wanjiku', customer_phone: '0712 345 678' },
      ...{ customer_email: 'w@example.test', pay_on_delivery: false },
      ...{ shipping_address: 'House 4', delivery_zone: 'z1' },
    });
    expect(sent.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f]{32}$/);
    // Its page is loaded first.
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/orders/tok'));
    await page.settle();
    expect(TestBed.inject(Bag).count()).toBe(0);
  });

  it('sends no address for what is collected, and charges no delivery', async () => {
    const page = await opened();
    await page.press('.choices label:last-child input');
    expect(page.find('.total').textContent).toContain('KSh 2,000');
    page.details();
    await page.send();
    const { body } = await page.answer(SALES, { order_token: 'tok' }, 201);
    expect(body).not.toHaveProperty('shipping_address');
    expect(body).not.toHaveProperty('delivery_zone');
  });

  it('keeps the bag and what was typed when it is refused', async () => {
    const page = await opened();
    await page.zone('z1');
    page.details();
    page.type('shipping_address', 'House 4');
    await page.send();
    await page.answer(SALES, { items: ['unit_price 1000 does not match'] }, 400);
    expect(page.text()).toContain('A price has changed, or something has sold out.');
    expect(page.text()).not.toContain('unit_price');
    await page.send();
    await page.answer(SALES, { customer_phone: ['Not a number.'] }, 400);
    expect(page.find('#customer_phone-help').textContent).toContain('Not a number.');
    expect(page.find<HTMLInputElement>('[name=customer_email]').value).toBe('w@example.test');
    expect(TestBed.inject(Bag).count()).toBe(2);
  });

  it('offers paying later only where the business does', async () => {
    expect((await opened()).text()).not.toContain('When it is delivered');
    TestBed.resetTestingModule();
    const page = await opened({ allow_pay_on_delivery: true });
    await page.press('[name=pay]:not(:checked)');
    expect(page.text()).toContain('Place order');
    await page.press('.choices label:last-child input');
    expect(page.text()).toContain('When I collect it');
    page.details();
    await page.send();
    const { body } = await page.answer(SALES, { order_token: 'tok' }, 201);
    expect(body).toMatchObject({ pay_on_delivery: true });
  });

  it('has a flat fee where there are no areas', async () => {
    const page = await opened({ delivery_zones: [] });
    expect(page.find('#zone')).toBeNull();
    expect(page.find('.total').textContent).toContain('KSh 2,300');
  });
});

describe('order page', () => {
  const TRACK = '/api/orders/track/tok/';
  const pause = () => new Promise((done) => setTimeout(done, 20));
  beforeEach(() => (PayByPhone.askEvery = 5));

  const paying = async () => {
    const page = await openPage('/orders/tok');
    await page.answer(TRACK, order({}));
    page.find<HTMLInputElement>('[name=phone]').value = '0712345678';
    page.find('[type=submit]').click();
    await page.settle();
    const { body } = await page.answer(PAYMENTS, { id: 'pay' }, 201);
    expect(body).toEqual({
      ...{ sale: 'abcdef12-0000', amount: '2250.00', provider: 'MPESA' },
      phone_number: '0712345678',
    });
    expect(page.text()).toContain('Enter your M-Pesa PIN on 0712345678');
    await pause();
    return page;
  };

  it('waits for the payment, then shows that it arrived', async () => {
    const page = await paying();
    await page.answer(PAYMENTS + 'pay/status/', { status: 'PENDING' });
    await pause();
    await page.answer(PAYMENTS + 'pay/status/', { status: 'SUCCEEDED' });
    await page.answer(TRACK, order({ can_pay: false, payment_status: 'PAID' }));
    expect(page.text()).toContain('Thank you, your payment has arrived.');
    expect(page.find('app-pay-by-phone')).toBeNull();
  });

  it('does not ask for money now when it is paid later', async () => {
    const page = await openPage('/orders/tok');
    await page.answer(TRACK, order({ pay_on_delivery: true, method: 'COLLECTION' }));
    expect(page.find('#pay').textContent).toBe('You pay KSh 2,250 when you collect it');
    expect(page.text()).toContain('There is nothing to pay now.');
    expect(page.find<HTMLDetailsElement>('.pay details').open).toBe(false);
  });

  it('can be tried again when the payment fails', async () => {
    const page = await paying();
    await page.answer(PAYMENTS + 'pay/status/', { status: 'FAILED' });
    expect(page.text()).toContain('The payment did not go through.');
    expect(page.find<HTMLInputElement>('[name=phone]').value).toBe('0712345678');
  });

  it('does not thank for money that came after the order was cancelled', async () => {
    const page = await paying();
    await page.answer(PAYMENTS + 'pay/status/', { status: 'SUCCEEDED' });
    await page.answer(TRACK, order({ can_pay: false, is_cancelled: true, expired: true }));
    expect(page.text()).not.toContain('Thank you');
  });

  it('is kept out of search engines, and says when a link is wrong', async () => {
    const page = await openPage('/orders/tok');
    expect(document.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex');
    await page.answer(TRACK, null, 404);
    expect(page.text()).toContain('This link does not work');
  });
});
