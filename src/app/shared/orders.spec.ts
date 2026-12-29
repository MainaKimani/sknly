import { order } from '../../testing';
import { standing, steps } from './orders';

const names = (more: Parameters<typeof order>[0]) => steps(order(more)).map(({ name }) => name);

it('puts paying where it happens', () => {
  expect(names({})).toEqual([
    ...['Placed', 'Paid', 'Confirmed', 'On its way', 'Delivered', 'Complete'],
  ]);
  expect(names({ pay_on_delivery: true, method: 'COLLECTION' })).toEqual([
    ...['Placed', 'Confirmed', 'Ready to collect', 'Collected', 'Paid', 'Complete'],
  ]);
});

it('knows when each step was reached', () => {
  const [placed, paid] = steps(order({}));
  expect([placed.at, paid.at]).toEqual(['2026-12-30T09:00:00+03:00', null]);
});

it('says why an order was cancelled only as far as it is known', () => {
  expect(standing(order({ is_cancelled: true, expired: true }))).toContain('not paid in time');
  expect(standing(order({ is_cancelled: true }))).toBe('This order was cancelled.');
  expect(standing(order({}))).toContain('once it is paid');
  expect(standing(order({ pay_on_delivery: true }))).toContain('will confirm it soon');
});
