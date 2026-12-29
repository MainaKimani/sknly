import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CONTENT } from '../shared/content';
import { Shop } from '../shared/shop';

/** Always at hand, except where it would cover the way to buy. Products have a link of their own. */
@Component({
  selector: 'app-whats-app',
  template: `
    @if (url(); as url) {
      <a [href]="url" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20l1.2-4A8 8 0 1 1 8 18.8z" />
        </svg>
        <span>Chat with us</span>
      </a>
    }
  `,
  styles: `
    a {
      position: fixed;
      right: 1rem;
      bottom: 1rem;
      z-index: 6;
      display: flex;
      align-items: center;
      gap: 0.625rem;
      min-height: 3rem;
      padding-inline: 0.8125rem;
      background: var(--primary);
      color: var(--on-primary);
      font-size: 0.8125rem;
      font-weight: 500;
      letter-spacing: 0.14em;
      text-decoration: none;
      text-transform: uppercase;
      box-shadow: 0 4px 18px rgb(from var(--ink) r g b / 0.25);
      transition: background 0.25s;
    }
    a:hover {
      background: var(--accent);
    }
    span {
      display: none;
    }
    @media (min-width: 56rem) {
      a {
        right: 1.5rem;
        bottom: 1.5rem;
        padding-inline: 1.125rem;
      }
      span {
        display: inline;
      }
    }
  `,
})
export class WhatsApp {
  private router = inject(Router);
  private shop = inject(Shop);
  private store = inject(CONTENT);

  protected url = computed(() => {
    const path = this.router.lastSuccessfulNavigation()?.finalUrl?.toString() ?? '';
    return /^\/(products|bag|checkout|orders)/.test(path)
      ? null
      : this.shop.whatsApp(`Hello ${this.store.name}, I have a question.`);
  });
}
