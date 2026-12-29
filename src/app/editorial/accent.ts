import { Component, computed, input } from '@angular/core';

/** The words of a heading, with those between *stars* in italics. */
@Component({
  selector: 'app-accent',
  // On one line, as a space in here would be a space in the heading.
  // prettier-ignore
  template: `@for (part of parts(); track $index) {@if ($odd) {<em>{{ part }}</em>} @else {<span>{{ part }}</span>}}`,
})
export class Accent {
  readonly text = input.required<string>();
  protected parts = computed(() => this.text().split('*'));
}
