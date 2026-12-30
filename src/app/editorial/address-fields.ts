import { Component, computed, inject, input, model } from '@angular/core';
import { shillings } from '../shared/catalogue';
import { Problems } from '../shared/sending';
import { Shop } from '../shared/shop';

/** Where to deliver: the area, if the business has any, and the address in words. */
@Component({
  selector: 'app-address-fields',
  template: `
    @if (zones().length) {
      <div class="field">
        <label for="zone">Area</label>
        <select
          id="zone"
          [required]="!optional()"
          [attr.aria-invalid]="!!problems()['delivery_zone'] || null"
          aria-describedby="zone-help"
          (change)="zone.set($any($event.target).value)"
        >
          <option value="" [hidden]="!optional()" [selected]="!zone()">Choose your area</option>
          @for (each of zones(); track each.id) {
            <option [value]="each.id" [selected]="each.id === zone()">
              {{ each.name }}, {{ +each.fee ? shillings(each.fee) : 'Free' }}
            </option>
          }
        </select>
        <p id="zone-help" [class.problem]="problems()['delivery_zone']">
          {{ problems()['delivery_zone'] || note() }}
        </p>
      </div>
    }
    @if (!onlyArea()) {
      <div class="field">
        <label [for]="name()">Address</label>
        <textarea
          [id]="name()"
          [name]="name()"
          rows="3"
          [required]="!optional()"
          maxlength="255"
          autocomplete="street-address"
          [value]="value()"
          [attr.aria-invalid]="!!problems()[name()] || null"
          [attr.aria-describedby]="name() + '-help'"
        ></textarea>
        <p [id]="name() + '-help'" [class.problem]="problems()[name()]">
          {{
            problems()[name()] ||
              'The town, road, building and house number, and anything that helps the rider.'
          }}
        </p>
      </div>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 1.25rem;
    }
  `,
})
export class AddressFields {
  private shop = inject(Shop);
  /** What the address is called when it is sent. */
  readonly name = input('address');
  readonly value = input('');
  readonly optional = input(false);
  /** For a saved address whose area is not known. */
  readonly onlyArea = input(false);
  readonly problems = input<Problems>({});
  /** The id of the area, or empty. */
  readonly zone = model('');

  protected shillings = shillings;
  protected zones = computed(() => this.shop.details()?.delivery_zones ?? []);
  protected note = computed(() => this.zones().find(({ id }) => id === this.zone())?.note);
}
