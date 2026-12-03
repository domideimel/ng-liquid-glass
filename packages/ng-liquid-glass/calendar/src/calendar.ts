import {
  afterRenderEffect,
  Component,
  computed,
  type ElementRef,
  inject,
  input,
  linkedSignal,
  LOCALE_ID,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { LG_I18N, lgUniqueId } from '@domideimel/ng-liquid-glass';
import { lgAddDays, lgAddMonths, lgDaysInMonth, lgFirstDayOfWeek, type LgIsoDate, lgParseIso, lgToday, lgToIso, lgWeekday } from './dates';

interface Day {
  readonly date: LgIsoDate;
  readonly day: number;
  readonly label: string;
}

/**
 * A month grid for picking a date (the grid of the WAI-ARIA date picker dialog), shown inline or inside
 * `lg-date-picker`. Arrow keys move by day and week, Home/End to the start or end of the week, Page Up/Down
 * by month (with Shift: by year), Enter or Space select. Dates are ISO strings (`2033-11-22`); the locale
 * (`LOCALE_ID`) names the months and days and sets the first day of the week.
 *
 * @example
 * <lg-calendar minDate="2033-01-01" [(value)]="day" />
 */
@Component({
  selector: 'lg-calendar',
  host: { class: 'inline-block text-lg-fg' },
  template: `
    <div class="mb-2 flex items-center gap-1">
      <button type="button" [class]="navClass" [attr.aria-label]="i18n.previousYear" (click)="moveView(-12)">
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
          <path d="m11 17-5-5 5-5M18 17l-5-5 5-5" />
        </svg>
      </button>
      <button type="button" [class]="navClass" [attr.aria-label]="i18n.previousMonth" (click)="moveView(-1)">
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
      <h2 class="m-0 flex-1 text-center text-base font-semibold" aria-live="polite" [id]="headingId">{{ heading() }}</h2>
      <button type="button" [class]="navClass" [attr.aria-label]="i18n.nextMonth" (click)="moveView(1)">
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
      <button type="button" [class]="navClass" [attr.aria-label]="i18n.nextYear" (click)="moveView(12)">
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
          <path d="m13 17 5-5-5-5M6 17l5-5-5-5" />
        </svg>
      </button>
    </div>
    <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -- the focusable day cells (roving tabindex) receive the keys -->
    <table #grid role="grid" class="border-collapse" [attr.aria-labelledby]="headingId" (keydown)="onKeydown($event)">
      <thead>
        <tr>
          @for (weekday of weekdays(); track weekday.long) {
            <th scope="col" class="size-lg-control p-0 text-sm font-medium text-lg-fg-muted" [attr.abbr]="weekday.long">
              {{ weekday.short }}
            </th>
          }
        </tr>
      </thead>
      <tbody>
        @for (week of weeks(); track $index) {
          <tr>
            @for (day of week; track $index) {
              @if (day) {
                <td
                  role="gridcell"
                  class="lg-focus-ring size-lg-control cursor-pointer rounded-lg-control p-0 text-center tabular-nums aria-disabled:cursor-not-allowed aria-disabled:text-lg-fg-muted aria-disabled:line-through"
                  [class]="dayClass(day.date)"
                  [attr.data-date]="day.date"
                  [attr.tabindex]="day.date === active() ? 0 : -1"
                  [attr.aria-selected]="isSelected(day.date)"
                  [attr.aria-current]="day.date === today ? 'date' : null"
                  [attr.aria-disabled]="isDisabled(day.date) || null"
                  [attr.aria-label]="day.label"
                  (focus)="active.set(day.date)"
                  (click)="select(day.date)"
                >
                  {{ day.day }}
                </td>
              } @else {
                <td role="gridcell" class="p-0"></td>
              }
            }
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class LgCalendar {
  protected readonly i18n = inject(LG_I18N);
  private readonly locale = inject(LOCALE_ID);
  private readonly grid = viewChild.required<ElementRef<HTMLTableElement>>('grid');

  /** The selected date (`YYYY-MM-DD`), or `null`. */
  readonly value = model<LgIsoDate | null>(null);
  /** The earliest selectable date. (Not `min`: Signal Forms reserves that name.) */
  readonly minDate = input<LgIsoDate | null>(null);
  /** The latest selectable date. */
  readonly maxDate = input<LgIsoDate | null>(null);
  /** Further dates that can't be selected, e.g. weekends: return `false` for those. */
  readonly dateFilter = input<((date: LgIsoDate) => boolean) | null>(null);
  /** 0 = Sunday, 1 = Monday …; defaults to the locale's first day of the week. */
  readonly firstDayOfWeek = input<number | null, unknown>(null, {
    transform: (v: unknown) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)),
  });
  /**
   * Shows a range instead of `value`: every day from start to end is selected (`aria-selected`), start and end
   * stand out. The end may be `null` while the user is still choosing it. Used by `lg-range-calendar`.
   */
  readonly range = input<readonly [LgIsoDate, LgIsoDate | null] | null>(null);
  /** A date was picked by the user (click, Enter or Space). */
  readonly picked = output<LgIsoDate>();

  protected readonly today = lgToday();
  protected readonly headingId = lgUniqueId('lg-calendar-heading');
  protected readonly navClass =
    'lg-focus-ring inline-flex size-lg-control shrink-0 cursor-pointer items-center justify-center rounded-lg-control border-0 bg-transparent p-0 text-lg-fg hover:bg-lg-surface-muted';

  /** The focusable day: the selected one (or a range's start), else today, kept within the bounds. */
  protected readonly active = linkedSignal<LgIsoDate>(() => this.clamp(this.value() ?? this.range()?.[0] ?? this.today));
  /** The first day of the month shown. */
  private readonly view = computed(() => {
    const parts = lgParseIso(this.active());
    return parts ? lgToIso(parts.year, parts.month, 1) : this.today;
  });
  private readonly focusRequested = signal(false);

  private readonly firstDay = computed(() => this.firstDayOfWeek() ?? lgFirstDayOfWeek(this.locale));

  protected readonly heading = computed(() =>
    new Intl.DateTimeFormat(this.locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(this.utcDate(this.view())),
  );

  protected readonly weekdays = computed(() => {
    const long = new Intl.DateTimeFormat(this.locale, { weekday: 'long', timeZone: 'UTC' });
    const short = new Intl.DateTimeFormat(this.locale, { weekday: 'short', timeZone: 'UTC' });
    // 2033-11-20 is a Sunday.
    return Array.from({ length: 7 }, (_, i) => {
      const date = this.utcDate(lgAddDays('2033-11-20', (this.firstDay() + i) % 7));
      return { long: long.format(date), short: short.format(date) };
    });
  });

  protected readonly weeks = computed(() => {
    const view = lgParseIso(this.view());
    if (!view) return [];
    const label = new Intl.DateTimeFormat(this.locale, { dateStyle: 'full', timeZone: 'UTC' });
    const lead = (lgWeekday(this.view()) - this.firstDay() + 7) % 7;
    const cells: (Day | null)[] = Array.from({ length: lead }, () => null);
    for (let day = 1; day <= lgDaysInMonth(view.year, view.month); day++) {
      const date = lgToIso(view.year, view.month, day);
      cells.push({ date, day, label: label.format(this.utcDate(date)) });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
  });

  constructor() {
    afterRenderEffect(() => {
      if (!this.focusRequested()) return;
      this.focusRequested.set(false);
      this.grid().nativeElement.querySelector<HTMLElement>(`[data-date="${this.active()}"]`)?.focus();
    });
  }

  /** Moves focus to the active day (the selected date, or today). */
  focus(): void {
    this.active.set(this.clamp(this.value() ?? this.range()?.[0] ?? this.today));
    this.focusRequested.set(true);
  }

  isDisabled(date: LgIsoDate): boolean {
    const min = this.minDate();
    const max = this.maxDate();
    return (min !== null && date < min) || (max !== null && date > max) || this.dateFilter()?.(date) === false;
  }

  protected isSelected(date: LgIsoDate): boolean {
    const range = this.range();
    if (!range) return date === this.value();
    const [start, end] = range;
    return date === start || (end !== null && date >= start && date <= end);
  }

  protected dayClass(date: LgIsoDate): string {
    const range = this.range();
    const edge = range ? date === range[0] || date === range[1] : date === this.value();
    if (edge) return 'bg-lg-primary font-semibold text-lg-on-primary lg-forced-selected';
    if (range && this.isSelected(date)) return 'rounded-none bg-lg-surface-muted font-medium lg-forced-selected';
    return date === this.today ? 'font-semibold underline underline-offset-4 hover:bg-lg-surface-muted' : 'hover:bg-lg-surface-muted';
  }

  protected select(date: LgIsoDate): void {
    this.active.set(date);
    if (this.isDisabled(date)) return;
    this.value.set(date);
    this.picked.emit(date);
  }

  protected moveView(months: number): void {
    this.active.set(this.clamp(lgAddMonths(this.active(), months)));
  }

  protected onKeydown(event: KeyboardEvent): void {
    const active = this.active();
    const weekday = (lgWeekday(active) - this.firstDay() + 7) % 7;
    let next: LgIsoDate;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        const rtl = getComputedStyle(this.grid().nativeElement).direction === 'rtl';
        next = lgAddDays(active, (event.key === 'ArrowRight') !== rtl ? 1 : -1);
        break;
      }
      case 'ArrowUp':
        next = lgAddDays(active, -7);
        break;
      case 'ArrowDown':
        next = lgAddDays(active, 7);
        break;
      case 'Home':
        next = lgAddDays(active, -weekday);
        break;
      case 'End':
        next = lgAddDays(active, 6 - weekday);
        break;
      case 'PageUp':
        next = lgAddMonths(active, event.shiftKey ? -12 : -1);
        break;
      case 'PageDown':
        next = lgAddMonths(active, event.shiftKey ? 12 : 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.select(active);
        return;
      default:
        return;
    }
    event.preventDefault();
    this.active.set(next);
    this.focusRequested.set(true);
  }

  private clamp(date: LgIsoDate): LgIsoDate {
    const min = this.minDate();
    const max = this.maxDate();
    if (min !== null && date < min) return min;
    if (max !== null && date > max) return max;
    return date;
  }

  private utcDate(date: LgIsoDate): Date {
    const parts = lgParseIso(date) ?? { year: 2033, month: 1, day: 1 };
    return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  }
}
