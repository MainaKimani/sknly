import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import { SectionOf } from '../../shared/content';
import { Pictures } from '../../shared/pictures';
import { SmartLink } from '../smart-link';

const SECONDS = 6;

/**
 * Slides with one message, one button and one photo each. The wall behind a photo
 * carries on across the page, so that a small one fills a wide screen without being
 * enlarged. They move on by themselves, and are swiped or scrolled sideways. The buttons
 * show only to those who use the keyboard, who can also pause it.
 */
@Component({
  selector: 'app-hero',
  imports: [SmartLink],
  template: `
    <section
      aria-roledescription="carousel"
      [attr.aria-label]="section().label"
      (focusin)="held = $any($event.target).matches(':focus-visible')"
      (focusout)="held = false"
    >
      <div class="track" #track (scroll)="follow()">
        @for (slide of section().slides; track $index; let place = $index) {
          <div
            class="slide"
            role="group"
            aria-roledescription="slide"
            [attr.aria-label]="place + 1 + ' of ' + section().slides.length"
            [style.background]="slide.wall"
          >
            <div class="words">
              @if (place) {
                <h2>{{ slide.heading }}</h2>
              } @else {
                <h1>{{ slide.heading }}</h1>
              }
              <p>{{ slide.text }}</p>
              <app-smart-link look="button" [link]="slide.button" />
            </div>
            <div class="figure" [class]="slide.fit">
              @if (photos.value()?.[place]; as photo) {
                <img
                  [src]="photo"
                  alt=""
                  width="600"
                  height="800"
                  [attr.fetchpriority]="place ? 'low' : 'high'"
                />
              }
            </div>
          </div>
        }
      </div>
      @if (section().slides.length > 1) {
        <div class="controls">
          <button type="button" aria-label="Previous slide" (click)="show(shown() - 1)">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          @for (slide of section().slides; track $index; let place = $index) {
            <button
              type="button"
              class="dot"
              [attr.aria-label]="'Slide ' + (place + 1) + ': ' + slide.heading"
              [attr.aria-current]="place === shown() || null"
              (click)="show(place)"
            ></button>
          }
          <button type="button" aria-label="Next slide" (click)="show(shown() + 1)">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
          <button
            type="button"
            [attr.aria-label]="playing() ? 'Pause the slides' : 'Play the slides'"
            (click)="playing.set(!playing())"
          >
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path [attr.d]="playing() ? 'M9 6v12M15 6v12' : 'M8 5.5v13l10-6.5z'" />
            </svg>
          </button>
        </div>
      }
    </section>
  `,
  styles: `
    section {
      position: relative;
      display: grid;
      height: calc(100svh - var(--header) - 2rem);
      min-height: 36rem;
      max-height: 52rem;
    }
    .track {
      display: flex;
      overflow: auto hidden;
      overscroll-behavior-x: contain;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;
    }
    .slide {
      flex: 0 0 100%;
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      min-width: 0;
      overflow: hidden;
      scroll-snap-align: start;
      scroll-snap-stop: always;
    }
    .words {
      display: grid;
      justify-items: center;
      gap: 1rem;
      padding: 2.25rem var(--edge) 1.25rem;
      text-align: center;
    }
    h1,
    h2 {
      font-size: clamp(2.25rem, 1.2rem + 3.4vw, 4.25rem);
      line-height: 1.06;
    }
    p {
      max-width: 24rem;
    }
    app-smart-link {
      margin-top: 0.5rem;
    }
    .figure {
      display: grid;
      grid-template-rows: minmax(0, 1fr);
      justify-content: center;
      min-height: 0;
      overflow: hidden;
    }
    /* Taller than its place, to end at the skirt and leave out the floor. */
    img {
      width: auto;
      max-width: none;
      height: 150%;
      mask:
        linear-gradient(to right, transparent 3%, #000 28%, #000 72%, transparent 97%) intersect,
        linear-gradient(transparent, #000 5%);
    }
    .whole img {
      height: 100%;
      mask:
        linear-gradient(to right, transparent, #000 22%, #000 88%, transparent) intersect,
        linear-gradient(transparent, #000 5%);
    }
    .cut-out {
      align-items: center;
      padding: 0 var(--edge) 1.5rem;
    }
    .cut-out img {
      max-width: 100%;
      height: 100%;
      min-height: 0;
      object-fit: contain;
      mask: none;
      /* Studio white is a little grey, which would show as a box. */
      filter: brightness(1.07);
      mix-blend-mode: multiply;
    }
    .controls {
      position: absolute;
      bottom: 1rem;
      left: 50%;
      display: flex;
      background: var(--paper);
      opacity: 0;
      pointer-events: none;
      translate: -50%;
    }
    .controls:has(:focus-visible) {
      opacity: 1;
      pointer-events: auto;
    }
    .controls button {
      display: grid;
      place-items: center;
      width: 2.5rem;
      height: 2.5rem;
      padding: 0;
      border: 0;
      background: none;
    }
    .controls .icon {
      width: 1.125rem;
      height: 1.125rem;
    }
    .controls .dot {
      width: 1.75rem;
    }
    .dot::before {
      content: '';
      width: 1.125rem;
      height: 2px;
      background: var(--ink);
      opacity: 0.25;
    }
    .dot[aria-current]::before {
      opacity: 1;
    }
    @media (min-width: 48rem) {
      .slide {
        grid-template: minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1fr);
      }
      .words {
        align-content: center;
        justify-items: start;
        gap: 1.5rem;
        padding: 0 0 2rem max(var(--edge), (100vw - 76rem) / 2);
        text-align: left;
      }
      p {
        font-size: 1.125rem;
      }
      img {
        height: 124%;
      }
      .cut-out {
        padding: 2.5rem var(--edge) 2.5rem 0;
      }
    }
  `,
})
export class Hero {
  private pictures = inject(Pictures);
  readonly section = input.required<SectionOf<'hero'>>();
  private track = viewChild.required<ElementRef<HTMLElement>>('track');

  protected shown = signal(0);
  protected playing = signal(true);
  /** Somebody has the keyboard in it. */
  protected held = false;

  protected photos = rxResource({
    params: () => this.section().slides.map(({ photo }) => photo),
    stream: ({ params }) =>
      params.length
        ? forkJoin(
            params.map((photo) =>
              photo.startsWith('/')
                ? of(photo)
                : this.pictures.first({ url: '/api/products/', params: { search: photo } }),
            ),
          )
        : of([]),
  });

  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    afterNextRender(() => this.wait());
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Each slide gets its full time, also after somebody has swiped to it. */
  private wait(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (this.playing() && !this.held) this.show(this.shown() + 1);
      this.wait();
    }, SECONDS * 1000);
  }

  protected follow(): void {
    const { scrollLeft, clientWidth } = this.track().nativeElement;
    if (clientWidth) this.shown.set(Math.round(scrollLeft / clientWidth));
    this.wait();
  }

  /** After the last comes the first. */
  protected show(place: number): void {
    const many = this.section().slides.length;
    const track = this.track().nativeElement;
    track.scrollTo({
      left: ((place + many) % many) * track.clientWidth,
      // Without sliding, for those who prefer less motion.
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
}
