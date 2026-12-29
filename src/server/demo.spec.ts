// @vitest-environment node
import express from 'express';
import { createServer } from 'node:http';
import { AddressInfo } from 'node:net';
import { content } from '../store/content';
import { demo } from './demo';

const server = createServer(express().use('/api', demo));
const ask = async (path: string, body?: object) => {
  const { port } = server.address() as AddressInfo;
  const answer = await fetch(`http://localhost:${port}/api${path}`, {
    ...(body && { method: 'POST', body: JSON.stringify(body) }),
    headers: { 'content-type': 'application/json' },
  });
  return { status: answer.status, body: await answer.json() };
};
const who = {
  ...{ customer_name: 'A', customer_phone: '0712 345 678', customer_email: 'a@b.test' },
};
const buy = async (more = {}) => {
  const { results } = (await ask('/products/?search=toner')).body;
  const [{ id, price }] = results[0].variations;
  const items = [{ product_variation: id, quantity: 2, unit_price: price }];
  return { price, answer: await ask('/sales/sales/', { items, ...who, ...more }) };
};

beforeAll(() => new Promise<void>((done) => server.listen(0, done)));
afterAll(() => void server.close());
afterEach(() => void vi.useRealTimers());

it('finds products', async () => {
  const [all, category] = [
    (await ask('/products/?page_size=3')).body,
    (await ask('/products/categories/')).body.results[0],
  ];
  expect([all.results.length, all.total_items > 3]).toEqual([3, true]);
  const inIt = (await ask(`/products/?category=${category.id}&ordering=price`)).body.results;
  expect(new Set(inIt.map((each: typeof category) => each.category.id))).toEqual(
    new Set([category.id]),
  );
  expect((await ask(`/products/${inIt[0].id}/`)).body.name).toBe(inIt[0].name);
  expect((await ask('/products/none/')).status).toBe(404);
  expect((await ask('/products/best-sellers/')).body.total_items).toBeGreaterThan(0);
});

it('has the photos that the pages ask for by product code', async () => {
  const codes = JSON.stringify(content).match(/(?<=")SKN?-\d+(?=")/g)!;
  expect(codes.length).toBeGreaterThan(2);
  for (const code of codes) {
    const { results } = (await ask(`/products/?search=${code}&page_size=1`)).body;
    expect([code, results[0]?.images.length > 0]).toEqual([code, true]);
  }
});

it('takes an order through to the end once it is paid', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const { price, answer } = await buy();
  const track = `/orders/track/${answer.body.order_token}/`;
  const placed = (await ask(track)).body;
  expect(placed).toMatchObject({ stage: 'PLACED', can_pay: true, method: 'COLLECTION' });
  expect(+placed.balance_due).toBe(price * 2);

  const pay = async (phone_number: string) => {
    const { id } = (await ask('/payments/payments/', { sale: placed.sale, phone_number })).body;
    expect((await ask(`/payments/payments/${id}/status/`)).body.status).toBe('PENDING');
    vi.setSystemTime(Date.now() + 5_000);
    return (await ask(`/payments/payments/${id}/status/`)).body.status;
  };
  expect(await pay('0712345000')).toBe('FAILED');
  expect(await pay('0712345678')).toBe('SUCCEEDED');
  vi.setSystemTime(Date.now() + 60_000);
  expect((await ask(track)).body).toMatchObject({ stage: 'FULFILLED', can_pay: false });
});

it('delivers before it is paid when it is paid later', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const { answer } = await buy({ pay_on_delivery: true });
  vi.setSystemTime(Date.now() + 60_000);
  const { body } = await ask(`/orders/track/${answer.body.order_token}/`);
  expect(body).toMatchObject({ stage: 'DELIVERED', can_pay: true });
});

it('refuses what Blendy would', async () => {
  const { answer } = await buy({ customer_phone: '0712', shipping_address: '' });
  expect(answer.status).toBe(400);
  expect(Object.keys(answer.body)).toEqual([
    ...['customer_phone', 'delivery_zone', 'shipping_address'],
  ]);
  expect((await buy({ items: [] })).answer.body.items).toBeDefined();
});

it('books a free time once', async () => {
  const { services, last_day } = (await ask('/appointments/online/sknly/')).body;
  const { variation } = services[0];
  const free = async () =>
    (
      await ask(
        `/appointments/online/sknly/free-times/?services=${variation}&first_day=${last_day.slice(0, 8)}01&last_day=${last_day}`,
      )
    ).body.flatMap(({ times }: { times: string[] }) => times);
  const [starts_at] = await free();
  const book = () =>
    ask('/appointments/online/sknly/book/', { services: [{ variation }], starts_at, ...who });
  expect((await book()).status).toBe(201);
  expect(await free()).not.toContain(starts_at);
  expect((await book()).body.starts_at).toBeDefined();
});
