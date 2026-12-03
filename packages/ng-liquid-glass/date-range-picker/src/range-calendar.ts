import { Component, computed, input, model, output, signal, viewChild } from '@angular/core';
import { LgCalendar, type LgIsoDate } from '@domideimel/ng-liquid-glass/calendar';

/** A range of dates, start first: `['2033-11-20', '2033-11-24']`. */
export type LgDateRange = readonly [LgIsoDate, LgIsoDate];

/**
 * A month grid for picking a range of dates: the first pick sets the start, the second the end (in either
 * order), the next one starts a new range. Every day of the range is selected (`aria-selected`). Same keyboard
 * as `lg-calendar`.
 *
 * @example
 * <lg-range-calendar minDate="2033-11-01" [(value)]="stay" />
 */
@Component({
  selector: 'lg-range-calendar',
  imports: [LgCalendar],
  host: { class: 'inline-block' },
  template: `
    <lg-calendar
      [value]="anchor()"
      [range]="shown()"
      [minDate]="minDate()"
      [maxDate]="maxDate()"
      [dateFilter]="dateFilter()"
      [firstDayOfWeek]="firstDayOfWeek()"
      (picked)="pick($event)"
    />
  `,
})
export class LgRangeCalendar {
  private readonly calendar = viewChild.required(LgCalendar);

  /** The chosen range, or `null`. */
  readonly value = model<LgDateRange | null>(null);
  readonly minDate = input<LgIsoDate | null>(null);
  readonly maxDate = input<LgIsoDate | null>(null);
  readonly dateFilter = input<((date: LgIsoDate) => boolean) | null>(null);
  readonly firstDayOfWeek = input<number | null>(null);
  /** A complete range was picked by the user. */
  readonly picked = output<LgDateRange>();

  /** The start, while the user still has to pick the end. */
  protected readonly pending = signal<LgIsoDate | null>(null);
  protected readonly shown = computed<readonly [LgIsoDate, LgIsoDate | null] | null>(() => {
    const pending = this.pending();
    return pending === null ? this.value() : [pending, null];
  });
  /** Where focus starts: the pending start, else the range's start. */
  protected readonly anchor = computed(() => this.pending() ?? this.value()?.[0] ?? null);

  /** Moves focus to the start of the range (or today). */
  focus(): void {
    this.calendar().focus();
  }

  protected pick(date: LgIsoDate): void {
    const start = this.pending();
    if (start === null) {
      this.pending.set(date);
      return;
    }
    const range: LgDateRange = start <= date ? [start, date] : [date, start];
    this.pending.set(null);
    this.value.set(range);
    this.picked.emit(range);
  }
}
