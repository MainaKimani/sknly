import { afterNextRender, computed, Injectable, signal } from '@angular/core';
import { Product, Variation } from './catalogue';

/** What was seen when it was put in. The price is only for show: Blendy sets it at checkout. */
export interface Line {
  variation: string;
  product: string;
  name: string;
  sku: string;
  options: string;
  price: number;
  photo: string | null;
  quantity: number;
}

const KEY = 'bag';
export const MOST = 20;

const isLine = (line: Line) =>
  !!line &&
  [line.variation, line.product, line.name].every((each) => typeof each === 'string') &&
  Number.isFinite(line.price) &&
  Number.isInteger(line.quantity) &&
  line.quantity > 0;

/** The shopper's bag, kept in their own browser. */
@Injectable({ providedIn: 'root' })
export class Bag {
  private kept = signal<Line[]>([]);
  readonly lines = this.kept.asReadonly();
  readonly count = computed(() => this.lines().reduce((sum, { quantity }) => sum + quantity, 0));
  readonly total = computed(() =>
    this.lines().reduce((sum, { price, quantity }) => sum + price * quantity, 0),
  );
  /** False until this browser's own bag was read. The server never knows it. */
  readonly isReady = signal(false);

  /** Whether the panel with the bag is open. */
  readonly isOpen = signal(false);
  /** What was put in last, for as long as that is said. */
  readonly justAdded = signal<Line | null>(null);

  constructor() {
    afterNextRender(() => {
      this.read();
      this.isReady.set(true);
      // Changed in another tab.
      window.addEventListener('storage', ({ key }) => key === KEY && this.read());
    });
  }

  add(product: Product, variation: Variation, photo: string | null): void {
    const has = this.lines().find((line) => line.variation === variation.id);
    if (has) this.setQuantity(variation.id, has.quantity + 1);
    else {
      this.write([
        ...this.lines(),
        {
          variation: variation.id,
          product: product.id,
          name: product.name,
          sku: variation.sku,
          options: variation.options.map(({ value }) => value).join(', '),
          price: variation.price ?? 0,
          photo,
          quantity: 1,
        },
      ]);
    }
    this.justAdded.set(this.lines().find((line) => line.variation === variation.id)!);
  }

  seen(): void {
    this.justAdded.set(null);
  }

  setQuantity(variation: string, quantity: number): void {
    this.change(variation, { quantity: Math.min(Math.max(quantity, 1), MOST) });
  }

  setPrice(variation: string, price: number): void {
    this.change(variation, { price });
  }

  remove(variation: string): void {
    this.write(this.lines().filter((line) => line.variation !== variation));
  }

  clear(): void {
    this.write([]);
  }

  private change(variation: string, more: Partial<Line>): void {
    this.write(
      this.lines().map((line) => (line.variation === variation ? { ...line, ...more } : line)),
    );
  }

  private read(): void {
    let lines: unknown = null;
    try {
      lines = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    } catch {
      // Unreadable, or storage is blocked: begin with an empty one.
    }
    this.kept.set(Array.isArray(lines) ? lines.filter(isLine) : []);
  }

  private write(lines: Line[]): void {
    this.kept.set(lines);
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {
      // Storage is blocked or full. The bag lasts as long as the page.
    }
  }
}
