import { ViewportScroller } from '@angular/common';
import { Component, computed, ElementRef, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Account } from '../shared/account';
import { Bag } from '../shared/bag';
import { CONTENT } from '../shared/content';
import { Shop } from '../shared/shop';
import { Found } from './found';

@Component({
  selector: 'app-site-header',
  imports: [Found, RouterLink],
  template: `
    @if (shop.details()?.notice; as notice) {
      <p class="strip dark">{{ notice }}</p>
    } @else if (!isHidden() && shop.delivery()) {
      <p class="strip dark">
        {{ shop.delivery() }}
        @if (store.strip; as strip) {
          <span class="dot" aria-hidden="true">·</span>{{ strip }}
        }
        @if (shop.details()?.contact_phone; as phone) {
          <span class="wide"><span class="dot" aria-hidden="true">·</span>{{ phone }}</span>
        }
        <button type="button" aria-label="Hide this line" (click)="isHidden.set(true)">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
      </p>
    }
    <header>
      <button type="button" class="tool menu" aria-label="Menu" (click)="menu.showModal()">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h18M3 16h18" /></svg>
      </button>
      <a class="brand" routerLink="/">{{ store.name }}</a>
      <div class="tools">
        <button type="button" class="tool" aria-label="Search" (click)="find(finder)">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="M15.5 15.5L21 21" />
          </svg>
        </button>
        @if (!shop.details()?.notice) {
          <a class="tool account" routerLink="/account" [attr.aria-label]="accountLabel()">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4.5 21a7.5 7.5 0 0115 0" />
            </svg>
            @if (who(); as name) {
              <span class="who">{{ name }}</span>
            }
          </a>
        }
        <button
          type="button"
          class="tool bag"
          (click)="bag.isOpen.set(true)"
          [attr.aria-label]="'Bag, ' + bag.count() + (bag.count() === 1 ? ' item' : ' items')"
        >
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4.5 8h15l1 13h-17zM8.5 8a3.5 3.5 0 017 0" />
          </svg>
          <span class="word">Bag</span>
          <span class="count" [class.none]="!bag.count()">{{ bag.count() }}</span>
        </button>
      </div>
      <nav aria-label="Shop">
        <ul>
          @for (item of store.menu; track item.label) {
            <li>
              <a [routerLink]="item.path" [class.here]="isHere(item.path)">{{ item.label }}</a>
            </li>
          }
        </ul>
      </nav>
    </header>

    <dialog #menu class="panel side" aria-label="Menu" (click)="leave($event, menu)">
      <button type="button" class="close" aria-label="Close" (click)="menu.close()">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
      <ul>
        @for (item of store.menu; track item.label) {
          <li>
            <a [routerLink]="item.path">{{ item.label }}</a>
          </li>
        }
        <!-- A demo has no accounts, as it sends no emails. -->
        @if (!shop.details()?.notice) {
          <li>
            <a class="mine" routerLink="/account" [attr.aria-label]="accountLabel()">
              <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4.5 21a7.5 7.5 0 0115 0" />
              </svg>
              {{ who() || 'Your account' }}</a
            >
          </li>
        }
      </ul>
    </dialog>

    <dialog
      #finder
      class="panel top"
      aria-label="Search"
      (click)="leave($event, finder)"
      (close)="isFinding.set(false)"
    >
      @if (isFinding()) {
        <form role="search" (submit)="search($event, finder)">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="M15.5 15.5L21 21" />
          </svg>
          <input
            name="q"
            type="search"
            autocomplete="off"
            autofocus
            placeholder="What are you looking for?"
            aria-label="What are you looking for?"
            (input)="type($any($event.target).value)"
          />
          <button type="submit">Search</button>
          <button type="button" class="close" aria-label="Close" (click)="finder.close()">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </form>
        <app-found [q]="typed()" />
        <ul>
          @for (each of store.collections; track each.slug) {
            <li>
              <a class="link unlined" [routerLink]="['/collections', each.slug]">{{ each.name }}</a>
            </li>
          }
        </ul>
      }
    </dialog>
  `,
  styles: `
    :host {
      display: contents;
    }
    .strip {
      position: relative;
      padding: 0.4375rem 2.5rem;
      font-size: 0.75rem;
      letter-spacing: 0.1em;
      line-height: 1.8;
      text-align: center;
      text-transform: uppercase;
    }
    .strip button {
      position: absolute;
      inset: 0 0.25rem 0 auto;
      display: grid;
      place-items: center;
      width: 2.5rem;
      padding: 0;
      border: 0;
      background: none;
    }
    .strip .icon {
      width: 0.8125rem;
      height: 0.8125rem;
    }
    .dot {
      margin-inline: 0.75rem;
      color: var(--rose);
    }
    .wide {
      display: none;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 10;
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      gap: 1rem;
      align-items: center;
      height: var(--header);
      padding-inline: var(--edge);
      background: rgb(from var(--paper) r g b / 0.95);
      backdrop-filter: blur(12px);
      box-shadow: 0 2px 14px rgb(from var(--ink) r g b / 0.09);
    }
    nav {
      display: none;
    }
    .brand {
      font: 400 1.75rem/1 var(--font-display);
      letter-spacing: 0.26em;
      margin-right: -0.26em;
      text-decoration: none;
    }
    .tools {
      display: flex;
      align-items: center;
      justify-self: end;
      gap: 0.25rem;
      margin-right: -0.6875rem;
    }
    .tool {
      position: relative;
      display: grid;
      place-items: center;
      width: 2.75rem;
      height: 2.75rem;
      padding: 0;
      border: 0;
      background: none;
    }
    .menu {
      margin-left: -0.6875rem;
    }
    .count {
      position: absolute;
      top: 0.125rem;
      right: 0;
      min-width: 1.125rem;
      padding-inline: 0.25rem;
      border-radius: 1rem;
      background: var(--accent);
      color: var(--on-primary);
      font-size: 0.6875rem;
      font-weight: 600;
      line-height: 1.125rem;
      text-align: center;
    }
    /* On a phone it is in the menu, as there is no room for it here. */
    .account,
    .none,
    .word {
      display: none;
    }
    .side {
      --from: translateX(-100%);
      width: min(24rem, 100vw);
      height: 100dvh;
    }
    .side li a {
      display: block;
      padding-block: 0.625rem;
      border-bottom: 1px solid var(--line);
      font: 400 1.75rem/1.2 var(--font-display);
      text-decoration: none;
    }
    .side .mine {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .top {
      --from: translateY(-100%);
      width: 100%;
      padding-block: 1rem 2rem;
    }
    .top > * {
      display: block;
      max-width: 64rem;
      margin-inline: auto;
    }
    .top form {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      border-bottom: 1px solid var(--ink);
    }
    .top form:focus-within {
      box-shadow: 0 1px 0 var(--ink);
    }
    .top form > .icon {
      flex: none;
      width: 1.125rem;
      color: var(--accent);
    }
    .top input {
      flex: 1;
      min-width: 0;
      height: 3.5rem;
      padding: 0;
      border: 0;
      border-radius: 0;
      outline: none;
      background: none;
      font-size: 1rem;
    }
    .top [type='submit'] {
      min-height: 2.75rem;
      padding: 0;
      border: 0;
      background: none;
      font-size: 0.8125rem;
      font-weight: 500;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .top .close {
      height: 2.75rem;
      margin: 0 -0.75rem 0 0;
    }
    .top ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0 1.75rem;
      margin-top: 1.25rem;
    }
    .top ul a {
      font-size: 0.8125rem;
    }
    @media (min-width: 48rem) {
      .account,
      .bag {
        width: auto;
        height: 2.625rem;
        padding-inline: 0.875rem;
        font-size: 0.8125rem;
        font-weight: 500;
      }
      .account {
        display: flex;
        justify-content: center;
        gap: 0.5rem;
        min-width: 2.75rem;
        margin-left: 0.5rem;
        border: 1px solid var(--line);
        text-decoration: none;
      }
      .account:hover {
        border-color: var(--ink);
      }
      .account .icon {
        flex: none;
        width: 1rem;
        height: 1rem;
      }
      .who {
        max-width: 5.5rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .bag {
        grid-auto-flow: column;
        gap: 0.625rem;
        margin: 0 0.6875rem 0 0.5rem;
        background: var(--primary);
        color: var(--on-primary);
        letter-spacing: 0.1em;
        text-transform: uppercase;
        transition: background 0.25s;
      }
      .bag:hover {
        background: var(--accent);
      }
      .bag .icon {
        width: 1rem;
        height: 1rem;
      }
      .wide {
        display: inline;
      }
      .count {
        position: static;
        display: inline;
        min-width: 0;
        padding: 0;
        background: none;
        color: #e8c5d0;
        font-size: inherit;
        font-weight: 500;
      }
      .count::before {
        content: '(';
      }
      .count::after {
        content: ')';
      }
    }
    /* From here all of the menu fits on one line with the name and the bag. */
    @media (min-width: 80rem) {
      header {
        grid-template-columns: auto 1fr auto;
      }
      .menu {
        display: none;
      }
      .brand {
        order: -2;
      }
      nav {
        display: block;
        order: -1;
      }
      nav ul {
        display: flex;
        justify-content: center;
        gap: 1rem;
      }
      nav a {
        display: inline-flex;
        align-items: center;
        min-height: 2.75rem;
        background: linear-gradient(var(--accent), var(--accent)) left 0 bottom 0.5rem / 0 1px
          no-repeat;
        color: var(--ink-soft);
        font-size: 0.9375rem;
        font-weight: 500;
        letter-spacing: 0.04em;
        text-decoration: none;
        white-space: nowrap;
      }
      nav a:hover,
      nav a.here {
        background-size: 100% 1px;
        color: var(--accent);
      }
    }
    /* Narrower, the shopper's name needs the room. */
    @media (min-width: 90rem) {
      .word {
        display: inline;
      }
      .bag {
        padding-inline: 1.25rem;
      }
      nav ul {
        gap: 1.9vw;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      nav a {
        transition: background-size 0.35s var(--ease);
      }
    }
  `,
})
export class SiteHeader {
  private router = inject(Router);
  protected store = inject(CONTENT);
  protected shop = inject(Shop);
  protected bag = inject(Bag);
  private account = inject(Account);
  /** Empty until it is known whether somebody is signed in. */
  protected who = computed(() =>
    !this.account.isReady() || this.account.failed()
      ? ''
      : this.account.firstName() || (this.account.me() ? '' : 'Sign in?'),
  );
  protected accountLabel = computed(() => {
    const name = this.account.firstName();
    return name ? `${name}, your account` : this.who() || 'Your account';
  });
  protected isHidden = signal(false);
  protected isFinding = signal(false);
  protected typed = signal('');
  private typing?: ReturnType<typeof setTimeout>;

  constructor() {
    // So that links to a part of a page do not put it under the header.
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(ViewportScroller).setOffset(() => [0, element.querySelector('header')!.offsetHeight]);
  }

  protected isHere = (path: string) =>
    this.router.lastSuccessfulNavigation()?.finalUrl?.toString().split(/[?#]/)[0] === path;

  protected find(finder: HTMLDialogElement): void {
    this.typed.set('');
    this.isFinding.set(true);
    finder.showModal();
  }

  /** Waits for a pause, so that not every letter is looked up. */
  protected type(value: string): void {
    clearTimeout(this.typing);
    this.typing = setTimeout(() => this.typed.set(value.trim()), 250);
  }

  protected search(event: Event, finder: HTMLDialogElement): void {
    event.preventDefault();
    const box = new FormData(event.target as HTMLFormElement).get('q');
    const q = String(box ?? '').trim();
    if (!q) return;
    finder.close();
    this.router.navigate(['/shop'], { queryParams: { q } });
  }

  /** Closes on a link, or outside the panel. */
  protected leave({ target }: Event, panel: HTMLDialogElement): void {
    if (target === panel || (target as Element).closest('a')) panel.close();
  }
}
