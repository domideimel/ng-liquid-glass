import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  computed,
  contentChildren,
  DestroyRef,
  Directive,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { LG_I18N, lgUniqueId } from '@domideimel/ng-liquid-glass';

/** One slide of an `lg-carousel`. Only the current slide is shown. */
@Directive({
  selector: '[lgSlide]',
  host: {
    role: 'group',
    '[attr.aria-roledescription]': 'carousel.i18n.slide',
    '[attr.aria-label]': 'carousel.i18n.slideOf(position() + 1, carousel.count())',
    '[hidden]': 'position() !== carousel.current()',
    '[id]': 'id',
  },
})
export class LgSlide {
  protected readonly carousel = inject(LgCarousel);
  readonly id = lgUniqueId('lg-slide');
  /** This slide's index in its carousel. */
  readonly position = computed(() => this.carousel.slides().indexOf(this));
}

/**
 * Shows one slide at a time (WAI-ARIA carousel), with previous/next buttons and a button per slide. It
 * doesn't move by itself unless you set `autoplay` (milliseconds per slide); then a Stop button comes first,
 * rotation pauses while the pointer or keyboard focus is inside, and it doesn't start for users who prefer
 * reduced motion. Name it with `label`; bind `[(index)]` to change the slide from outside.
 *
 * @example
 * <lg-carousel label="New arrivals">
 *   <div lgSlide>…</div>
 *   <div lgSlide>…</div>
 * </lg-carousel>
 */
@Component({
  selector: 'lg-carousel',
  host: {
    class: 'block',
    role: 'region',
    '[attr.aria-roledescription]': 'i18n.carousel',
    '[attr.aria-label]': 'label() || null',
    // For tests and styling: whether rotation is switched on (it may still pause for hover or focus).
    '[attr.data-lg-autoplay]': "autoplay() > 0 ? (stopped() ? 'stopped' : 'on') : null",
    '(focusin)': 'paused.set(true)',
    '(focusout)': 'onFocusOut($event)',
    '(mouseenter)': 'hovered.set(true)',
    '(mouseleave)': 'hovered.set(false)',
  },
  template: `
    <div class="mb-3 flex flex-wrap items-center gap-2">
      @if (autoplay() > 0) {
        <button type="button" [class]="buttonClass" data-lg-part="rotation" (click)="toggleRotation()">
          {{ rotating() ? i18n.stopRotation : i18n.startRotation }}
        </button>
      }
      <button
        type="button"
        [class]="buttonClass"
        [attr.aria-controls]="slidesId"
        [attr.aria-label]="i18n.previousSlide"
        data-lg-part="previous"
        (click)="go(-1)"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>
      <button
        type="button"
        [class]="buttonClass"
        [attr.aria-controls]="slidesId"
        [attr.aria-label]="i18n.nextSlide"
        data-lg-part="next"
        (click)="go(1)"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
      <div class="ms-auto flex flex-wrap gap-1">
        @for (slide of slides(); track slide.id; let i = $index) {
          <button
            type="button"
            class="lg-focus-ring lg-hit-area inline-flex size-6 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 after:size-3 after:rounded-full after:border-2 after:border-lg-fg-muted after:content-[''] aria-current:after:border-lg-primary aria-current:after:bg-lg-primary forced-colors:aria-current:after:bg-[Highlight]"
            [attr.aria-label]="i18n.slideOf(i + 1, count())"
            [attr.aria-controls]="slide.id"
            [attr.aria-current]="i === current() || null"
            data-lg-part="picker"
            (click)="index.set(i)"
          ></button>
        }
      </div>
    </div>
    <div [id]="slidesId" [attr.aria-live]="rotating() ? 'off' : 'polite'">
      <ng-content />
    </div>
  `,
})
export class LgCarousel {
  readonly i18n = inject(LG_I18N);
  readonly slides = contentChildren(LgSlide);

  /** The current slide (0-based). */
  readonly index = model(0);
  /** Accessible name, e.g. "New arrivals". */
  readonly label = input('');
  /** Milliseconds per slide for automatic rotation; 0 (default) never moves by itself. */
  readonly autoplay = input(0, { transform: numberAttribute });

  readonly count = computed(() => this.slides().length);
  /** `index` kept within the slides. */
  readonly current = computed(() => {
    const count = this.count();
    return count === 0 ? 0 : ((this.index() % count) + count) % count;
  });

  protected readonly slidesId = lgUniqueId('lg-carousel-slides');
  protected readonly buttonClass =
    'lg-focus-ring inline-flex min-h-lg-control min-w-lg-control cursor-pointer items-center justify-center gap-2 rounded-lg-control border border-lg-control-border bg-lg-surface px-lg-control-px-sm font-[inherit] text-base font-medium text-lg-fg hover:bg-lg-surface-muted';
  /** The user stopped (or never started) the rotation. */
  protected readonly stopped = signal(false);
  protected readonly paused = signal(false);
  protected readonly hovered = signal(false);
  /** Rotating right now: on, not stopped, not paused by focus or hover. */
  protected readonly rotating = computed(() => this.autoplay() > 0 && !this.stopped() && !this.paused() && !this.hovered());

  constructor() {
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    if (browser && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches) this.stopped.set(true);
    effect((onCleanup) => {
      if (!browser || !this.rotating()) return;
      const timer = setInterval(() => {
        this.go(1);
      }, this.autoplay());
      onCleanup(() => {
        clearInterval(timer);
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.stopped.set(true);
    });
  }

  /** Moves by `steps` slides, wrapping around. */
  go(steps: number): void {
    const count = this.count();
    if (count > 0) this.index.set((((this.current() + steps) % count) + count) % count);
  }

  protected toggleRotation(): void {
    this.stopped.update((stopped) => !stopped);
    // Starting by hand means it should move even though the button has focus.
    if (!this.stopped()) this.paused.set(false);
  }

  protected onFocusOut(event: FocusEvent): void {
    const host = event.currentTarget as HTMLElement;
    if (!host.contains(event.relatedTarget as Node | null)) this.paused.set(false);
  }
}
