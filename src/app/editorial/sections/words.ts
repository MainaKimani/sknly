import { Component, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { shillings } from '../../shared/catalogue';
import { SectionOf, WordsPart } from '../../shared/content';
import { Shop } from '../../shared/shop';
import { SmartLink } from '../smart-link';

/** Something to read, such as a policy, or questions whose answers open when pressed. */
@Component({
  selector: 'app-words',
  imports: [NgTemplateOutlet, SmartLink],
  template: `
    <article class="section wrap">
      <header>
        @if (first()) {
          <h1>{{ section().heading }}</h1>
        } @else {
          <h2>{{ section().heading }}</h2>
        }
        @if (section().text; as text) {
          <p class="lead">{{ text }}</p>
        }
      </header>
      <div>
        @for (part of section().parts; track part.heading) {
          @if (section().folded) {
            <details>
              <summary>{{ part.heading }}</summary>
              <ng-container [ngTemplateOutlet]="said" [ngTemplateOutletContext]="{ part }" />
            </details>
          } @else {
            <section>
              <h2>{{ part.heading }}</h2>
              <ng-container [ngTemplateOutlet]="said" [ngTemplateOutletContext]="{ part }" />
            </section>
          }
        }
      </div>
      <ng-template #said let-part="part">
        @for (text of asPart(part).text; track $index) {
          <p>{{ text }}</p>
        }
        @if (asPart(part).list; as list) {
          <ul class="list">
            @for (each of list; track $index) {
              <li>{{ each }}</li>
            }
          </ul>
        }
        @if (asPart(part).areas && shop.details(); as details) {
          <dl>
            @for (zone of details.delivery_zones; track zone.id) {
              <div>
                <dt>
                  {{ zone.name }}
                  @if (zone.note) {
                    <span class="soft">{{ zone.note }}</span>
                  }
                </dt>
                <dd>{{ fee(zone.fee) }}</dd>
              </div>
            } @empty {
              <div>
                <dt>Delivery</dt>
                <dd>{{ fee(details.delivery_fee) }}</dd>
              </div>
            }
            <div>
              <dt>
                Collect it yourself
                <span class="soft">{{ details.address }}</span>
              </dt>
              <dd>Free</dd>
            </div>
          </dl>
        }
        @if (asPart(part).undecided; as undecided) {
          <p class="undecided"><b>Not decided yet:</b> {{ undecided }}</p>
        }
        @if (asPart(part).link; as link) {
          <app-smart-link [link]="link" />
        }
      </ng-template>
    </article>
  `,
  styles: `
    article,
    article > div {
      display: grid;
      gap: 2.5rem;
      align-content: start;
      min-width: 0;
    }
    .lead {
      max-width: 30rem;
      margin-top: 1rem;
    }
    section,
    details {
      max-width: 42rem;
    }
    section h2 {
      margin-bottom: 0.75rem;
      font-size: 1.625rem;
    }
    p + p,
    p + .list {
      margin-top: 0.75rem;
    }
    .list {
      display: grid;
      gap: 0.375rem;
      padding-left: 1.125rem;
      list-style: disc;
    }
    .list::marker {
      color: var(--accent);
    }
    article > div:has(details) {
      gap: 0;
    }
    details {
      padding-block: 0.5rem;
      border-top: 1px solid var(--line);
    }
    details:last-child {
      border-bottom: 1px solid var(--line);
    }
    details[open] {
      padding-bottom: 1.5rem;
    }
    summary {
      padding-block: 0.875rem;
      font-size: 1.0625rem;
      font-weight: 500;
      cursor: pointer;
    }
    dl {
      margin-top: 1rem;
      font-variant-numeric: tabular-nums;
    }
    dl div {
      display: flex;
      justify-content: space-between;
      gap: 1.5rem;
      padding-block: 0.75rem;
      border-top: 1px solid var(--line);
    }
    dt span {
      display: block;
      font-size: 0.875rem;
    }
    dd {
      white-space: nowrap;
    }
    .undecided {
      margin-top: 0.75rem;
      padding: 0.75rem 1rem;
      border-left: 2px solid var(--accent);
      background: var(--tint);
    }
    @media (min-width: 60rem) {
      article {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr);
        gap: 5rem;
      }
    }
  `,
})
export class Words {
  protected shop = inject(Shop);
  readonly section = input.required<SectionOf<'words'>>();
  /** The first of a page holds its main heading. */
  readonly first = input(false);

  protected fee = (amount: string) => (+amount ? shillings(amount) : 'Free');
  /** What the template hands on has no type of its own. */
  protected asPart = (part: unknown) => part as WordsPart;
}
