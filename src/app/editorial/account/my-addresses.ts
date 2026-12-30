import { Component, inject, input, signal } from '@angular/core';
import { Account, Address, Me } from '../../shared/account';
import { Sending, typedIn } from '../../shared/sending';
import { Shop } from '../../shared/shop';
import { AddressFields } from '../address-fields';
import { FormField } from '../form-field';

@Component({
  selector: 'app-my-addresses',
  imports: [AddressFields, FormField],
  template: `
    <section aria-labelledby="addresses">
      <h2 id="addresses">Delivery addresses</h2>
      <ul>
        @for (each of me().addresses; track each.id) {
          <li>
            @if (each.label || each.is_preferred) {
              <h3>
                {{ each.label }}
                @if (each.is_preferred) {
                  <span class="brow">Preferred</span>
                }
              </h3>
            }
            <p class="address">{{ each.address }}</p>
            @if (areaOf(each); as area) {
              <p class="soft">{{ area }}</p>
            }
            @if (editing() !== each.id) {
              <p class="acts">
                <button type="button" class="link" (click)="edit(each)">
                  Change<span class="hidden"> {{ each.label || each.address }}</span>
                </button>
                @if (!each.is_preferred) {
                  <button
                    type="button"
                    class="link"
                    [disabled]="sending.now()"
                    (click)="prefer(each)"
                  >
                    Prefer<span class="hidden"> {{ each.label || each.address }}</span>
                  </button>
                }
                <button
                  type="button"
                  class="link"
                  [disabled]="sending.now()"
                  (click)="remove(each)"
                >
                  Remove<span class="hidden"> {{ each.label || each.address }}</span>
                </button>
              </p>
            }
          </li>
        } @empty {
          <li class="soft">None yet. Save one, and checkout fills it in.</li>
        }
      </ul>
      @if (editing() !== null) {
        <form (submit)="save($event)">
          <h3>{{ editing() ? 'Change this address' : 'Another address' }}</h3>
          <app-form-field
            name="label"
            label="What you call it (optional)"
            help="Such as Home or Office."
            [optional]="true"
            [value]="was()?.label ?? ''"
            [problem]="sending.problems()['label']"
          />
          <app-address-fields
            [value]="was()?.address ?? ''"
            [(zone)]="zone"
            [problems]="sending.problems()"
          />
          @if (sending.problems()['detail']; as problem) {
            <p class="problem" role="alert">{{ problem }}</p>
          }
          <p class="acts">
            <button type="submit" class="button" [disabled]="sending.now()">Save address</button>
            <button type="button" class="link" (click)="editing.set(null)">Never mind</button>
          </p>
        </form>
      } @else {
        @if (sending.problems()['detail']; as problem) {
          <p class="problem" role="alert">{{ problem }}</p>
        }
        <button type="button" class="link" (click)="edit()">Add an address</button>
      }
    </section>
  `,
  styleUrl: './account.css',
  styles: `
    li {
      padding-block: 1rem;
      border-top: 1px solid var(--line);
    }
    ul {
      margin-bottom: 0.75rem;
      border-bottom: 1px solid var(--line);
    }
    h3 {
      display: flex;
      gap: 0.75rem;
      align-items: baseline;
      font-weight: 600;
    }
    .address {
      white-space: pre-line;
    }
    form {
      padding: 1.5rem;
      background: var(--well);
    }
  `,
})
export class MyAddresses {
  private account = inject(Account);
  private shop = inject(Shop);
  readonly me = input.required<Me>();
  protected sending = new Sending();
  /** The id of the one being changed, or empty for a new one. */
  protected editing = signal<string | null>(null);
  protected was = signal<Address | undefined>(undefined);
  protected zone = signal('');

  private area = ({ delivery_zone }: Address) =>
    this.shop.details()?.delivery_zones.find(({ id }) => id === delivery_zone);
  protected areaOf = (address: Address) => this.area(address)?.name;

  protected edit(address?: Address): void {
    this.sending.problems.set({});
    this.was.set(address);
    this.zone.set((address && this.area(address)?.id) ?? '');
    this.editing.set(address?.id ?? '');
  }

  protected async save(event: Event): Promise<void> {
    const { label, address } = typedIn(event);
    const body = { label, address, delivery_zone: this.zone() || null };
    const fields = ['label', 'address', 'delivery_zone'];
    const id = this.editing() || undefined;
    if (await this.sending.run(() => this.account.saveAddress(body, id), fields)) {
      this.editing.set(null);
    }
  }

  protected prefer = ({ id }: Address) =>
    this.sending.run(() => this.account.saveAddress({ is_preferred: true }, id));

  protected remove = ({ id }: Address) => this.sending.run(() => this.account.removeAddress(id));
}
