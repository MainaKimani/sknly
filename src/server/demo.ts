import express, { type Response } from 'express';
import { randomUUID } from 'node:crypto';
import booking from '../store/demo/booking.json';
import categories from '../store/demo/categories.json';
import options from '../store/demo/options.json';
import listed from '../store/demo/products.json';
import shop from '../store/demo/shop.json';

/**
 * Stands in for Blendy, to show the store without a backend or a database. It answers from the
 * files in src/store/demo. Orders and bookings are kept in memory, without anyone's name, phone or
 * email, and are gone when the server restarts. Nothing is charged, emailed or delivered.
 */
export const demo = express.Router();
demo.use(express.json());

type Product = (typeof listed)[number];
type Query = Record<string, unknown>;

/** How long each step of an order takes, and a payment, in milliseconds. */
const STEP = 20_000;
const PAYING = 4_000;
/** So that a public address cannot fill the memory. */
const MOST_KEPT = 1000;

const keep = <T>(kept: Map<string, T>, id: string, value: T) => {
  if (kept.size >= MOST_KEPT) kept.delete(kept.keys().next().value!);
  kept.set(id, value);
};
const refuse = (res: Response, problems: Record<string, string>) =>
  res
    .status(400)
    .json(Object.fromEntries(Object.entries(problems).map(([name, said]) => [name, [said]])));
const missing = (res: Response) => res.status(404).json({ detail: 'Not found.' });
const money = (amount: number) => amount.toFixed(2);
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const isPhone = (value: unknown) => /^(\+?254|0)[17]\d{8}$/.test(text(value).replace(/[\s-]/g, ''));

/** What is wrong with who orders or books. */
function problemsWith(body: Query): Record<string, string> {
  return {
    ...(!text(body['customer_name']) && { customer_name: 'Enter your name.' }),
    ...(!isPhone(body['customer_phone']) && {
      customer_phone: 'Enter a Kenyan phone number, such as 0712 345 678.',
    }),
    ...(!/^\S+@\S+\.\S+$/.test(text(body['customer_email'])) && {
      customer_email: 'Enter a valid email address.',
    }),
  };
}

// The shop and its products.

const price = ({ variations }: Product) => Math.min(...variations.map((each) => each.price));

function page<T>(all: T[], query: Query) {
  const size = Math.min(100, Math.max(1, Number(query['page_size']) || 20));
  const number = Math.max(1, Number(query['page']) || 1);
  return {
    total_items: all.length,
    total_pages: Math.max(1, Math.ceil(all.length / size)),
    results: all.slice((number - 1) * size, number * size),
  };
}

function find(query: Query): Product[] {
  const words = text(query['search']).toLowerCase().split(/\s+/).filter(Boolean);
  const sizes = text(query['sizes']).toLowerCase();
  const found = listed.filter(
    (each) =>
      each.kind === (query['kind'] ?? 'GOODS') &&
      (!query['category'] || each.category.id === query['category']) &&
      (!query['tag'] || each.tags.split(',').includes(text(query['tag']))) &&
      (!sizes ||
        each.variations.some((variation) =>
          variation.options.some(
            ({ attribute, value }) =>
              attribute === 'Size' && sizes.split(',').includes(value.toLowerCase()),
          ),
        )) &&
      words.every((word) =>
        [
          each.name,
          each.description,
          each.tags,
          each.category.name,
          ...each.variations.map(({ sku }) => sku),
        ]
          .join(' ')
          .toLowerCase()
          .includes(word),
      ),
  );
  const [least, most] = [Number(query['min_price']) || 0, Number(query['max_price']) || Infinity];
  const affordable = found.filter(({ variations }) =>
    variations.some((each) => each.price >= least && each.price <= most),
  );
  if (query['ordering'] === 'price') affordable.sort((a, b) => price(a) - price(b));
  if (query['ordering'] === '-price') affordable.sort((a, b) => price(b) - price(a));
  return affordable;
}

demo.get('/organization/shop/', (_, res) => void res.json(shop));
demo.get('/products/', (req, res) => void res.json(page(find(req.query), req.query)));
demo.get('/products/categories/', (req, res) => void res.json(page(categories, req.query)));
demo.get('/products/options/', (_, res) => void res.json(options));
demo.get('/products/best-sellers/', (req, res) => {
  res.json(page(find({ ...req.query, tag: 'best-seller' }), req.query));
});
demo.get('/products/:id/', (req, res) => {
  const product = listed.find(({ id }) => id === req.params.id);
  if (product) res.json(product);
  else missing(res);
});

// Orders, which move along by themselves.

interface Order {
  sale: string;
  items: object[];
  fee: number;
  total: number;
  collects: boolean;
  paysLater: boolean;
  placedAt: number;
  paidAt?: number;
}
const orders = new Map<string, Order>();
const payments = new Map<string, { order: Order; at: number; fails: boolean }>();

demo.post('/sales/sales/', (req, res) => {
  const body: Query = req.body ?? {};
  const zone = shop.delivery_zones.find(({ id }) => id === body['delivery_zone']);
  const collects = !('delivery_zone' in body) && !('shipping_address' in body);
  const problems = {
    ...problemsWith(body),
    ...(!collects && !zone && { delivery_zone: 'Choose your area.' }),
    ...(!collects && !text(body['shipping_address']) && { shipping_address: 'Enter an address.' }),
  };
  const wanted: Query[] = Array.isArray(body['items']) ? body['items'].slice(0, 100) : [];
  let total = 0;
  const items = wanted.flatMap((item) => {
    const product = listed.find(({ variations }) =>
      variations.some(({ id }) => id === item?.['product_variation']),
    );
    const variation = product?.variations.find(({ id }) => id === item['product_variation']);
    const quantity = Number(item?.['quantity']);
    if (!product || !variation?.in_stock || !(quantity >= 1 && quantity <= 100)) return [];
    if (Number(item['unit_price']) !== variation.price) return [];
    total += variation.price * quantity;
    return {
      ...{ id: randomUUID(), product_name: product.name, quantity },
      variation_label: variation.options.map(({ value }) => value).join(', ') || product.measured,
      total_price: money(variation.price * quantity),
      photo: product.images[0]?.thumbnail ?? null,
    };
  });
  if (!items.length || items.length < wanted.length) {
    Object.assign(problems, { items: 'Something in your bag has changed. Look at it again.' });
  }
  if (Object.keys(problems).length) return void refuse(res, problems);
  const token = randomUUID();
  const fee = collects ? 0 : Number(zone!.fee);
  keep(orders, token, {
    ...{ sale: randomUUID(), items, fee, total: total + fee, collects },
    ...{ paysLater: body['pay_on_delivery'] === true, placedAt: Date.now() },
  });
  res.status(201).json({ order_token: token });
});

demo.get('/orders/track/:token/', (req, res) => {
  const order = orders.get(req.params.token);
  if (!order) return void missing(res);
  const { placedAt, paidAt, paysLater, collects } = order;
  const begins = paysLater ? placedAt : paidAt;
  const timeline = [
    { step: 'PLACED', at: placedAt },
    ...(begins
      ? ['CONFIRMED', collects ? 'READY' : 'DISPATCHED', 'DELIVERED'].map((step, index) => ({
          ...{ step, at: begins + (index + 1) * STEP },
        }))
      : []),
  ].filter(({ at }) => at <= Date.now());
  const last = timeline.at(-1)!;
  if (paidAt) timeline.push({ step: 'PAID', at: paidAt });
  if (paidAt && last.step === 'DELIVERED') {
    timeline.push({ step: 'FULFILLED', at: Math.max(paidAt, last.at) });
  }
  res.json({
    ...{ sale: order.sale, items: order.items, pay_on_delivery: paysLater },
    stage: paidAt && last.step === 'DELIVERED' ? 'FULFILLED' : last.step,
    method: collects ? 'COLLECTION' : 'DELIVERY',
    payment_status: paidAt ? 'PAID' : 'UNPAID',
    ...{ is_cancelled: false, expired: false, can_pay: !paidAt },
    ...{ shipping_fee: money(order.fee), coupon_discount: '0.00' },
    ...{ total_amount: money(order.total), balance_due: money(paidAt ? 0 : order.total) },
    ...{ courier_name: '', courier_phone: '', courier_reference: '' },
    timeline: timeline.map(({ step, at }) => ({ step, at: new Date(at).toISOString() })),
  });
});

/** Every payment succeeds, unless the number ends in 000. */
demo.post('/payments/payments/', (req, res) => {
  const body: Query = req.body ?? {};
  const order = [...orders.values()].find(({ sale }) => sale === body['sale']);
  if (!order || order.paidAt) return void refuse(res, { detail: 'There is nothing to pay.' });
  if (!isPhone(body['phone_number'])) {
    return void refuse(res, { phone_number: 'Enter a Safaricom number, such as 0712 345 678.' });
  }
  const id = randomUUID();
  const fails = text(body['phone_number']).endsWith('000');
  keep(payments, id, { order, fails, at: Date.now() + PAYING });
  res.status(201).json({ id });
});

demo.get('/payments/payments/:id/status/', (req, res) => {
  const payment = payments.get(req.params.id);
  if (!payment) return void missing(res);
  if (Date.now() < payment.at) return void res.json({ status: 'PENDING' });
  if (!payment.fails) payment.order.paidAt ??= payment.at;
  res.json({ status: payment.fails ? 'FAILED' : 'SUCCEEDED' });
});

// Bookings: Monday to Saturday, 9 to 6 in Nairobi.

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
const DAYS_AHEAD = 60;
const nairobi = (time: number) => new Date(time + 180 * MINUTE).toISOString();
const lastDay = () => nairobi(Date.now() + DAYS_AHEAD * DAY).slice(0, 10);
const booked = new Map<string, { from: number; to: number }>();

function timesOn(day: string, minutes: number): string[] {
  const opens = Date.parse(`${day}T09:00:00+03:00`);
  if (Number.isNaN(opens) || day > lastDay() || new Date(opens).getUTCDay() === 0) return [];
  const times: string[] = [];
  for (let at = opens; at + minutes * MINUTE <= opens + 540 * MINUTE; at += 30 * MINUTE) {
    const to = at + minutes * MINUTE;
    const isTaken = [...booked.values()].some((each) => each.from < to && at < each.to);
    if (at > Date.now() + 60 * MINUTE && !isTaken) {
      times.push(nairobi(at).slice(0, 19) + '+03:00');
    }
  }
  return times;
}

/** How long they take together. 0 if one is not known. */
function minutesOf(variations: unknown[]): number {
  const services = variations.map((id) => booking.services.find((each) => each.variation === id));
  return services.every((each) => !!each)
    ? services.reduce((sum, each) => sum + each.minutes, 0)
    : 0;
}

const bookings = `/appointments/online/${shop.booking_name}`;
demo.get(`${bookings}/`, (_, res) => void res.json({ ...booking, last_day: lastDay() }));

demo.get(`${bookings}/free-times/`, (req, res) => {
  const minutes = minutesOf(text(req.query['services']).split(','));
  const first = Date.parse(text(req.query['first_day']));
  const last = Date.parse(text(req.query['last_day']));
  const days: { day: string; times: string[] }[] = [];
  for (let at = first; minutes && at <= last && days.length < 31; at += DAY) {
    const day = new Date(at).toISOString().slice(0, 10);
    days.push({ day, times: timesOn(day, minutes) });
  }
  res.json(days);
});

demo.post(`${bookings}/book/`, (req, res) => {
  const body: Query = req.body ?? {};
  const services: Query[] = Array.isArray(body['services']) ? body['services'] : [];
  const minutes = minutesOf(services.map((each) => each?.['variation']));
  const starts = text(body['starts_at']);
  const problems = {
    ...problemsWith(body),
    ...(!minutes && { services: 'Choose what you would like.' }),
    ...(!!minutes &&
      !timesOn(starts.slice(0, 10), minutes).includes(starts) && {
        starts_at: 'That time was just taken. Choose another.',
      }),
  };
  if (Object.keys(problems).length) return void refuse(res, problems);
  const from = Date.parse(starts);
  keep(booked, randomUUID(), { from, to: from + minutes * MINUTE });
  res.status(201).json({});
});

demo.use((_, res) => void missing(res));
