type Stage = 'PLACED' | 'CONFIRMED' | 'DISPATCHED' | 'READY' | 'DELIVERED' | 'FULFILLED';

/** An order as Blendy shows it to whoever has its link. */
export interface Order {
  sale: string;
  stage: Stage;
  method: 'DELIVERY' | 'COLLECTION';
  items: {
    id: string;
    product_name: string;
    variation_label: string;
    quantity: number;
    total_price: string;
    photo: string | null;
  }[];
  pay_on_delivery: boolean;
  payment_status: string;
  is_cancelled: boolean;
  /** Cancelled because it was not paid in time. */
  expired: boolean;
  can_pay: boolean;
  shipping_fee: string;
  coupon_discount: string;
  total_amount: string;
  balance_due: string;
  courier_name: string;
  courier_phone: string;
  courier_reference: string;
  timeline: { step: Stage | 'PAID' | 'CANCELLED'; at: string }[];
}

/** Short enough to read out. The staff see the same one. */
export const orderNumber = ({ sale }: Pick<Order, 'sale'>) => sale.slice(0, 8).toUpperCase();

/** Every step on its way, with when it was reached, or null. */
export function steps({ method, pay_on_delivery, timeline }: Order) {
  const collected = method === 'COLLECTION';
  const paid = ['PAID', 'Paid'];
  return [
    ['PLACED', 'Placed'],
    ...(pay_on_delivery ? [] : [paid]),
    ['CONFIRMED', 'Confirmed'],
    collected ? ['READY', 'Ready to collect'] : ['DISPATCHED', 'On its way'],
    ['DELIVERED', collected ? 'Collected' : 'Delivered'],
    ...(pay_on_delivery ? [paid] : []),
    ['FULFILLED', 'Complete'],
  ].map(([step, name]) => ({ name, at: timeline.find((each) => each.step === step)?.at ?? null }));
}

/** Where it is, in a sentence. */
export function standing(order: Order): string {
  const { stage, method, is_cancelled, expired, can_pay, pay_on_delivery } = order;
  if (expired)
    return 'It was not paid in time, so it was cancelled. Order again if you still want it.';
  if (is_cancelled) return 'This order was cancelled.';
  switch (stage) {
    case 'PLACED':
      return can_pay && !pay_on_delivery
        ? 'We start on your order once it is paid.'
        : 'We have your order, and will confirm it soon.';
    case 'CONFIRMED':
      return 'We have confirmed your order and are getting it ready.';
    case 'DISPATCHED':
      return 'Your order is on its way.';
    case 'READY':
      return 'Your order is ready. Come and collect it.';
    default:
      return method === 'COLLECTION'
        ? 'You have collected your order.'
        : 'Your order was delivered.';
  }
}

/** An order in the list of a shopper's account. */
export interface ListedOrder extends Pick<
  Order,
  | 'stage'
  | 'method'
  | 'items'
  | 'total_amount'
  | 'payment_status'
  | 'pay_on_delivery'
  | 'is_cancelled'
> {
  token: string;
  number: string;
  created_at: string;
}

/** Where it is, in a word or two. */
export function whereItIs(order: ListedOrder): string {
  const { stage, method, payment_status, pay_on_delivery, is_cancelled } = order;
  if (is_cancelled) return 'Cancelled';
  if (payment_status === 'REFUNDED') return 'Refunded';
  if (stage === 'PLACED' && payment_status !== 'PAID' && !pay_on_delivery) return 'Not paid yet';
  return {
    PLACED: 'Placed',
    CONFIRMED: 'Confirmed',
    DISPATCHED: 'On its way',
    READY: 'Ready to collect',
    DELIVERED: method === 'COLLECTION' ? 'Collected' : 'Delivered',
    FULFILLED: method === 'COLLECTION' ? 'Collected' : 'Delivered',
  }[stage];
}
