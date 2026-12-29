import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Bag } from '../shared/bag';
import { CONTENT } from '../shared/content';
import { Shop } from '../shared/shop';

@Component({
  selector: 'app-site-header',
  imports: [RouterLink],
  template: `
    @if (shop.delivery(); as delivery) {
      <p class="strip">{{ delivery }}, free to collect</p>
    }
    <header>
      <div class="wrap bar">
        <button type="button" class="tool menu" (click)="menu.showModal()">Menu</button>
        <a class="brand" routerLink="/">{{ store.name }}</a>
        <nav aria-label="Shop">
          <ul>
            @for (item of store.menu; track item.label) {
              <li>
                <a class="unlined" [routerLink]="item.path" [fragment]="item.fragment">{{
                  item.label
                }}</a>
              </li>
            }
          </ul>
        </nav>
        <form class="search" role="search" (submit)="search($event)">
          <label class="hidden" for="search">Search the shop</label>
          <input id="search" name="q" type="search" placeholder="Search" autocomplete="off" />
        </form>
        <a
          class="tool unlined"
          routerLink="/bag"
          [attr.aria-label]="'Bag, ' + bag.count() + (bag.count() === 1 ? ' item' : ' items')"
        >
          Bag
          @if (bag.count()) {
            <span class="count">{{ bag.count() }}</span>
          }
        </a>
      </div>
    </header>

    <dialog #menu aria-label="Menu" (click)="leave($event)">
      <button type="button" class="tool" (click)="menu.close()">Close</button>
      <form role="search" (submit)="search($event)">
        <label class="hidden" for="menu-search">Search the shop</label>
        <input id="menu-search" name="q" type="search" placeholder="Search" autocomplete="off" />
      </form>
      <ul>
        @for (item of store.menu; track item.label) {
          <li>
            <a [routerLink]="item.path" [fragment]="item.fragment">{{ item.label }}</a>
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
      padding: 0.5rem 1.25rem;
      background: var(--ink);
      color: var(--paper);
      font-size: 0.875rem;
      text-align: center;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 10;
      background: var(--paper);
      border-bottom: 1px solid var(--line);
    }
    .bar {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      min-height: 4rem;
    }
    .brand {
      font: 400 1.875rem/1 var(--font-display);
      letter-spacing: 0.04em;
      text-decoration: none;
    }
    nav,
    .search {
      display: none;
    }
    .tool {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      min-height: 2.75rem;
      padding: 0;
      border: 0;
      background: none;
      font-weight: 600;
    }
    .menu {
      justify-self: start;
    }
    a.tool {
      justify-self: end;
    }
    .count {
      min-width: 1.5rem;
      padding: 0 0.4rem;
      border-radius: 1rem;
      background: var(--action);
      color: var(--on-action);
      font-size: 0.8125rem;
      line-height: 1.5rem;
      text-align: center;
    }
    input {
      width: 100%;
      min-height: 2.75rem;
      padding: 0 0.875rem;
      border: 1px solid var(--ink-soft);
      border-radius: 0;
      background: var(--paper);
    }
    input::placeholder {
      color: var(--ink-soft);
      opacity: 1;
    }
    dialog {
      width: min(22rem, 100vw);
      height: 100dvh;
      max-height: none;
      margin: 0;
      padding: 0.625rem 1.25rem 2rem;
      border: 0;
      background: var(--tint);
      color: var(--ink);
    }
    dialog::backdrop {
      background: rgb(59 11 34 / 0.5);
    }
    dialog form {
      margin: 0.75rem 0 1.5rem;
    }
    dialog li a {
      display: block;
      padding: 0.625rem 0;
      font: 400 1.75rem/1.2 var(--font-display);
      text-decoration: none;
    }
    @media (min-width: 72rem) {
      .bar {
        grid-template-columns: auto 1fr 12rem auto;
        gap: 2.25rem;
        min-height: 5rem;
      }
      .menu {
        display: none;
      }
      nav,
      .search {
        display: block;
      }
      nav ul {
        display: flex;
        flex-wrap: wrap;
        gap: 0 1.75rem;
      }
      nav a {
        display: inline-flex;
        align-items: center;
        min-height: 2.75rem;
        font-weight: 500;
      }
      .brand {
        font-size: 2.25rem;
      }
    }
  `,
})
export class SiteHeader {
  private router = inject(Router);
  protected store = inject(CONTENT);
  protected shop = inject(Shop);
  protected bag = inject(Bag);
  protected menu = viewChild.required<ElementRef<HTMLDialogElement>>('menu');

  protected search(event: Event): void {
    event.preventDefault();
    const box = new FormData(event.target as HTMLFormElement).get('q');
    const q = String(box ?? '').trim();
    this.menu().nativeElement.close();
    if (q) this.router.navigate(['/shop'], { queryParams: { q } });
  }

  /** Closes on a link, or outside the menu. */
  protected leave({ target }: Event): void {
    const menu = this.menu().nativeElement;
    if (target === menu || (target as Element).closest('a')) menu.close();
  }
}
