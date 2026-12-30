import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { afterNextRender, computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface Address {
  id: string;
  /** Such as "Home". May be empty. */
  label: string;
  address: string;
  /** The id of an area. The business may no longer deliver there. */
  delivery_zone: string | null;
  /** The one that checkout starts with. */
  is_preferred: boolean;
}

export interface Me {
  email: string;
  name: string;
  phone: string;
  addresses: Address[];
}

const KEY = 'signed-in';
const API = '/api/shoppers/';

/**
 * The shopper's account at this store. Who is signed in is in a cookie that this cannot read, so
 * it remembers that somebody is, and does not ask Blendy about guests.
 */
@Injectable({ providedIn: 'root' })
export class Account {
  private http = inject(HttpClient);

  readonly me = signal<Me | null>(null);
  readonly firstName = computed(() => this.me()?.name.trim().split(/\s+/)[0] ?? '');
  /** False while it is being looked up. The server never knows who it is. */
  readonly isReady = signal(false);
  /** Blendy did not say who it is. They may well be signed in. */
  readonly failed = signal(false);

  constructor() {
    afterNextRender(() => {
      this.load();
      // Signed in or out in another tab, such as the one that an email opened.
      window.addEventListener('storage', ({ key }) => key === KEY && this.load());
    });
  }

  async load(): Promise<void> {
    this.failed.set(false);
    if (localStorage.getItem(KEY)) {
      this.isReady.set(false);
      try {
        this.me.set(await firstValueFrom(this.http.get<Me>(API + 'me/')));
      } catch (error) {
        if ((error as HttpErrorResponse).status === 401) this.forget();
        else this.failed.set(true);
      }
    } else this.me.set(null);
    this.isReady.set(true);
  }

  register = (typed: object) => this.send('register/', typed);
  forgot = (email: string) => this.send('reset-password/', { email });
  signIn = async (typed: object) => this.know(await this.send<Me>('sign-in/', typed));
  /** With the token of the link in an email. Opens the account, if it is new. */
  choosePassword = async (token: string, password: string) =>
    this.know(await this.send<Me>('choose-password/', { token, password }));
  confirmEmail = async (token: string) => {
    const { email } = await this.send<{ email: string }>('confirm-email/', { token });
    this.me.update((me) => me && { ...me, email });
    return email;
  };

  async signOut(): Promise<void> {
    await this.send('sign-out/', {});
    this.forget();
  }

  change = async (details: Partial<Me>) =>
    this.me.set(await this.mine(this.http.patch<Me>(API + 'me/', details)));
  changePassword = async (typed: object) =>
    this.know(await this.mine(this.http.post<Me>(API + 'me/password/', typed)));
  changeEmail = (typed: object) => this.mine(this.http.post(API + 'me/email/', typed));

  async close(password: string): Promise<void> {
    await this.mine(this.http.post(API + 'me/close/', { password }));
    this.forget();
  }

  /** Adds an address, or changes the one with this id. */
  async saveAddress(address: Partial<Address>, id?: string): Promise<void> {
    const path = API + 'me/addresses/';
    await this.mine(id ? this.http.patch(`${path}${id}/`, address) : this.http.post(path, address));
    // Another one may no longer be preferred.
    await this.refresh();
  }

  async removeAddress(id: string): Promise<void> {
    await this.mine(this.http.delete(`${API}me/addresses/${id}/`));
    await this.refresh();
  }

  private refresh = async () => this.me.set(await this.mine(this.http.get<Me>(API + 'me/')));

  private send = <T>(path: string, body: object) =>
    firstValueFrom(this.http.post<T>(API + path, body));

  /** Something only a signed-in shopper can ask. They may have been signed out meanwhile. */
  private async mine<T>(asked: Parameters<typeof firstValueFrom<T>>[0]): Promise<T> {
    try {
      return await firstValueFrom(asked);
    } catch (error) {
      if ((error as HttpErrorResponse).status === 401) this.forget();
      throw error;
    }
  }

  private know(me: Me): void {
    localStorage.setItem(KEY, 'yes');
    this.me.set(me);
    this.failed.set(false);
  }

  private forget(): void {
    localStorage.removeItem(KEY);
    this.me.set(null);
  }
}
