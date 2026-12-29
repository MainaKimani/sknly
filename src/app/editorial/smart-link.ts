import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Link } from '../shared/content';
import { Shop } from '../shared/shop';

/** A button from the content file. Hidden if it leads nowhere, as without a WhatsApp number. */
@Component({
  selector: 'app-smart-link',
  imports: [RouterLink],
  template: `
    @if (path(); as path) {
      <a class="button" [routerLink]="path">{{ link().label }}</a>
    } @else if (url(); as url) {
      <a class="button" [href]="url" target="_blank" rel="noopener">{{ link().label }}</a>
    }
  `,
})
export class SmartLink {
  private shop = inject(Shop);
  readonly link = input.required<Link>();
  private to = computed(() => this.shop.resolve(this.link()));
  protected path = computed(() => {
    const to = this.to();
    return to && 'path' in to ? to.path : null;
  });
  protected url = computed(() => {
    const to = this.to();
    return to && 'url' in to ? to.url : null;
  });
}
