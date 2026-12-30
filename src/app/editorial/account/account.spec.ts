import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { openPage, pageOf, shop } from '../../../testing';
import { Me } from '../../shared/account';

const API = '/api/shoppers/';
const SHOP = '/api/organization/shop/';
const home = {
  ...{ id: 'a1', label: 'Home', address: 'House 4', delivery_zone: 'z1', is_preferred: true },
};
const office = {
  ...{ id: 'a2', label: 'Office', address: 'Floor 9', delivery_zone: null, is_preferred: false },
};
const me: Me = {
  ...{ email: 'w@example.test', name: 'Wanjiku', phone: '+254712345678' },
  addresses: [home, office],
};
const zones = [
  { id: 'z1', name: 'Lavington', fee: '250.00', note: '' },
  { id: 'z2', name: 'Elsewhere', fee: '450.00', note: '' },
];
const listed = {
  ...{ token: 'tok', number: 'ABCDEF12', created_at: '2026-12-30T09:00:00+03:00' },
  ...{ stage: 'PLACED', method: 'DELIVERY', items: [], total_amount: '2250.00' },
  ...{ payment_status: 'UNPAID', pay_on_delivery: false, is_cancelled: false },
};

const opened = async (url: string, { signedIn = false } = {}) => {
  localStorage.clear();
  if (signedIn) localStorage.setItem('signed-in', 'yes');
  const page = await openPage(url, true);
  const type = (name: string, value: string) =>
    (page.find<HTMLInputElement>(`:is(input, textarea)[name=${name}]`).value = value);
  const send = async () => {
    page.find('[type=submit]').click();
    await page.settle();
  };
  return { ...page, type, send };
};
const signedIn = async () => {
  const page = await opened('/account', { signedIn: true });
  await page.answer(API + 'me/', me);
  await page.answer(API + 'me/orders/', pageOf(listed));
  return page;
};

describe('account', () => {
  it('asks a guest to sign in, without asking Blendy who they are', async () => {
    const page = await opened('/account');
    page.type('email', 'w@example.test');
    page.type('password', ' with spaces ');
    await page.send();
    const wrong = { detail: ['The email or password is not right.'] };
    const sent = await page.answer(API + 'sign-in/', wrong, 400);
    expect(sent.body).toEqual({ email: 'w@example.test', password: ' with spaces ' });
    expect(page.text()).toContain('The email or password is not right.');

    await page.send();
    await page.answer(API + 'sign-in/', me);
    expect(page.text()).toContain('Hello, Wanjiku');
    expect(localStorage.getItem('signed-in')).toBeTruthy();
  });

  it('shows orders, addresses and details', async () => {
    const page = await signedIn();
    expect(page.text()).toContain('Order ABCDEF12');
    expect(page.text()).toContain('Not paid yet');
    expect(page.text()).toContain('House 4');
    expect(page.text()).toContain('w@example.test');
  });

  it('forgets who was signed in once Blendy does', async () => {
    const page = await opened('/account', { signedIn: true });
    await page.answer(API + 'me/', { detail: 'Sign in first.' }, 401);
    expect(page.find('h1').textContent).toContain('Sign in');
    expect(localStorage.getItem('signed-in')).toBeNull();
  });

  it('does not take a fault for being signed out', async () => {
    const page = await opened('/account', { signedIn: true });
    await page.answer(API + 'me/', null, 502);
    await page.press('Try again');
    await page.answer(API + 'me/', me);
    expect(page.text()).toContain('Hello, Wanjiku');
  });

  it('is asked for with an address or without', async () => {
    const page = await opened('/account/new');
    await page.answer(SHOP, { ...shop, delivery_zones: zones });
    page.type('name', 'Wanjiku');
    page.type('phone', '12');
    page.type('email', 'w@example.test');
    await page.send();
    const sent = await page.answer(API + 'register/', { phone: ['Not a number.'] }, 400);
    expect(sent.body).toEqual({
      ...{ name: 'Wanjiku', phone: '12', email: 'w@example.test' },
      ...{ address: '', delivery_zone: null },
    });
    expect(page.find('#phone-help').textContent).toContain('Not a number.');
    await page.send();
    await page.answer(API + 'register/', {});
    expect(page.text()).toContain('We sent a link to w@example.test');
  });

  it('opens with the link in the email', async () => {
    const page = await opened('/account/password#a:b-c');
    await page.answer(API + 'check-link/', {});
    page.type('password', 'Mango-tree-42');
    page.type('password_again', 'Mango-tree-24');
    await page.send();
    expect(page.find('#password_again-help').textContent).toContain('not the same');
    page.type('password_again', 'Mango-tree-42');
    await page.send();
    const sent = await page.answer(API + 'choose-password/', me);
    expect(sent.body).toEqual({ token: 'a:b-c', password: 'Mango-tree-42' });
    await vi.waitFor(() => expect(TestBed.inject(Location).path(true)).toBe('/account'));
  });

  it('says when a link no longer works', async () => {
    const page = await opened('/account/password#old');
    await page.answer(API + 'check-link/', {});
    page.type('password', 'Mango-tree-42');
    page.type('password_again', 'Mango-tree-42');
    await page.send();
    await page.answer(API + 'choose-password/', { token: ['Too old.'] }, 400);
    expect(page.text()).toContain('This link does not work');
    expect((await reopened('/account/email')).text()).toContain('This link does not work');
  });

  it('keeps many addresses', async () => {
    const page = await signedIn();
    await page.answer(SHOP, { ...shop, delivery_zones: zones });
    await page.press('Add an address');
    page.type('address', 'Gate B');
    const area = page.find<HTMLSelectElement>('#zone');
    area.value = 'z2';
    area.dispatchEvent(new Event('change'));
    await page.send();
    const sent = await page.answer(API + 'me/addresses/', {}, 201);
    expect(sent.body).toEqual({ label: '', address: 'Gate B', delivery_zone: 'z2' });
    await page.answer(API + 'me/', me);
    expect(page.find('#address')).toBeNull();

    await page.press('Prefer Office');
    const prefer = await page.answer(API + 'me/addresses/a2/', {});
    expect([prefer.method, prefer.body]).toEqual(['PATCH', { is_preferred: true }]);
    await page.answer(API + 'me/', me);
    await page.press('Remove Office');
    expect((await page.answer(API + 'me/addresses/a2/', null, 204)).method).toBe('DELETE');
    await page.answer(API + 'me/', { ...me, addresses: [home] });
    expect(page.text()).not.toContain('Floor 9');
  });

  it('checks a link before anything is typed', async () => {
    const page = await opened('/account/password#used');
    expect(page.find('input')).toBeNull();
    const asked = await page.answer(API + 'check-link/', { token: ['Used.'] }, 400);
    expect(asked.body).toEqual({ token: 'used' });
    expect(page.text()).toContain('This link does not work');
    expect(page.find('input')).toBeNull();
  });

  it('lets them try when a link could not be checked', async () => {
    const page = await opened('/account/password#a');
    await page.answer(API + 'check-link/', null, 502);
    expect(page.find('input[name=password]')).not.toBeNull();
  });

  it('ticks off what a new password needs', async () => {
    const page = await opened('/account/password#a');
    await page.answer(API + 'check-link/', {});
    const met = async (password: string) => {
      page.type('password', password);
      page.find('input[name=password]').dispatchEvent(new Event('input', { bubbles: true }));
      await page.settle();
      return [...page.harness.routeNativeElement!.querySelectorAll('li.met')].map(
        (each) => each.textContent!.trim().split(',')[0],
      );
    };
    expect(await met('')).toEqual([]);
    expect(await met('mango')).toEqual(['A small letter']);
    expect(await met('MANGO 42')).toEqual([
      ...['At least 8 characters', 'A capital letter', 'A number'],
    ]);
    expect(await met('Mango-tree-42')).toHaveLength(5);
  });

  it('shows a password and hides it again', async () => {
    const page = await opened('/account');
    page.type('password', 'secret');
    const box = page.find<HTMLInputElement>('input[name=password]');
    for (const [said, type] of [
      ['Show: Password', 'text'],
      ['Hide: Password', 'password'],
    ]) {
      page.find(`[aria-label="${said}"]`).click();
      await page.settle();
      expect([box.type, box.value]).toEqual([type, 'secret']);
    }
  });

  it('changes the password once it is typed the same twice', async () => {
    const page = await signedIn();
    await page.press('Change password');
    page.type('password', 'old');
    page.type('new_password', 'Mango-tree-42');
    page.type('password_again', 'other');
    await page.send();
    expect(page.text()).toContain('not the same');
    page.type('password_again', 'Mango-tree-42');
    await page.send();
    const sent = await page.answer(API + 'me/password/', me);
    expect(sent.body).toEqual({ password: 'old', new_password: 'Mango-tree-42' });
  });

  it('is closed with the password only', async () => {
    const page = await signedIn();
    await page.press('Close account');
    page.type('password', 'wrong');
    await page.send();
    await page.answer(API + 'me/close/', { password: 'This is not your password.' }, 400);
    expect(page.text()).toContain('This is not your password.');
    await page.send();
    await page.answer(API + 'me/close/', null, 204);
    expect(page.find('h1').textContent).toContain('Sign in');
  });
});

const reopened = (url: string) => {
  TestBed.resetTestingModule();
  return opened(url);
};

describe('checkout with an account', () => {
  const line = {
    ...{ variation: 'v1', product: 'p1', name: 'Tea Toner', sku: 'T', options: '' },
    ...{ price: 1000, photo: null, quantity: 2 },
  };
  const checkout = async () => {
    localStorage.setItem('bag', JSON.stringify([line]));
    localStorage.setItem('signed-in', 'yes');
    const page = await openPage('/checkout', true);
    await page.answer(SHOP, { ...shop, delivery_zones: zones });
    await page.answer(API + 'me/', me);
    const choose = async (number: number) => {
      page.harness
        .routeNativeElement!.querySelectorAll<HTMLElement>('[name=saved]')
        [number].click();
      await page.settle();
    };
    const send = async () => {
      page.find('[type=submit]').click();
      await page.settle();
      return (await page.answer('/api/sales/sales/', { order_token: 'tok' }, 201)).body;
    };
    return { ...page, choose, send };
  };

  it('starts with their details and preferred address', async () => {
    const page = await checkout();
    expect(page.find('.total').textContent).toContain('KSh 2,250');
    expect(page.find('#shipping_address')).toBeNull();
    expect(await page.send()).toMatchObject({
      ...{ customer_name: 'Wanjiku', customer_phone: '+254712345678' },
      ...{ customer_email: 'w@example.test' },
      ...{ shipping_address: 'House 4', delivery_zone: 'z1' },
    });
  });

  it('asks for the area of an address that has none', async () => {
    const page = await checkout();
    await page.choose(1);
    expect(page.find('.total').textContent).not.toContain('2,250');
    const box = page.find<HTMLSelectElement>('#zone');
    box.value = 'z2';
    box.dispatchEvent(new Event('change'));
    await page.settle();
    expect(page.find('.total').textContent).toContain('KSh 2,450');
    expect(await page.send()).toMatchObject({
      ...{ shipping_address: 'Floor 9', delivery_zone: 'z2' },
    });
  });

  it('saves another address for next time', async () => {
    const page = await checkout();
    await page.choose(2);
    const box = page.find<HTMLSelectElement>('#zone');
    box.value = 'z2';
    box.dispatchEvent(new Event('change'));
    page.find<HTMLTextAreaElement>('#shipping_address').value = 'Gate B';
    await page.send();
    const saved = await page.answer(API + 'me/addresses/', {}, 201);
    expect(saved.body).toEqual({ address: 'Gate B', delivery_zone: 'z2' });
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/orders/tok'));
  });
});
