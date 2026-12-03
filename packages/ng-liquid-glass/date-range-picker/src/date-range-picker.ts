import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  LOCALE_ID,
  model,
  signal,
  viewChildren,
  viewChild,
} from '@angular/core';
import { LG_I18N, lgUniqueId } from '@domideimel/ng-liquid-glass';
import { lgDateFormat, lgFormatDate, type LgIsoDate, lgParseDate } from '@domideimel/ng-liquid-glass/calendar';
import { LgCustomControl } from '@domideimel/ng-liquid-glass/forms';
import { LgPopover, LgPopoverTrigger } from '@domideimel/ng-liquid-glass/popover';
import { type LgDateRange, LgRangeCalendar } from './range-calendar';

/**
 * A start and an end date: two fields in the locale's format, plus a button that opens a range calendar
 * (first pick the start, then the end). The value is an ISO pair (`['2033-11-20', '2033-11-24']`, start
 * first) or `null` while a field is empty. Text that isn't a date is marked invalid and explained. Works with
 * `[formField]` and `lg-form-field`, whose label names the pair; outside one, name it with `label`.
 *
 * @example
 * <lg-form-field>
 *   <label lgLabel>Stay</label>
 *   <lg-date-range-picker minDate="2033-11-01" [formField]="booking.stay" />
 * </lg-form-field>
 */
@Component({
  selector: 'lg-date-range-picker',
  imports: [LgPopover, LgPopoverTrigger, LgRangeCalendar],
  host: { class: 'block' },
  template: `
    <div
      role="group"
      class="flex flex-wrap items-end gap-2"
      [attr.aria-labelledby]="field?.labelId ?? null"
      [attr.aria-label]="field ? null : label() || null"
    >
      @for (part of parts; track part) {
        <div class="flex min-w-36 flex-1 flex-col gap-1">
          <label class="text-sm font-medium text-lg-fg" [for]="fieldId(part)">
            {{ part === 0 ? i18n.startDate : i18n.endDate }}
          </label>
          <input
            #textField
            type="text"
            inputmode="numeric"
            autocomplete="off"
            class="lg-focus-ring min-h-lg-control w-full min-w-0 rounded-lg-control border border-lg-control-border bg-lg-surface px-3 py-2 font-[inherit] text-base text-lg-fg placeholder:text-lg-fg-muted disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-2 aria-invalid:border-lg-danger"
            [id]="fieldId(part)"
            [value]="texts()[part]"
            [placeholder]="pattern()"
            [disabled]="disabled()"
            [attr.aria-describedby]="describedBy(part)"
            [attr.aria-invalid]="showInvalid() || parseErrors()[part] || (part === 1 && reversed()) || null"
            [attr.aria-required]="required() || null"
            (input)="onInput(part, $event)"
            (change)="commit()"
            (blur)="touch.emit()"
          />
        </div>
      }
      <button
        type="button"
        class="lg-focus-ring inline-flex size-lg-control shrink-0 cursor-pointer items-center justify-center rounded-lg-control border border-lg-control-border bg-lg-surface p-0 text-lg-fg hover:bg-lg-surface-muted disabled:cursor-not-allowed disabled:opacity-60"
        [lgPopoverTrigger]="popover"
        [disabled]="disabled()"
        [attr.aria-label]="buttonLabel()"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        >
          <path d="M5 6h14v14H5zM5 10h14M9 4v4M15 4v4" />
        </svg>
      </button>
    </div>
    <p class="m-0 mt-1 text-sm text-lg-fg-muted" [id]="formatId">{{ i18n.dateFormat(pattern()) }}</p>
    @if (parseErrors()[0] || parseErrors()[1]) {
      <p class="m-0 mt-1 text-sm text-lg-danger" [id]="errorId">{{ i18n.invalidDate(pattern()) }}</p>
    } @else if (reversed()) {
      <p class="m-0 mt-1 text-sm text-lg-danger" [id]="errorId">{{ i18n.endBeforeStart }}</p>
    }
    <lg-popover #popover [label]="i18n.chooseDates" (openChange)="onOpenChange($event)">
      <lg-range-calendar
        [value]="value()"
        [minDate]="minDate()"
        [maxDate]="maxDate()"
        [dateFilter]="dateFilter()"
        [firstDayOfWeek]="firstDayOfWeek()"
        (picked)="pick($event)"
      />
    </lg-popover>
  `,
})
export class LgDateRangePicker extends LgCustomControl<LgDateRange | null> {
  protected readonly i18n = inject(LG_I18N);
  private readonly locale = inject(LOCALE_ID);
  private readonly injector = inject(Injector);
  private readonly textFields = viewChildren<ElementRef<HTMLInputElement>>('textField');
  private readonly calendar = viewChild.required(LgRangeCalendar);
  private readonly popover = viewChild.required(LgPopover);

  /** The range as `[start, end]` ISO dates, or `null`. Bind with `[formField]` or `[(value)]`. */
  readonly value = model<LgDateRange | null>(null);
  /** Accessible name of the pair when it isn't in an `lg-form-field`. */
  readonly label = input('');
  /** The earliest date the calendar offers. (Not `min`: Signal Forms reserves that name.) */
  readonly minDate = input<LgIsoDate | null>(null);
  /** The latest date the calendar offers. */
  readonly maxDate = input<LgIsoDate | null>(null);
  /** Further dates the calendar doesn't offer: return `false` for those. */
  readonly dateFilter = input<((date: LgIsoDate) => boolean) | null>(null);
  /** 0 = Sunday, 1 = Monday …; defaults to the locale's first day of the week. */
  readonly firstDayOfWeek = input<number | null>(null);

  /** The start field's id: a form field's label points at it. */
  readonly id = this.controlId('lg-date-range');
  protected readonly parts = [0, 1] as const;
  protected readonly formatId = lgUniqueId('lg-date-range-format');
  protected readonly errorId = lgUniqueId('lg-date-range-error');

  private readonly format = computed(() => lgDateFormat(this.locale));
  protected readonly pattern = computed(() => {
    const { order, separators } = this.format();
    const names = { day: this.i18n.dayPlaceholder, month: this.i18n.monthPlaceholder, year: this.i18n.yearPlaceholder };
    return order.reduce((result, part, index) => result + names[part] + (separators[index + 1] ?? ''), separators[0] ?? '');
  });
  /** What the fields show: the value formatted, until the user types. */
  protected readonly texts = linkedSignal<readonly [string, string]>(() => {
    const value = this.value();
    return value === null ? ['', ''] : [lgFormatDate(value[0], this.format()), lgFormatDate(value[1], this.format())];
  });
  protected readonly parseErrors = signal<readonly [boolean, boolean]>([false, false]);
  /** Both fields hold dates, but the end is before the start. */
  protected readonly reversed = signal(false);

  protected readonly buttonLabel = computed(() => {
    const [start, end] = this.texts();
    return this.value() === null ? this.i18n.chooseDates : `${this.i18n.chooseDates}, ${start} – ${end}`;
  });

  /** Moves focus to the start field. */
  override focus(options?: FocusOptions): void {
    this.textFields()[0]?.nativeElement.focus(options);
  }

  protected fieldId(part: 0 | 1): string {
    return part === 0 ? this.id : `${this.id}-end`;
  }

  protected describedBy(part: 0 | 1): string {
    const error = this.parseErrors()[part] || (part === 1 && this.reversed());
    return [error ? this.errorId : null, this.formatId, this.field?.describedBy()].filter(Boolean).join(' ');
  }

  protected onInput(part: 0 | 1, event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.texts.update(([start, end]) => (part === 0 ? [text, end] : [start, text]));
  }

  /**
   * Reads both fields when the user leaves one. A complete range in order sets the value; an end before the
   * start is marked (not swapped, so the fields don't change under the user while they edit them).
   */
  protected commit(): void {
    const texts = this.texts().map((text) => text.trim());
    const dates = texts.map((text) => (text === '' ? null : lgParseDate(text, this.format())));
    const errors = [texts[0] !== '' && dates[0] === null, texts[1] !== '' && dates[1] === null] as const;
    this.parseErrors.set(errors);
    this.reversed.set(false);
    if (errors[0] || errors[1]) return;
    const [start, end] = dates;
    if (!start || !end || end < start) {
      this.reversed.set(!!start && !!end);
      const typed = this.texts();
      this.value.set(null);
      // The fields follow the value; keep what the user typed while the range is incomplete.
      this.texts.set(typed);
      return;
    }
    this.value.set([start, end]);
    this.texts.set([lgFormatDate(start, this.format()), lgFormatDate(end, this.format())]);
  }

  protected pick(range: LgDateRange): void {
    this.parseErrors.set([false, false]);
    this.reversed.set(false);
    this.value.set(range);
    this.popover().close();
  }

  /** The popover focuses its first button when it opens; the calendar's day is where focus belongs. */
  protected onOpenChange(open: boolean): void {
    if (open) {
      afterNextRender(
        () => {
          this.calendar().focus();
        },
        { injector: this.injector },
      );
    }
  }
}
