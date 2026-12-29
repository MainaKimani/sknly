import { product, variation } from '../../testing';
import {
  chosen,
  firstChoice,
  isLeft,
  isSoldOut,
  photosFor,
  pictureUrl,
  priceText,
  sizesLeft,
  slug,
} from './catalogue';

const dress = product({
  available_options: [
    { attribute: 'Size', values: ['S', 'M', 'L'] },
    { attribute: 'Colour', values: ['Red', 'Black'] },
  ],
  variations: [
    variation('s-red', { Size: 'S', Colour: 'Red' }, { in_stock: false }),
    variation('m-red', { Size: 'M', Colour: 'Red' }),
    variation('m-black', { Size: 'M', Colour: 'Black' }, { price: 1200 }),
    variation('l-black', { Size: 'L', Colour: 'Black' }, { price: null }),
  ],
});

describe('what a shopper can choose', () => {
  it('offers only what is left with the rest of the choice', () => {
    expect(isLeft(dress, {}, 'Size', 'M')).toBe(true);
    expect(isLeft(dress, {}, 'Size', 'S')).toBe(false);
    expect(isLeft(dress, { Size: 'M' }, 'Colour', 'Black')).toBe(true);
    // Without a price it cannot be bought.
    expect(isLeft(dress, { Colour: 'Black' }, 'Size', 'L')).toBe(false);
    expect(sizesLeft(dress)).toEqual(['M']);
  });

  it('chooses for them only where there is no choice', () => {
    expect(firstChoice(dress)).toEqual({ Size: 'M' });
    expect(chosen(dress, { Size: 'M' })).toBeNull();
    expect(chosen(dress, { Size: 'M', Colour: 'Black' })?.id).toBe('m-black');
    expect(chosen(product(), {})?.id).toBe('only');
  });

  it('is sold out when nothing can be bought', () => {
    expect(isSoldOut(dress)).toBe(false);
    expect(isSoldOut(product({ variations: [variation('a', {}, { in_stock: false })] }))).toBe(
      true,
    );
    expect(isSoldOut(product({ variations: [] }))).toBe(true);
  });
});

it('says the price, and "from" when it depends', () => {
  expect(priceText(product())).toBe('KSh 1,000');
  expect(priceText(dress)).toBe('From KSh 1,000');
  expect(priceText(product({ variations: [] }))).toBe('');
});

it('shows the photos of what was chosen first', () => {
  const photo = (id: string, is_primary: boolean, shows: string[]) => ({
    ...{ id, is_primary, product_variations: shows, image: id, thumbnail: null, alt_text: '' },
  });
  const both = product({
    images: [photo('main', true, []), photo('pink', false, ['only']), photo('back', false, [])],
  });
  expect(photosFor(both, null).map(({ id }) => id)).toEqual(['main', 'pink', 'back']);
  expect(photosFor(both, both.variations[0]).map(({ id }) => id)).toEqual(['pink', 'main', 'back']);
});

it('makes addresses', () => {
  expect(slug('Suits & Sets')).toBe('suits-sets');
  expect(slug('Appliqué dress ')).toBe('applique-dress');
  expect(pictureUrl('http://localhost:8010/media/a.jpg')).toBe('/media/a.jpg');
  expect(pictureUrl('https://cdn.test/a.jpg')).toBe('https://cdn.test/a.jpg');
});
