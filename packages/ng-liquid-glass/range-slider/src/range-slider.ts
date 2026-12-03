import { Component, computed, type ElementRef, inject, input, model, numberAttribute, viewChildren } from '@angular/core';
import { LG_I18N } from '@domideimel/ng-liquid-glass';
import { LgCustomControl } from '@domideimel/ng-liquid-glass/forms';

export type LgRange = readonly [number, number];

/**
 * Picks a range, e.g. a price from 20 to 80 (WAI-ARIA multi-thumb slider), with two native range inputs:
 * arrow keys, Page Up/Down and Home/End move the focused thumb, and the thumbs can't cross. Clicking the
 * track moves the nearer thumb. The thumbs are named "Minimum" and "Maximum" (`LG_I18N`) inside a group
 * named by `lg-form-field`, or by `label` outside one. Works with `[formField]`.
 *
 * @example
 * <lg-range-slider label="Price" valueMin="0" valueMax="200" step="5" [valueText]="euros" [(value)]="price" />
 */
@Component({
  selector: 'lg-range-slider',
  host: { class: 'block' },
  template: `
    <div
      #track
      role="group"
      class="relative h-lg-control touch-none"
      [class]="disabled() ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'"
      [attr.aria-label]="field ? null : label() || null"
      [attr.aria-labelledby]="field?.labelId ?? null"
      (pointerdown)="onTrackPointerDown($event)"
    >
      <div
        aria-hidden="true"
        class="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-lg-control-border forced-colors:bg-[GrayText]"
      ></div>
      <div
        aria-hidden="true"
        class="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-lg-primary forced-colors:bg-[Highlight]"
        [style.inset-inline-start.%]="percent(range()[0])"
        [style.inset-inline-end.%]="100 - percent(range()[1])"
      ></div>
      <!-- At the maximum, the start thumb sits on top so it can still be dragged back. -->
      @for (thumb of thumbs; track thumb) {
        <input
          #thumbInput
          type="range"
          class="pointer-events-none absolute inset-0 m-0 size-full cursor-[inherit] appearance-none bg-transparent outline-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-lg-control [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[length:calc((var(--lg-control-height)-1.5rem)/2)] [&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-transparent [&::-moz-range-thumb]:bg-lg-primary [&::-moz-range-thumb]:bg-clip-padding forced-colors:[&::-moz-range-thumb]:bg-[ButtonText] [&::-moz-range-track]:bg-transparent [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:box-border [&::-webkit-slider-thumb]:size-lg-control [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[length:calc((var(--lg-control-height)-1.5rem)/2)] [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-transparent [&::-webkit-slider-thumb]:bg-lg-primary [&::-webkit-slider-thumb]:bg-clip-padding forced-colors:[&::-webkit-slider-thumb]:bg-[ButtonText] focus-visible:[&::-moz-range-thumb]:outline-3 focus-visible:[&::-moz-range-thumb]:outline-solid focus-visible:[&::-moz-range-thumb]:outline-offset-[calc(2px-(var(--lg-control-height)-1.5rem)/2)] focus-visible:[&::-moz-range-thumb]:outline-lg-focus focus-visible:[&::-webkit-slider-thumb]:outline-3 focus-visible:[&::-webkit-slider-thumb]:outline-offset-[calc(2px-(var(--lg-control-height)-1.5rem)/2)] focus-visible:[&::-webkit-slider-thumb]:outline-solid focus-visible:[&::-webkit-slider-thumb]:outline-lg-focus disabled:[&::-moz-range-thumb]:cursor-not-allowed disabled:[&::-webkit-slider-thumb]:cursor-not-allowed"
          [class.z-10]="thumb === 0 && range()[0] >= valueMax()"
          [id]="thumb === 0 ? id : id + '-end'"
          [min]="valueMin()"
          [max]="valueMax()"
          [step]="step()"
          [value]="range()[thumb]"
          [disabled]="disabled()"
          [attr.aria-label]="thumb === 0 ? i18n.rangeMinimum : i18n.rangeMaximum"
          [attr.aria-valuetext]="valueText()?.(range()[thumb]) ?? null"
          [attr.aria-describedby]="field?.describedBy()"
          [attr.aria-invalid]="showInvalid() || null"
          [attr.aria-required]="required() || null"
          (input)="onInput(thumb, $event)"
          (blur)="touch.emit()"
        />
      }
    </div>
  `,
})
export class LgRangeSlider extends LgCustomControl<LgRange> {
  protected readonly i18n = inject(LG_I18N);
  private readonly inputs = viewChildren<ElementRef<HTMLInputElement>>('thumbInput');

  /** The selected range, `[start, end]` with `start <= end`. Bind with `[formField]` or `[(value)]`. */
  readonly value = model<LgRange>([0, 100]);
  /** The lowest value on the track. (Not `min`: Signal Forms reserves that name for its validators.) */
  readonly valueMin = input(0, { transform: numberAttribute });
  /** The highest value on the track. */
  readonly valueMax = input(100, { transform: numberAttribute });
  readonly step = input(1, { transform: numberAttribute });
  /** Accessible name of the slider group when it isn't in an `lg-form-field`. */
  readonly label = input('');
  /** Spoken value of a thumb, e.g. `(v) => v + ' €'`; read instead of the bare number. */
  readonly valueText = input<((value: number) => string) | null>(null);

  readonly id = this.controlId('lg-range-slider');
  protected readonly thumbs = [0, 1] as const;

  /** The value kept inside `min`–`max` and in order, as the thumbs show it. */
  protected readonly range = computed<LgRange>(() => {
    const [start, end] = this.value();
    const clamp = (v: number): number => Math.min(Math.max(v, this.valueMin()), this.valueMax());
    return [clamp(Math.min(start, end)), clamp(Math.max(start, end))];
  });

  /** Moves focus to the first thumb. */
  override focus(options?: FocusOptions): void {
    this.inputs()[0]?.nativeElement.focus(options);
  }

  protected percent(value: number): number {
    const span = this.valueMax() - this.valueMin();
    return span <= 0 ? 0 : ((value - this.valueMin()) / span) * 100;
  }

  protected onInput(thumb: 0 | 1, event: Event): void {
    const target = event.target as HTMLInputElement;
    const [start, end] = this.range();
    // A thumb stops at the other one instead of crossing it.
    const next = thumb === 0 ? Math.min(Number(target.value), end) : Math.max(Number(target.value), start);
    target.value = String(next);
    this.value.set(thumb === 0 ? [next, end] : [start, next]);
  }

  /** A press on the track (not on a thumb) moves the nearer thumb there and focuses it. */
  protected onTrackPointerDown(event: PointerEvent): void {
    // Presses on a thumb belong to its input (they bubble up here too).
    if (this.disabled() || event.button !== 0 || event.target instanceof HTMLInputElement) return;
    const track = event.currentTarget as HTMLElement;
    const rect = track.getBoundingClientRect();
    if (rect.width === 0) return;
    const rtl = getComputedStyle(track).direction === 'rtl';
    const fraction = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
    const span = this.valueMax() - this.valueMin();
    const raw = this.valueMin() + (rtl ? 1 - fraction : fraction) * span;
    const stepped = this.valueMin() + Math.round((raw - this.valueMin()) / this.step()) * this.step();
    const target = Math.min(Math.max(stepped, this.valueMin()), this.valueMax());
    const [start, end] = this.range();
    const thumb = Math.abs(target - start) <= Math.abs(target - end) && !(target > end) ? 0 : 1;
    this.value.set(thumb === 0 ? [Math.min(target, end), end] : [start, Math.max(target, start)]);
    event.preventDefault();
    this.inputs()[thumb]?.nativeElement.focus();
  }
}
