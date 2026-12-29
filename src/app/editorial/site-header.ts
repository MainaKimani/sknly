import { ViewportScroller } from '@angular/common';
import { Component, ElementRef, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Bag } from '../shared/bag';
import { CONTENT } from '../shared/content';
import { Shop } from '../shared/shop';

@Component({
  selector: 'app-site-header',
  imports: [RouterLink],
  template: `
    @if (shop.details()?.notice; as notice) {
      <p class="strip">{{ notice }}</p>
    } @else if (shop.delivery(); as delivery) {
      <p class="strip">{{ delivery }}, free to collect</p>
    }
    <header>
      <button type="button" class="tool menu" aria-label="Menu" (click)="menu.showModal()">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h18M3 16h18" /></svg>
      </button>
      <a class="brand" routerLink="/">{{ store.name }}</a>
      <div class="tools">
        <button type="button" class="tool" aria-label="Search" (click)="finder.showModal()">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="M15.5 15.5L21 21" />
          </svg>
        </button>
        <a
          class="tool"
          routerLink="/bag"
          [attr.aria-label]="'Bag, ' + bag.count() + (bag.count() === 1 ? ' item' : ' items')"
        >
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4.5 8h15l1 13h-17zM8.5 8a3.5 3.5 0 017 0" />
          </svg>
          @if (bag.count()) {
            <span class="count">{{ bag.count() }}</span>
          }
        </a>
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
      </ul>
    </dialog>

    <dialog #finder class="panel top" aria-label="Search" (click)="leave($event, finder)">
      <button type="button" class="close" aria-label="Close" (click)="finder.close()">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
      <form role="search" (submit)="search($event, finder)">
        <label for="search">What are you looking for?</label>
        <div>
          <input id="search" name="q" type="search" autocomplete="off" autofocus />
          <button type="submit" class="link">Search</button>
        </div>
      </form>
      <ul>
        @for (each of store.collections; track each.slug) {
          <li>
            <a class="link unlined" [routerLink]="['/collections', each.slug]">{{ each.name }}</a>
          </li>
        }
      </ul>
    </dialog>
  `,
  styles: `
    :host {
      display: contents;
    }
    .strip {
      padding: 0.4375rem var(--edge);
      background: var(--primary);
      color: var(--on-primary);
      font-size: 0.8125rem;
      text-align: center;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 10;
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      height: var(--header);
      padding-inline: var(--edge);
      background: var(--paper);
      box-shadow: 0 2px 14px rgb(from var(--ink) r g b / 0.09);
    }
    nav {
      display: none;
    }
    .brand {
      font: 400 1.75rem/1 var(--font-display);
      letter-spacing: 0.09em;
      margin-right: -0.09em;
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
      background: var(--primary);
      color: #fff;
      font-size: 0.6875rem;
      font-weight: 600;
      line-height: 1.125rem;
      text-align: center;
    }
    .side {
      --from: translateX(-100%);
      width: min(24rem, 100vw);
      height: 100dvh;
    }
    .side li a {
      display: block;
      padding-block: 0.625rem;
      font: 400 2rem/1.2 var(--font-display);
      text-decoration: none;
    }
    .top {
      --from: translateY(-100%);
      width: 100%;
      padding-bottom: 3rem;
    }
    .top form,
    .top ul {
      max-width: 48rem;
      margin-inline: auto;
    }
    .top label {
      color: var(--ink-soft);
    }
    .top form div {
      display: flex;
      align-items: end;
      gap: 1.5rem;
      border-bottom: 1px solid var(--ink);
    }
    .top input {
      flex: 1;
      min-width: 0;
      height: 4rem;
      padding: 0;
      border: 0;
      border-radius: 0;
      outline: none;
      background: none;
      font: 400 2rem/1 var(--font-display);
    }
    .top form div:focus-within {
      box-shadow: 0 1px 0 var(--ink);
    }
    .top form button {
      border: 0;
      background: none;
      padding: 0;
    }
    .top ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0 1.75rem;
      margin-top: 1.25rem;
    }
    @media (min-width: 60rem) {
      header {
        align-content: center;
        row-gap: 0.375rem;
      }
      .menu {
        display: none;
      }
      .brand {
        grid-column: 2;
        font-size: 2.5rem;
      }
      nav {
        display: block;
        grid-column: 1 / -1;
      }
      nav ul {
        display: flex;
        justify-content: center;
        gap: 2rem;
      }
      nav a {
        display: inline-flex;
        align-items: center;
        min-height: 2.75rem;
        background: linear-gradient(var(--ink), var(--ink)) left 0 bottom 0.5rem / 0 1px no-repeat;
        font-size: 0.9375rem;
        text-decoration: none;
        white-space: nowrap;
      }
      nav a:hover,
      nav a.here {
        background-size: 100% 1px;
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

  constructor() {
    // So that links to a part of a page do not put it under the header.
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(ViewportScroller).setOffset(() => [0, element.querySelector('header')!.offsetHeight]);
  }

  /** The home page is under every address, so it is never marked. */
  protected isHere = (path: string) =>
    path !== '/' &&
    this.router.lastSuccessfulNavigation()?.finalUrl?.toString().split(/[?#]/)[0] === path;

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
