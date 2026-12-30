import { Component, computed, inject, input } from '@angular/core';
import { CONTENT, SectionOf } from '../../shared/content';
import { Shop } from '../../shared/shop';

/** The ways to reach the business, from Blendy. Its address is in the visit section. */
@Component({
  selector: 'app-contact',
  template: `
    <section class="section wrap" aria-labelledby="contact">
      <h1 id="contact">{{ section().heading }}</h1>
      <p class="lead">{{ section().text }}</p>
      @if (shop.details(); as details) {
        <ul>
          @if (whatsApp(); as url) {
            <li>
              <h2>WhatsApp</h2>
              <a class="button" target="_blank" rel="noopener" [href]="url">Message us</a>
            </li>
          }
          @if (details.contact_phone; as phone) {
            <li>
              <h2>Phone</h2>
              <a class="link" [href]="'tel:' + phone">{{ phone }}</a>
            </li>
          }
          @if (details.contact_email; as email) {
            <li>
              <h2>Email</h2>
              <a class="link" [href]="'mailto:' + email">{{ email }}</a>
            </li>
          }
        </ul>
      }
      @if (section().undecided; as undecided) {
        <p class="undecided"><b>Not decided yet:</b> {{ undecided }}</p>
      }
    </section>
  `,
  styles: `
    .lead {
      max-width: 34rem;
      margin-top: 1rem;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
      gap: 2rem;
      margin-top: 2.5rem;
      padding-top: 2rem;
      border-top: 1px solid var(--line);
    }
    h2 {
      margin-bottom: 0.75rem;
      font-size: 1.625rem;
    }
    .link {
      overflow-wrap: anywhere;
    }
    .undecided {
      max-width: 42rem;
      margin-top: 2rem;
      padding: 0.75rem 1rem;
      border-left: 2px solid var(--accent);
      background: var(--tint);
    }
  `,
})
export class Contact {
  private store = inject(CONTENT);
  protected shop = inject(Shop);
  readonly section = input.required<SectionOf<'contact'>>();
  protected whatsApp = computed(() =>
    this.shop.whatsApp(`Hello ${this.store.name}, I have a question.`),
  );
}
