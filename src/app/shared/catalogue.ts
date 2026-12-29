/** Products as Blendy shows them to shoppers. */

export interface Page<T> {
  results: T[];
  total_items: number;
  total_pages: number;
}

export interface Category {
  id: string;
  name: string;
}

export interface Variation {
  id: string;
  sku: string;
  /** Null when it has none, and so cannot be bought. */
  price: number | null;
  in_stock: boolean;
  options: { attribute: string; value: string }[];
}

export interface Photo {
  id: string;
  image: string;
  thumbnail: string | null;
  alt_text: string;
  is_primary: boolean;
  /** The variations it shows. None means all of them. */
  product_variations: string[];
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: Category | null;
  /** Of a service. */
  duration_minutes?: number | null;
  /** Such as "50 ml". */
  measured: string;
  images: Photo[];
  variations: Variation[];
  available_options: { attribute: string; values: string[] }[];
}

export type Choice = Record<string, string>;

export const slug = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const linkTo = (product: { id: string; name: string }) => [
  '/products',
  product.id,
  slug(product.name) || 'product',
];

export const shillings = (amount: number | string) =>
  'KSh ' + Number(amount).toLocaleString('en-KE', { maximumFractionDigits: 2 });

/** "KSh 1,400", or "From KSh 1,400" when it depends on the choice. */
export function priceText({ variations }: Pick<Product, 'variations'>): string {
  const prices = variations.flatMap(({ price }) => (price === null ? [] : [price]));
  if (!prices.length) return '';
  const least = Math.min(...prices);
  return (Math.max(...prices) > least ? 'From ' : '') + shillings(least);
}

export const canBuy = ({ in_stock, price }: Variation) => in_stock && price !== null;

export const isSoldOut = ({ variations }: Pick<Product, 'variations'>) => !variations.some(canBuy);

/** The sizes left, in the order the shop gave them. */
export function sizesLeft({ available_options, variations }: Product): string[] {
  const sizes = available_options.find(({ attribute }) => attribute === 'Size')?.values ?? [];
  return sizes.filter((size) => variations.some((each) => canBuy(each) && has(each, 'Size', size)));
}

const has = (variation: Variation, attribute: string, value: string) =>
  variation.options.some((each) => each.attribute === attribute && each.value === value);

const matches = (variation: Variation, choice: Choice) =>
  Object.entries(choice).every(([attribute, value]) => has(variation, attribute, value));

/** Whether anything is left with this value and the rest of the choice. */
export const isLeft = (product: Product, choice: Choice, attribute: string, value: string) =>
  product.variations.some(
    (each) => canBuy(each) && matches(each, { ...choice, [attribute]: value }),
  );

/** The one variation chosen, once every option has a value. */
export function chosen(product: Product, choice: Choice): Variation | null {
  if (product.available_options.some(({ attribute }) => !choice[attribute])) return null;
  return product.variations.find((each) => matches(each, choice)) ?? null;
}

/** What to begin with: options that leave nothing to choose are chosen already. */
export function firstChoice(product: Product): Choice {
  const left = product.variations.filter(canBuy);
  const choice: Choice = {};
  for (const { attribute } of product.available_options) {
    const values = new Set(
      left.flatMap(({ options }) =>
        options.filter((each) => each.attribute === attribute).map(({ value }) => value),
      ),
    );
    if (values.size === 1) choice[attribute] = [...values][0];
  }
  return choice;
}

/** The photos of what is chosen first, then the others, with the main one leading. */
export function photosFor(product: Product, variation: Variation | null): Photo[] {
  const rank = (photo: Photo) =>
    (variation && photo.product_variations.includes(variation.id) ? 0 : 2) +
    (photo.is_primary ? 0 : 1);
  return [...product.images].sort((a, b) => rank(a) - rank(b));
}

/** Pictures come through the store's own address, wherever Blendy says they are. */
export function pictureUrl(url: string): string {
  const { pathname } = new URL(url, 'http://store');
  return pathname.startsWith('/media/') ? pathname : url;
}
