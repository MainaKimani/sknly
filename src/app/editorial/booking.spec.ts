import { Offer } from '../shared/bookings';
import { PayByPhone } from './pay-by-phone';
import { openPage, pageOf, product, shop, variation } from '../../testing';

const ONLINE = '/api/appointments/online/duka/';
const spa = { id: 'c2', name: 'Spa' };
const service = (id: string, name: string, price: string | null = '1000.00') => ({
  ...{ variation: id, name, price, minutes: 60, branches: ['b1'] },
  people: [{ id: 'asha', name: 'Asha', branches: ['b1'] }],
});
const offer: Offer = {
  ...{ picks_person: 'OPTIONAL', needs_approval: false, last_day: '2999-01-01' },
  deposit: {
    ...{ deposit_type: 'NONE', deposit_value: null },
    ...{ keeps_missed_deposit: true, free_change_hours: 12 },
  },
  branches: [{ id: 'b1', name: 'Main', address: null }],
  services: [service('facial', 'Facial'), service('nails', 'Nails', '500.00')],
};
const free = [
  { day: '2999-01-01', times: [] },
  { day: '2999-01-02', times: ['2999-01-02T09:00:00+03:00', '2999-01-02T14:30:00+03:00'] },
];

const opened = async (more: Partial<Offer> = {}, details = shop) => {
  const page = await openPage('/care');
  await page.answer('/api/organization/shop/', details);
  await page.answerWhere(
    'kind',
    'SERVICE',
    pageOf(
      product({ id: 'p1', name: 'Facial', category: spa, variations: [variation('facial')] }),
      product({ id: 'p2', name: 'Nails', category: spa, variations: [variation('nails')] }),
      product({ id: 'p3', name: 'Tattoo', variations: [variation('other')] }),
    ),
  );
  if (details.booking_name) await page.answer(ONLINE, { ...offer, ...more });
  const tick = async (css: string) => {
    page.find(css).click();
    await page.settle();
  };
  /** Chooses the facial, the first free time, and fills in the form. */
  const fill = async () => {
    await tick('app-booking .open');
    await tick('app-booking input[type=checkbox]');
    await page.answer(ONLINE + 'free-times/', free);
    await tick('input[name=time]');
    for (const [name, value] of [
      ['customer_name', ' Wanjiku '],
      ['customer_phone', '0712 345 678'],
      ['customer_email', 'w@example.test'],
    ]) {
      page.find<HTMLInputElement>(`[name=${name}]`).value = value;
    }
  };
  const send = () => tick('app-booking [type=submit]');
  return { ...page, tick, fill, send };
};

describe('booking', () => {
  it('sends what was chosen, at the price that was shown', async () => {
    const page = await opened();
    await page.fill();
    expect(page.find('.chosen').textContent).toMatch(/Facial\s*Wednesday 2 January at 9:00 am/);
    await page.send();
    const sent = await page.answer(ONLINE + 'book/', { token: 't' }, 201);
    expect(sent.body).toEqual({
      ...{ location: 'b1', services: [{ variation: 'facial', price: '1000.00' }], bookable: null },
      ...{ starts_at: '2999-01-02T09:00:00+03:00', customer_name: 'Wanjiku' },
      ...{ customer_phone: '0712 345 678', customer_email: 'w@example.test' },
    });
    expect(page.text()).toContain('You are booked');
    expect(page.text()).toContain('w@example.test');
  });

  it('offers only the services of its category', async () => {
    const page = await opened({ services: [...offer.services, service('other', 'Tattoo')] });
    expect(page.find('app-booking').textContent).not.toContain('Tattoo');
    expect(page.find('app-services').textContent).not.toContain('Tattoo');
  });

  it('starts with the service whose button was pressed', async () => {
    const page = await opened();
    await page.tick('[aria-label="Book: Nails"]');
    const { params } = await page.answer(ONLINE + 'free-times/', free);
    expect(params.get('services')).toBe('nails');
    // The first day has nothing free.
    expect(page.find<HTMLInputElement>('[name=day]').disabled).toBe(true);
    expect(page.find<HTMLInputElement>('[name=day]:checked').ariaLabel).toContain('2 January');
  });

  it('sends the same key again only for the same booking', async () => {
    const page = await opened();
    await page.fill();
    await page.send();
    const first = await page.answer(ONLINE + 'book/', null, 502);
    expect(page.text()).toContain('Check your connection');
    await page.send();
    const second = await page.answer(ONLINE + 'book/', null, 502);
    page.find<HTMLInputElement>('[name=customer_name]').value = 'Otieno';
    await page.send();
    const third = await page.answer(ONLINE + 'book/', { token: 't' }, 201);
    const key = 'Idempotency-Key';
    expect(first.headers.get(key)).toBeTruthy();
    expect(second.headers.get(key)).toBe(first.headers.get(key));
    expect(third.headers.get(key)).not.toBe(first.headers.get(key));
  });

  it('says what is wrong, and looks again for times when one was taken', async () => {
    const page = await opened();
    await page.fill();
    await page.send();
    await page.answer(ONLINE + 'book/', { customer_phone: ['Not a number.'] }, 400);
    expect(page.find('#customer_phone-help').textContent).toContain('Not a number.');
    expect(page.find<HTMLInputElement>('[name=customer_name]').value).toBe(' Wanjiku ');
    await page.send();
    await page.answer(ONLINE + 'book/', { starts_at: 'That time was taken.' }, 400);
    expect(page.text()).toContain('That time was taken.');
    await page.answer(ONLINE + 'free-times/', free);
  });

  it('asks for a person first where one has to be chosen', async () => {
    const page = await opened({ picks_person: 'REQUIRED' });
    await page.tick('app-booking .open');
    await page.tick('app-booking input[type=checkbox]');
    const person = page.find<HTMLSelectElement>('#person');
    person.value = 'asha';
    person.dispatchEvent(new Event('change'));
    await page.settle();
    const { params } = await page.answer(ONLINE + 'free-times/', free);
    expect(params.get('bookable')).toBe('asha');
  });

  it('does not say booked while staff still have to approve', async () => {
    const page = await opened({ needs_approval: true });
    await page.fill();
    await page.send();
    await page.answer(ONLINE + 'book/', { token: 't' }, 201);
    expect(page.text()).toContain('Your request was sent');
    expect(page.text()).not.toContain('You are booked');
  });

  it('is on WhatsApp if it is switched off', async () => {
    const page = await opened({}, { ...shop, booking_name: '' });
    expect(page.find('app-booking .open')).toBeNull();
    expect(page.find('app-booking a').getAttribute('href')).toContain('wa.me');
    expect(page.find('app-services a').getAttribute('href')).toContain('wa.me');
  });

  describe('with a deposit', () => {
    const MINE = '/api/appointments/mine/t/';
    const PAY = '/api/payments/payments/';
    const held = { status: 'HELD', to_pay: { sale: 's1', amount: '200.00' } };
    const askEvery = PayByPhone.askEvery;
    beforeEach(() => (PayByPhone.askEvery = 1));
    afterEach(() => (PayByPhone.askEvery = askEvery));

    const keptTime = async () => {
      const page = await opened({
        deposit: { ...offer.deposit, deposit_type: 'PERCENT', deposit_value: '20.00' },
      });
      await page.fill();
      expect(page.text()).toContain('a deposit of 20% by M-Pesa');
      expect(page.text()).toContain('at least 12 hours before');
      await page.send();
      await page.answer(ONLINE + 'book/', { token: 't' }, 201);
      await page.answer(MINE, held);
      return page;
    };

    it('is booked only once that is paid', async () => {
      const page = await keptTime();
      expect(page.text()).toContain('Pay KSh 200 to book');
      expect(page.text()).not.toContain('You are booked');
      expect(page.find<HTMLInputElement>('#mpesa').value).toBe('0712 345 678');
      await page.press('Pay KSh 200');
      const { body } = await page.answer(PAY, { id: 'm1' }, 201);
      expect(body).toMatchObject({ sale: 's1', amount: '200.00', phone_number: '0712 345 678' });
      await page.answer(PAY + 'm1/status/', { status: 'SUCCEEDED' });
      await page.answer(MINE, { status: 'CONFIRMED', to_pay: null });
      expect(page.text()).toContain('You are booked');
    });

    it('says so when the time ran out', async () => {
      const page = await keptTime();
      page.find<HTMLDialogElement>('app-booking dialog').dispatchEvent(new Event('close'));
      await page.tick('app-booking .open');
      await page.answer(MINE, { status: 'CANCELLED', to_pay: null });
      expect(page.text()).toContain('not kept any more');
      expect(page.text()).not.toContain('You are booked');
      await page.press('Choose another time');
      expect(page.text()).toContain('Book your visit');
    });

    it('lets the time go', async () => {
      const page = await keptTime();
      await page.press('Give up this time');
      await page.answer(MINE + 'cancel/', {});
      expect(page.text()).toContain('Book your visit');
    });
  });
});
