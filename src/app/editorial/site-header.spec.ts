import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { content, shop } from '../../testing';
import { CONTENT } from '../shared/content';
import { SiteHeader } from './site-header';

describe('site header', () => {
  const API = '/api/shoppers/me/';
  const open = async (signedIn: boolean, more = {}) => {
    localStorage.clear();
    if (signedIn) localStorage.setItem('signed-in', 'yes');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: CONTENT, useValue: content },
      ],
    });
    const made = TestBed.createComponent(SiteHeader);
    const http = TestBed.inject(HttpTestingController);
    const settle = async () => {
      for (let turn = 0; turn < 3; turn++) {
        TestBed.tick();
        made.detectChanges();
        await new Promise((done) => setTimeout(done));
      }
    };
    await settle();
    http.expectOne('/api/organization/shop/').flush({ ...shop, ...more });
    await settle();
    const badge = () => made.nativeElement.querySelector('.account') as HTMLElement | null;
    return { http, settle, badge };
  };

  it('asks a guest to sign in', async () => {
    const { http, badge } = await open(false);
    expect(badge()!.textContent!.trim()).toBe('Sign in?');
    http.expectNone(API);
  });

  it('has the first name of who is signed in, once that is known', async () => {
    const { http, settle, badge } = await open(true);
    expect(badge()!.textContent!.trim()).toBe('');
    http.expectOne(API).flush({ name: ' Wanjiku Mwangi', email: '', phone: '', addresses: [] });
    await settle();
    expect(badge()!.textContent!.trim()).toBe('Wanjiku');
    expect(badge()!.getAttribute('aria-label')).toBe('Wanjiku, your account');

    // Signed out in another tab.
    localStorage.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: 'signed-in' }));
    await settle();
    expect(badge()!.textContent!.trim()).toBe('Sign in?');
  });

  it('does not ask them to sign in again when Blendy cannot be reached', async () => {
    const { http, settle, badge } = await open(true);
    http.expectOne(API).flush(null, { status: 502, statusText: 'x' });
    await settle();
    expect(badge()!.textContent!.trim()).toBe('');
    expect(badge()!.getAttribute('aria-label')).toBe('Your account');
  });

  it('has no accounts in a demo', async () => {
    expect((await open(false, { notice: 'A demo.' })).badge()).toBeNull();
  });
});
