import { afterRenderEffect, Component, ElementRef, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Bag } from '../shared/bag';
import { shillings } from '../shared/catalogue';

/** Comes in from the side to show what was just put in the bag. */
@Component({
  selector: 'app-added-panel',
  imports: [RouterLink],
  template: `
    <dialog
      #panel
      class="panel"
      aria-labelledby="added"
      (click)="leave($event)"
      (close)="bag.seen()"
    >
      @if (bag.justAdded(); as line) {
        <button type="button" class="close" aria-label="Close" (click)="panel.close()">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
        <h2 id="added">Added to your bag</h2>
        <div class="line">
          <div class="photo">
            @if (line.photo) {
              <img [src]="line.photo" alt="" width="96" height="128" />
            }
          </div>
          <div>
            <p>{{ line.name }}</p>
            @if (line.options) {
              <p class="soft">{{ line.options }}</p>
            }
            <p>{{ shillings(line.price) }}</p>
          </div>
        </div>
        <a class="button" routerLink="/bag">See your bag ({{ bag.count() }})</a>
        <button type="button" class="button plain" (click)="panel.close()">Keep shopping</button>
      }
    </dialog>
  `,
  styles: `
    dialog {
      --from: translateX(100%);
      width: min(26rem, 100vw);
      height: 100dvh;
      margin-left: auto;
    }
    h2 {
      margin-top: 0.5rem;
      font-size: 1.875rem;
    }
    .line {
      display: grid;
      grid-template-columns: 6rem 1fr;
      gap: 1.25rem;
      margin-block: 1.75rem;
      font-variant-numeric: tabular-nums;
    }
    .photo {
      aspect-ratio: 3 / 4;
    }
    .button {
      width: 100%;
      margin-bottom: 0.75rem;
    }
  `,
})
export class AddedPanel {
  protected bag = inject(Bag);
  protected shillings = shillings;
  private panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');

  constructor() {
    afterRenderEffect(() => {
      const panel = this.panel().nativeElement;
      if (this.bag.justAdded() && !panel.open) panel.showModal();
    });
  }

  /** Closes on a link, or outside the panel. */
  protected leave({ target }: Event): void {
    const panel = this.panel().nativeElement;
    if (target === panel || (target as Element).closest('a')) panel.close();
  }
}
