import { afterRenderEffect, Directive, ElementRef, inject, input } from '@angular/core';

/**
 * A row that scrolls sideways, and brings its current item to the middle when that changes.
 * Only the row moves. `scrollIntoView` could move the page too, under someone who is reading.
 */
@Directive({
  selector: '[appFollowsCurrent]',
  host: { class: 'follows' },
})
export class FollowsCurrent {
  /** What is current. The item itself is the one with `aria-current`. */
  readonly appFollowsCurrent = input.required<unknown>();

  constructor() {
    const row = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      this.appFollowsCurrent();
      const item = row.querySelector('[aria-current]')?.getBoundingClientRect();
      if (!item) return;
      const { left, width } = row.getBoundingClientRect();
      row.scrollLeft += item.left + item.width / 2 - (left + width / 2);
    });
  }
}
