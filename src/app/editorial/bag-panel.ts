import {
  afterRenderEffect,
  Component,
  effect,
  ElementRef,
  inject,
  untracked,
  viewChild,
} from '@angular/core';
import { Bag } from '../shared/bag';
import { BagContents } from './bag-contents';

const SECONDS = 4;

/** The bag, coming in from the side, and a line that says what was just put in it. */
@Component({
  selector: 'app-bag-panel',
  imports: [BagContents],
  template: `
    <dialog
      #panel
      class="panel"
      aria-labelledby="bag"
      (click)="leave($event)"
      (close)="bag.isOpen.set(false)"
    >
      @if (bag.isOpen()) {
        <div class="top">
          <h2 id="bag">Your bag ({{ bag.count() }})</h2>
          <button type="button" class="close" aria-label="Close" (click)="panel.close()">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>
        <app-bag-contents />
      }
    </dialog>

    <div class="said" role="status">
      @if (bag.justAdded(); as line) {
        <p class="dark">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12.5l5 5 9-11" />
          </svg>
          <span>{{ line.name }} is in your bag</span>
          <button type="button" (click)="open()">See bag</button>
        </p>
      }
    </div>
  `,
  styles: `
    dialog {
      --from: translateX(100%);
      width: min(28rem, 100vw);
      height: 100dvh;
      margin-left: auto;
    }
    .top {
      position: sticky;
      top: 0;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-inline: calc(-1 * var(--edge));
      padding-inline: var(--edge);
      border-bottom: 1px solid var(--line);
      background: var(--paper);
    }
    h2 {
      font-size: 1.625rem;
      font-weight: 500;
    }
    .top .close {
      margin: 0 -0.6875rem 0 0;
    }
    .said {
      position: fixed;
      bottom: 5.75rem;
      left: 50%;
      z-index: 12;
      width: max-content;
      max-width: calc(100vw - 2rem);
      translate: -50%;
    }
    .said p {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.625rem 1.25rem;
      font-size: 0.8125rem;
      box-shadow: 0 8px 30px rgb(29 14 20 / 0.35);
    }
    .said .icon {
      flex: none;
      width: 1rem;
      height: 1rem;
      color: var(--accent);
    }
    .said button {
      flex: none;
      min-height: 2rem;
      padding: 0;
      border: 0;
      background: none;
      color: var(--accent);
      text-decoration: underline;
      text-underline-offset: 0.3em;
    }
    @media (prefers-reduced-motion: no-preference) {
      .said p {
        animation: rise 0.42s cubic-bezier(0.16, 1, 0.3, 1);
      }
    }
  `,
})
export class BagPanel {
  protected bag = inject(Bag);
  private panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');

  constructor() {
    afterRenderEffect(() => {
      const panel = this.panel().nativeElement;
      if (!this.bag.isOpen()) return;
      untracked(() => this.bag.seen());
      if (!panel.open) panel.showModal();
    });
    effect((onCleanup) => {
      if (!this.bag.justAdded()) return;
      const timer = setTimeout(() => untracked(() => this.bag.seen()), SECONDS * 1000);
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected open(): void {
    this.bag.isOpen.set(true);
  }

  /** Closes on a link, or outside the panel. */
  protected leave({ target }: Event): void {
    const panel = this.panel().nativeElement;
    if (target === panel || (target as Element).closest('a')) panel.close();
  }
}
