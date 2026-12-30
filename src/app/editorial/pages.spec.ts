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
    expect(page.find('.slide img')).toBe(page.find('.slide + .slide img'));
  });

  it('shows a picture of its own, and has a button for each slide', async () => {
    const page = await openPage('/');
    await page.answerWhere('search', 'H-1', pageOf(product({ images: [photo] })));
    expect(page.find('.slide + .slide img').getAttribute('src')).toBe('/salon.jpg');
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
    expect(page.text()).toContain('60 minutes');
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
      'search',
      'SKN-1',
      pageOf(product({ images: [photo] })),
    );
    expect(params.get('search')).toBe('SKN-1');
    await page.answerWhere('category', 'c1', { ...pageOf(), total_items: 12 });
    expect(page.find('app-categories a').textContent).toContain('12 pieces');
    expect(page.find('app-categories h2').textContent).toBe('Our categories');
    expect(page.find('app-categories em').textContent).toBe('categories');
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

  it('takes its main heading from whatever section comes first', async () => {
    expect((await openPage('/about')).find('h1').textContent).toBe('Who we are');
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

  it('has the banner of its address, and links to the other parts of the shop', async () => {
    const page = await openPage('/shop/skincare');
    await page.answer(CATEGORIES, pageOf({ id: 'c1', name: 'Skincare' }));
    expect(page.text()).toContain('For every skin.');
    expect(page.find('header img').getAttribute('src')).toBe('/campaign/skin.jpg');
    expect(page.find('header [aria-current]').textContent).toBe('Skincare');
    expect(page.find('header nav').querySelectorAll('a')).toHaveLength(2);
    TestBed.resetTestingModule();
    const searched = await openPage('/shop?q=soap');
    expect(searched.find('header [aria-current]')).toBeNull();
    expect(searched.find('h1').textContent).toBe('Results for “soap”');
  });

  it('can be narrowed to a price, but not to one that is made up', async () => {
    const page = await openPage('/shop?price=5000-15000');
    const { params } = await page.answer(PRODUCTS, pageOf());
    expect([params.get('min_price'), params.get('max_price')]).toEqual(['5000', '15000']);
    expect(page.text()).toContain('Nothing here at that price.');
    TestBed.resetTestingModule();
    const wrong = await openPage('/shop?price=x-1');
    expect((await wrong.answer(PRODUCTS, pageOf())).params.has('min_price')).toBe(false);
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

describe('quick add', () => {
  const listed = async (more: object) => {
    const page = await openPage('/shop');
    await page.answer(PRODUCTS, pageOf(product(more)));
    page.find('.add')?.click();
    await page.settle();
    return page;
  };
  const inBag = () =>
    TestBed.inject(Bag)
      .lines()
      .map(({ variation }) => variation);

  it('puts something with nothing to choose straight in the bag', async () => {
    await listed({});
    expect(inBag()).toEqual(['only']);
  });

  it('asks which one, of those that are left', async () => {
    const page = await listed({
      available_options: SIZES,
      variations: [
        ...[variation('s', { Size: 'S' }), variation('m', { Size: 'M' })],
        variation('l', { Size: 'L' }, { in_stock: false }),
      ],
    });
    expect(inBag()).toEqual([]);
    expect(page.find('.choices').textContent!.replace(/\s/g, '')).toBe('SM');
    await page.press('M');
    expect(inBag()).toEqual(['m']);
  });

  it('is not there for what is sold out', async () => {
    const page = await listed({ variations: [variation('x', {}, { in_stock: false })] });
    expect(page.find('.add')).toBeNull();
    expect(page.text()).toContain('Sold out');
  });
});

describe('the guide', () => {
  it('shows what is left of the collection they answered with, and adds it all', async () => {
    const page = await openPage('/guide');
    page.find('.answers button').click();
    await page.settle();
    const gone = [variation('x', {}, { in_stock: false })];
    const { params } = await page.answer(
      PRODUCTS,
      pageOf(
        product({ id: 'p0', name: 'Gone', variations: gone }),
        product({ id: 'p1', variations: [variation('a')] }),
        product({ id: 'p2', variations: [variation('b')] }),
      ),
    );
    expect(params.get('tag')).toBe('concern-acne');
    expect(page.text()).not.toContain('Gone');
    await page.press('Add all to bag, KSh 2,000');
    expect(TestBed.inject(Bag).count()).toBe(2);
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
    await page.press('Add to bag, KSh 1,000');
    expect(page.text()).toContain('Choose a size first.');
    page.find('input').click();
    await page.settle();
    await page.press('Add to bag, KSh 1,000');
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
    const link = page.find<HTMLAnchorElement>('.ask');
    expect(link.href).toContain('https://wa.me/254712345678');
    const message = decodeURIComponent(link.href);
    expect(message).toContain('Tea Toner');
    expect(message).toMatch(/\nhttps?:\/\/[^/]+\/products\/p1\/tea-toner$/);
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

describe('a page to read', () => {
  const zones = [{ id: 'z2', name: 'Elsewhere', fee: '450.00', note: '' }];
  it('lists the areas, and says what is not decided', async () => {
    const page = await openPage('/returns');
    await page.answer('/api/organization/shop/', { ...shop, delivery_zones: zones });
    expect(page.harness.routeNativeElement!.querySelectorAll('h1').length).toBeGreaterThan(0);
    expect(page.text()).toContain('Elsewhere KSh 450');
    expect(page.text()).toContain('Not decided yet: How many days.');
    expect(document.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex');
    expect(page.find('[href^="tel:"]').textContent).toContain('0712 345 678');
  });

  it('lists branches with their hours, or else the address', async () => {
    const page = await openPage('/returns');
    const town = {
      ...{ id: 'b1', name: 'Town', address: 'Moi Avenue 4', phone: '0799 000 000' },
      ...{ hours: [{ weekday: 1, starts: '09:00:00', ends: '17:00:00' }], other_hours: [] },
    };
    const karen = { ...town, id: 'b2', name: 'Karen', address: 'Karen Road', hours: [] };
    await page.answer('/api/organization/shop/', { ...shop, branches: [town, karen] });
    expect(page.text()).toContain('Our branches');
    expect(page.find('app-contact dt').textContent).toBe('Monday');
    expect(page.find('app-contact dd').textContent).toBe('9:00 am to 5:00 pm');
    expect(page.text()).toContain('Karen Road');
    expect(page.find('[href="tel:0799 000 000"]')).not.toBeNull();

    TestBed.resetTestingModule();
    const without = await openPage('/returns');
    await without.answer('/api/organization/shop/', shop);
    expect(without.text()).toContain('Where we are');
    expect(without.find('address').textContent).toBe('Moi Avenue');
  });
});
