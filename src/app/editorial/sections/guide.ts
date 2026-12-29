import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, map, of } from 'rxjs';
import { Bag } from '../../shared/bag';
import {
  canBuy,
  isSoldOut,
  Page,
  photosFor,
  pictureUrl,
  Product,
  shillings,
} from '../../shared/catalogue';
import { collectionRequest } from '../../shared/collections';
import { CONTENT, SectionOf } from '../../shared/content';
import { ProductCard } from '../product-card';
import { SmartLink } from '../smart-link';

const MOST = 4;

/**
 * A few questions, and then products for the answers. Each answer names a collection, and
 * the last ones count first. Nothing is sent or kept.
 */
@Component({
  selector: 'app-guide',
  imports: [ProductCard, SmartLink],
  template: `
    <section class="section wrap" aria-labelledby="guide">
      <div class="top">
        <h1 class="brow">{{ section().heading }}</h1>
        <p class="soft" aria-live="polite">
          {{ question() ? 'Question ' + (step() + 1) + ' of ' + section().questions.length : '' }}
        </p>
      </div>
      <div class="line"><div [style.scale]="step() / section().questions.length + ' 1'"></div></div>

      @if (question(); as question) {
        <h2 id="guide">{{ question.question }}</h2>
        <ul class="answers">
          @for (answer of question.answers; track answer.label) {
            <li>
              <button type="button" (click)="choose(answer.collection)">
                <strong>{{ answer.label }}</strong>
                <span class="soft">{{ answer.note }}</span>
              </button>
            </li>
          }
        </ul>
        <p class="soft small">{{ section().note }}</p>
      } @else if (found.value(); as products) {
        <h2 id="guide">{{ products.length ? 'Where to start' : 'Nothing fits at the moment' }}</h2>
        <p class="soft">{{ section().result }}</p>
        <ul class="shelf">
          @for (product of products; track product.id) {
            <li><app-product-card [product]="product" /></li>
          }
        </ul>
        <div class="links">
          @if (products.length > 1) {
            <button type="button" class="button" (click)="addAll(products)">
              Add all to bag, {{ total(products) }}
            </button>
          }
          <app-smart-link look="link onward" [link]="section().link" />
        </div>
      } @else {
        <p class="soft">Loading…</p>
      }
      @if (step()) {
        <button type="button" class="link again" (click)="answers.set(answers().slice(0, -1))">
          Go back
        </button>
      }
    </section>
  `,
  styles: `
    section {
      max-width: 70rem;
      min-height: 40rem;
    }
    .top {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      font-size: 0.8125rem;
    }
    h1 {
      font-family: var(--font-text);
      line-height: 1.7;
    }
    .line {
      height: 2px;
      margin-block: 1rem 2.5rem;
      background: var(--line);
    }
    .line div {
      height: 100%;
      background: var(--rose);
      transform-origin: left;
      transition: scale 0.3s;
    }
    h2 {
      margin-bottom: 1rem;
    }
    .answers {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
      gap: 0.75rem;
      margin-block: 1.75rem;
    }
    .answers button {
      display: grid;
      gap: 0.25rem;
      width: 100%;
      height: 100%;
      padding: 1.25rem;
      border: 1px solid var(--line);
      background: none;
      text-align: left;
      transition:
        background 0.2s,
        border-color 0.2s;
    }
    .answers button:hover {
      border-color: var(--ink);
      background: var(--tint);
    }
    strong {
      font-weight: 600;
    }
    .answers span,
    .small {
      font-size: 0.8125rem;
    }
    .small {
      max-width: 40rem;
    }
    .shelf {
      margin-block: 2.5rem;
    }
    .links {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem 2rem;
    }
    .again {
      margin-top: 1.5rem;
      padding: 0;
      border: 0;
      background: none;
      text-decoration: underline;
    }
  `,
})
export class Guide {
  private http = inject(HttpClient);
  private store = inject(CONTENT);
  private bag = inject(Bag);
  readonly section = input.required<SectionOf<'guide'>>();

  /** The collection of each answer so far. */
  protected answers = signal<string[]>([]);
  protected step = computed(() => this.answers().length);
  protected question = computed(() => this.section().questions[this.step()]);

  protected found = rxResource({
    params: () => (this.question() ? undefined : [...new Set([...this.answers()].reverse())]),
    stream: ({ params }) =>
      forkJoin(
        params
          .flatMap((slug) => this.store.collections.filter((each) => each.slug === slug))
          .map((each) => {
            const { url, params } = collectionRequest(each, { page_size: 6 });
            return this.http.get<Page<Product>>(url, { params }).pipe(
              map(({ results }) => results.filter((product) => !isSoldOut(product))),
              catchError(() => of<Product[]>([])),
            );
          }),
      ).pipe(
        map((lists) => {
          // One of each in turn, so that every answer has a say.
          const picked = new Map<string, Product>();
          for (let place = 0; place < 6; place++) {
            for (const list of lists) {
              const product = list.find(({ id }) => !picked.has(id));
              if (product && picked.size < MOST) picked.set(product.id, product);
            }
          }
          return [...picked.values()];
        }),
      ),
  });

  protected choose(collection: string): void {
    this.answers.update((answers) => [...answers, collection]);
  }

  private first = (product: Product) => product.variations.find(canBuy)!;
  protected total = (products: Product[]) =>
    shillings(products.reduce((sum, product) => sum + this.first(product).price!, 0));

  protected addAll(products: Product[]): void {
    for (const product of products) {
      const variation = this.first(product);
      const [photo] = photosFor(product, variation);
      this.bag.add(product, variation, photo ? pictureUrl(photo.thumbnail ?? photo.image) : null);
    }
    this.bag.isOpen.set(true);
  }
}
