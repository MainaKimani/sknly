import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { openPage, pageOf, product, shop, variation } from '../../testing';
import { Bag } from '../shared/bag';

const PRODUCTS = '/api/products/';
const CATEGORIES = '/api/products/categories/';
const SIZES = [{ attribute: 'Size', values: ['S', 'M'] }];
const photo = {
  ...{ id: 'f', image: 'http://b/media/a.jpg', thumbnail: null, alt_text: '' },
  ...{ is_primary: true, product_variations: [] },
};

describe('home', () => {
  it('fills sections from Blendy, and hides those with nothing to show', async () => {
    const page = await openPage('/');
    await page.answer(
      CATEGORIES,
      pageOf({ id: 'c1', name: 'Skincare' }, { id: 'c2', name: 'Spa' }),
    );
    await page.answer('/api/products/best-sellers/', pageOf());
    await page.answer('/api/organization/shop/', shop);
    expect(page.text()).not.toContain('Best sellers');
    expect(page.text()).toContain('Moi Avenue');
  });
});

describe('home hero', () => {
  it('has its words and button even if the photo cannot be found', async () => {
    const page = await openPage('/');
    await page.answerWhere('search', 'H-1', pageOf());
    expect(page.find('h1').textContent).toBe('Soap and more');
    expect(page.find('app-hero a').getAttribute('href')).toBe('/shop/soap');
    expect(page.find('.slide img')).toBe(page.find('.slide:last-child img'));
  });

  it('shows a picture of its own, and has a button for each slide', async () => {
    const page = await openPage('/');
    await page.answerWhere('search', 'H-1', pageOf(product({ images: [photo] })));
    expect(page.find('.slide:last-child img').getAttribute('src')).toBe('/salon.jpg');
    expect(page.find('[aria-label="Slide 2: Our salon"]')).toBeTruthy();
  });
});

describe('home services', () => {
  it('say how long they take and what they cost', async () => {
    const page = await openPage('/');
    await page.answer('/api/organization/shop/', shop);
    await page.answerWhere(
      'kind',
      'SERVICE',
      pageOf(
        product({
          ...{ name: 'Facial', duration_minutes: 60 },
          category: { id: 'c2', name: 'Spa' },
        }),
      ),
    );
    expect(page.text()).toContain('60 minutes, KSh 1,000');
    expect(decodeURIComponent(page.find<HTMLAnchorElement>('app-services a').href)).toContain(
      'Hello Duka, I would like to book: Facial.',
    );
  });
});

describe('home categories', () => {
  it('are those of the content file, with the photo chosen there', async () => {
    const page = await openPage('/');
    await page.answer(
      CATEGORIES,
      pageOf({ id: 'c0', name: 'Shoes' }, { id: 'c1', name: 'Skincare' }),
    );
    const { params } = await page.answerWhere(
      'category',
      'c1',
      pageOf(product({ images: [photo] })),
    );
    expect(params.get('search')).toBe('SKN-1');
    expect(page.find('app-categories a').getAttribute('href')).toBe('/shop/skincare');
    expect(page.text()).not.toContain('Shoes');
  });
});

describe('a page of the content file', () => {
  it('has its own title and heading, also when there are no services', async () => {
    const page = await openPage('/care');
    await page.answerWhere('kind', 'SERVICE', pageOf());
    expect(page.find('h1').textContent).toBe('Our care');
    expect(page.text()).toContain('Any day.');
    expect(document.title).toBe('Care | Duka');
  });

  it('is missing if the content file does not have it', async () => {
    expect((await openPage('/nothing')).text()).toContain('This page is not here');
  });
});

describe('listing', () => {
  it('lists a category by its name in the address', async () => {
    const page = await openPage('/shop/skincare?size=M&sort=-price&page=2');
    await page.answer(CATEGORIES, pageOf({ id: 'c1', name: 'Skincare' }));
    const { params } = await page.answer(PRODUCTS, pageOf(product()));
    expect(Object.fromEntries(params.keys().map((key) => [key, params.get(key)]))).toEqual({
      ...{ category: 'c1', page: '2', page_size: '24', sizes: 'M', ordering: '-price' },
    });
    expect(page.text()).toContain('Tea Toner');
    expect(page.text()).toContain('1 item');
  });

  it('goes back to the first page for another size', async () => {
    const page = await openPage('/shop?page=2');
    await page.answer('/api/products/options/', SIZES);
    await page.answer(PRODUCTS, pageOf(product({ available_options: SIZES })));
    await page.press('M');
    expect(TestBed.inject(Router).url).toBe('/shop?size=M');
  });

  it('asks for a collection by its tag, and keeps the order of best sellers', async () => {
    const acne = await openPage('/collections/acne');
    expect((await acne.answer(PRODUCTS, pageOf())).params.get('tag')).toBe('concern-acne');
    expect(acne.text()).toContain('Nothing here at the moment.');
    TestBed.resetTestingModule();
    const best = await openPage('/collections/best-sellers?sort=price');
    const { params } = await best.answer('/api/products/best-sellers/', pageOf(product()));
    expect(params.has('ordering')).toBe(false);
    expect(best.find('select')).toBeNull();
  });

  it('knows what does not exist from what failed', async () => {
    const wrong = await openPage('/shop/shoes');
    await wrong.answer(CATEGORIES, pageOf({ id: 'c1', name: 'Skincare' }));
    expect(wrong.text()).toContain('This page is not here');
    TestBed.resetTestingModule();
    const down = await openPage('/shop');
    await down.answer(PRODUCTS, null, 502);
    await down.press('Try again');
    await down.answer(PRODUCTS, pageOf(product()));
    expect(down.text()).toContain('Tea Toner');
  });
});

describe('product', () => {
  const sized = product({
    images: [photo],
    available_options: SIZES,
    variations: [variation('s', { Size: 'S' }), variation('m', { Size: 'M' })],
  });

  it('is put in the bag once a size is chosen', async () => {
    const page = await openPage('/products/p1/tea-toner');
    await page.answer(PRODUCTS + 'p1/', sized);
    await page.press('Add to bag');
    expect(page.text()).toContain('Choose a size first.');
    page.find('input').click();
    await page.settle();
    await page.press('Add to bag');
    expect(TestBed.inject(Bag).justAdded()?.variation).toBe('s');
    expect(TestBed.inject(Bag).lines()).toEqual([
      {
        ...{ variation: 's', product: 'p1', name: 'Tea Toner', sku: 'S', options: 'S' },
        ...{ price: 1000, photo: '/media/a.jpg', quantity: 1 },
      },
    ]);
  });

  it('shows one photo, and the one they choose from those below it', async () => {
    const images = ['a', 'b', 'c'].map((id) => ({
      ...{ ...photo, id, image: `/media/${id}.jpg`, is_primary: id === 'a' },
      product_variations: id === 'c' ? ['m'] : [],
    }));
    const page = await openPage('/products/p1/tea-toner');
    await page.answer(PRODUCTS + 'p1/', { ...sized, images });
    const shown = () => page.find('figure img').getAttribute('src');
    const chosen = () => page.find('.thumbnails [aria-current]').getAttribute('aria-label');
    expect([shown(), chosen()]).toEqual(['/media/a.jpg', 'Photo 1 of 3']);
    page.find('.thumbnails li:nth-child(2) button').click();
    await page.settle();
    expect([shown(), chosen()]).toEqual(['/media/b.jpg', 'Photo 2 of 3']);
    // The size it shows.
    page.find('fieldset label:last-child input').click();
    await page.settle();
    expect([shown(), chosen()]).toEqual(['/media/c.jpg', 'Photo 3 of 3']);
  });

  it('has no small photos when there is only one', async () => {
    const page = await openPage('/products/p1/tea-toner');
    await page.answer(PRODUCTS + 'p1/', sized);
    expect(page.find('.thumbnails')).toBeNull();
  });

  it('cannot be bought when sold out, but can be asked about', async () => {
    const page = await openPage('/products/p1/tea-toner');
    await page.answer(
      PRODUCTS + 'p1/',
      product({ variations: [variation('x', {}, { in_stock: false })] }),
    );
    await page.answer('/api/organization/shop/', shop);
    expect(page.text()).toContain('Sold out');
    expect(page.text()).not.toContain('Add to bag');
    const link = page.find<HTMLAnchorElement>('a[href^="https://wa.me/254712345678"]');
    expect(decodeURIComponent(link.href)).toContain('Tea Toner');
  });

  it('that is gone says so', async () => {
    const page = await openPage('/products/p1/x');
    await page.answer(PRODUCTS + 'p1/', null, 404);
    expect(page.text()).toContain('This page is not here');
  });
});

describe('bag', () => {
  const opened = async (now: object | null, status = 200) => {
    const page = await openPage('/bag');
    TestBed.inject(Bag).add(product(), variation('only'), null);
    await page.harness.navigateByUrl('/shop');
    await page.harness.navigateByUrl('/bag');
    await page.settle();
    await page.answer(PRODUCTS + 'p1/', now, status);
    return { ...page, text: () => page.harness.routeNativeElement!.textContent! };
  };

  it('shows what things cost now', async () => {
    const page = await opened(product({ variations: [variation('only', {}, { price: 1500 })] }));
    expect(page.text()).toContain('Some prices have changed');
    expect(TestBed.inject(Bag).total()).toBe(1500);
  });

  it('says what cannot be bought any more', async () => {
    expect((await opened(null, 404)).text()).toContain('Sold out.');
  });

  it('does not call a product sold out because Blendy did not answer', async () => {
    expect((await opened(null, 502)).text()).not.toContain('Sold out.');
  });
});
