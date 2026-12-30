import { afterNextRender, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import { SectionOf } from '../../shared/content';
import { Pictures } from '../../shared/pictures';
import { Accent } from '../accent';
import { FollowsCurrent } from '../follows-current';
import { SmartLink } from '../smart-link';

const SECONDS = 6.5;

/**
 * Slides that melt into each other, with a photo that slowly comes nearer. The words are on
 * the photo, or under it on a phone, so that they never cover a face. They move on by
 * themselves, and are swiped, or chosen in the bar below. The line there fills up in the
 * time that a slide has, and stands still while the mouse or the keyboard is in here.
 */
@Component({
  selector: 'app-hero',
  imports: [Accent, FollowsCurrent, SmartLink],
  template: `
    <section
      aria-roledescription="carousel"
      [attr.aria-label]="section().label"
      (touchstart)="from = $event.touches[0].clientX"
      (touchend)="swiped($event.changedTouches[0].clientX)"
    >
      @for (slide of section().slides; track $index; let place = $index) {
        <div
          class="slide"
          role="group"
          aria-roledescription="slide"
          [class.dark]="slide.dark"
          [class.shown]="place === shown()"
          [inert]="place !== shown()"
          [attr.aria-label]="place + 1 + ' of ' + section().slides.length"
        >
          <div class="figure">
            @if (photos.value()?.[place]; as photo) {
              <img
                [src]="photo"
                alt=""
                width="1376"
                height="768"
                [style.object-position]="slide.focus"
                [attr.fetchpriority]="place ? 'low' : 'high'"
              />
            }
          </div>
          <div class="wrap">
            <div class="words">
              @if (slide.brow; as brow) {
                <p class="brow">{{ brow }}</p>
              }
              @if (place) {
                <h2><app-accent [text]="slide.heading" /></h2>
              } @else {
                <h1><app-accent [text]="slide.heading" /></h1>
              }
              <p class="text">{{ slide.text }}</p>
              <div class="links">
                <app-smart-link look="button" [link]="slide.button" />
                @if (slide.more; as more) {
                  <app-smart-link look="link onward" [link]="more" />
                }
              </div>
            </div>
          </div>
        </div>
      }
      @if (section().slides.length > 1) {
        <div class="bar" [class.dark]="isDark()" [class.live]="isLive()">
          <div class="wrap">
            <!-- The line of the slide that is shown has filled up. -->
            <div class="names" [appFollowsCurrent]="shown()" (animationend)="show(shown() + 1)">
              @for (slide of section().slides; track $index; let place = $index) {
                <button
                  type="button"
                  [attr.aria-label]="'Slide ' + (place + 1) + ': ' + plain(slide.heading)"
                  [attr.aria-current]="place === shown() || null"
                  (click)="show(place)"
                >
                  <span class="number">0{{ place + 1 }}</span>
                  {{ slide.name }}
                </button>
              }
            </div>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    section {
      position: relative;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      overflow: hidden;
      background: var(--tint);
      touch-action: pan-y;
    }
    /* All in the same place. */
    .slide {
      position: relative;
      grid-area: 1 / 1;
      display: grid;
      align-content: start;
      min-width: 0;
      background: none;
    }
    .slide:not(.shown) {
      pointer-events: none;
    }
    .figure {
      position: relative;
      height: 25rem;
      overflow: hidden;
      opacity: 0;
      transition: opacity 1s ease-out;
    }
    .shown .figure {
      opacity: 1;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform ${SECONDS}s ease-out;
    }
    .shown img {
      transform: scale(1.03);
    }
    /* The photo runs out into the colour behind the words. */
    .figure::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, var(--behind), transparent 38%);
    }
    .slide {
      --behind: var(--tint);
    }
    .slide.dark {
      --behind: var(--paper);
    }
    .slide::before {
      content: '';
      position: absolute;
      inset: 0;
      background: var(--behind);
      opacity: 0;
      transition: opacity 1s ease-out;
    }
    .shown::before {
      opacity: 1;
    }
    .figure {
      grid-area: 1 / 1;
    }
    .slide > .wrap {
      grid-area: 2 / 1;
      position: relative;
      margin-top: -3.5rem;
      padding-bottom: 6.5rem;
    }
    .words {
      display: grid;
      gap: 1rem;
      visibility: hidden;
    }
    .shown .words {
      visibility: visible;
    }
    h1,
    h2 {
      font-size: clamp(2.75rem, 1.5rem + 4.1vw, 4.75rem);
      line-height: 1.01;
      letter-spacing: -0.02em;
    }
    .text {
      max-width: 29rem;
    }
    .links {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem 1.75rem;
      margin-top: 0.5rem;
    }
    .bar {
      position: absolute;
      inset: auto 0 0;
      z-index: 2;
      border-top: 1px solid rgb(from var(--ink) r g b / 0.1);
      background: rgb(from var(--paper) r g b / 0.55);
      backdrop-filter: blur(4px);
      transition: background 1s ease-out;
    }
    .bar.dark {
      background: rgb(from var(--paper) r g b / 0.25);
    }
    .bar .wrap {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1.5rem;
    }
    .names {
      display: flex;
      gap: clamp(1.5rem, 3.4vw, 3rem);
      min-width: 0;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .bar button {
      flex: none;
      padding: 0;
      border: 0;
      background: none;
    }
    .bar button:focus-visible {
      outline-offset: -3px;
    }
    .names button {
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.625rem;
      min-height: 4rem;
      color: rgb(from var(--ink) r g b / 0.62);
      font-size: 0.8125rem;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      transition: color 0.2s;
    }
    .names button:hover,
    .names [aria-current] {
      color: var(--ink);
    }
    .names [aria-current] {
      font-weight: 600;
    }
    .number {
      color: var(--rose);
      font: italic 400 1.0625rem/1 var(--font-display);
      letter-spacing: 0;
    }
    .dark .number {
      color: var(--accent);
    }
    /* Fills up in the time that a slide has. */
    .names [aria-current]::before {
      content: '';
      position: absolute;
      inset: 0 0 auto;
      height: 2px;
      background: var(--rose);
      transform-origin: left;
    }
    @media (prefers-reduced-motion: no-preference) {
      .shown .words {
        animation: rise 0.42s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .live .names [aria-current]::before {
        animation: fill ${SECONDS}s linear;
      }
      section:has(:focus-visible) .names [aria-current]::before {
        animation-play-state: paused;
      }
      @keyframes fill {
        from {
          transform: scaleX(0);
        }
      }
    }
    /* Fingers do not hover, but leave a mark where they tapped. */
    @media not (pointer: coarse) {
      section:hover .names [aria-current]::before {
        animation-play-state: paused;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      img {
        transition: none;
      }
    }
    @media (min-width: 56rem) {
      section {
        grid-template: minmax(0, 1fr) / minmax(0, 1fr);
        height: min(82svh, 100svh - 11.5rem);
        min-height: 32rem;
        max-height: 52.5rem;
      }
      .slide {
        grid-template-rows: minmax(0, 1fr);
      }
      .slide::before {
        content: none;
      }
      .figure {
        height: 100%;
        min-height: 0;
      }
      .figure::after {
        background: linear-gradient(
          to right,
          rgb(from var(--paper) r g b / 0.95),
          rgb(from var(--tint) r g b / 0.6) 50%,
          transparent
        );
      }
      .dark .figure::after {
        background: linear-gradient(
          to right,
          rgb(from var(--paper) r g b / 0.92),
          rgb(from var(--paper) r g b / 0.68) 50%,
          rgb(from var(--paper) r g b / 0.15)
        );
      }
      .slide > .wrap {
        grid-area: 1 / 1;
        display: grid;
        align-content: center;
        margin-top: 0;
        padding-bottom: 4rem;
      }
      .words {
        gap: 1.625rem;
        max-width: min(37rem, 43vw);
      }
    }
  `,
})
export class Hero {
  private pictures = inject(Pictures);
  readonly section = input.required<SectionOf<'hero'>>();

  protected shown = signal(0);
  /** Not before the page works, or the end of the first slide would be missed. */
  protected isLive = signal(false);
  protected isDark = computed(() => !!this.section().slides[this.shown()]?.dark);
  /** Where a finger was put down. */
  protected from = 0;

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

  constructor() {
    afterNextRender(() => this.isLive.set(true));
  }

  protected plain = (heading: string) => heading.replaceAll('*', '');

  /** After the last comes the first. */
  protected show(place: number): void {
    const many = this.section().slides.length;
    this.shown.set((place + many) % many);
  }

  protected swiped(to: number): void {
    const moved = to - this.from;
    if (Math.abs(moved) > 50) this.show(this.shown() + (moved < 0 ? 1 : -1));
  }
}
