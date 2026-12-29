import { Component, inject } from '@angular/core';
import { PageInfo } from '../shared/page-info';
import { BagContents } from './bag-contents';

@Component({
  selector: 'app-bag-page',
  imports: [BagContents],
  template: `
    <div class="wrap page">
      <h1>Your bag</h1>
      <app-bag-contents />
    </div>
  `,
  styles: `
    .page {
      max-width: 52rem;
      min-height: 60vh;
      padding-block: 2rem 5rem;
    }
  `,
})
export class BagPage {
  constructor() {
    inject(PageInfo).set('Your bag');
  }
}
