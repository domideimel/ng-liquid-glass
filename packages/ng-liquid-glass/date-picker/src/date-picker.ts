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
  viewChild,
} from '@angular/core';
import { LG_I18N, lgUniqueId } from '@domideimel/ng-liquid-glass';
import { LgCustomControl } from '@domideimel/ng-liquid-glass/forms';
import { LgPopover, LgPopoverTrigger } from '@domideimel/ng-liquid-glass/popover';
import { LgCalendar, lgDateFormat, lgFormatDate, type LgIsoDate, lgParseDate } from '@domideimel/ng-liquid-glass/calendar';

/**
 * A date field (WAI-ARIA date picker dialog): type the date in the locale's format (e.g. `22.11.2033`), or
 * pick it in a calendar that the button next to the field opens. The value is an ISO date string
 * (`2033-11-22`) or `null`. Typed text that isn't a date is marked invalid and explained. Works with
 * `[formField]` and `lg-form-field`.
 *
 * @example
 * <lg-form-field>
 *   <label lgLabel>Check-in</label>
 *   <lg-date-picker [minDate]="today" [formField]="booking.checkIn" />
 * </lg-form-field>
 */
@Component({
  selector: 'lg-date-picker',
  imports: [LgCalendar, LgPopover, LgPopoverTrigger],
  host: { class: 'block' },
  template: `
    <div class="flex gap-2">
      <input
        #textField
        type="text"
        inputmode="numeric"
        autocomplete="off"
        class="lg-focus-ring min-h-lg-control w-full min-w-0 rounded-lg-control border border-lg-control-border bg-lg-surface px-3 py-2 font-[inherit] text-base text-lg-fg placeholder:text-lg-fg-muted disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-2 aria-invalid:border-lg-danger"
        [id]="id"
        [value]="text()"
        [placeholder]="pattern()"
        [disabled]="disabled()"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="showInvalid() || parseError() || null"
        [attr.aria-required]="required() || null"
        (input)="onInput($event)"
        (change)="commit()"
        (blur)="touch.emit()"
      />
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
    @if (parseError()) {
      <p class="m-0 mt-1 text-sm text-lg-danger" [id]="errorId">{{ i18n.invalidDate(pattern()) }}</p>
    }
    <lg-popover #popover [label]="i18n.chooseDate" (openChange)="onOpenChange($event)">
      <lg-calendar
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
export class LgDatePicker extends LgCustomControl<LgIsoDate | null> {
  protected readonly i18n = inject(LG_I18N);
  private readonly locale = inject(LOCALE_ID);
  private readonly injector = inject(Injector);
  private readonly textField = viewChild.required<ElementRef<HTMLInputElement>>('textField');
  private readonly calendar = viewChild.required(LgCalendar);
  private readonly popover = viewChild.required(LgPopover);

  /** The date as `YYYY-MM-DD`, or `null`. Bind with `[formField]` or `[(value)]`. */
  readonly value = model<LgIsoDate | null>(null);
  /** The earliest date the calendar offers. (Not `min`: Signal Forms reserves that name.) */
  readonly minDate = input<LgIsoDate | null>(null);
  /** The latest date the calendar offers. */
  readonly maxDate = input<LgIsoDate | null>(null);
  /** Further dates the calendar doesn't offer: return `false` for those. */
  readonly dateFilter = input<((date: LgIsoDate) => boolean) | null>(null);
  /** 0 = Sunday, 1 = Monday …; defaults to the locale's first day of the week. */
  readonly firstDayOfWeek = input<number | null>(null);

  readonly id = this.controlId('lg-date-picker');
  protected readonly formatId = lgUniqueId('lg-date-format');
  protected readonly errorId = lgUniqueId('lg-date-error');

  private readonly format = computed(() => lgDateFormat(this.locale));
  /** How the field expects a date, e.g. `dd.mm.yyyy`. */
  protected readonly pattern = computed(() => {
    const { order, separators } = this.format();
    const names = { day: this.i18n.dayPlaceholder, month: this.i18n.monthPlaceholder, year: this.i18n.yearPlaceholder };
    return order.reduce((result, part, index) => result + names[part] + (separators[index + 1] ?? ''), separators[0] ?? '');
  });
  /** What the field shows: the value formatted, until the user types. */
  protected readonly text = linkedSignal(() => {
    const value = this.value();
    return value === null ? '' : lgFormatDate(value, this.format());
  });
  protected readonly parseError = signal(false);

  protected readonly buttonLabel = computed(() => {
    const value = this.value();
    return value === null ? this.i18n.chooseDate : `${this.i18n.chooseDate}, ${this.text()}`;
  });
  protected readonly describedBy = computed(() =>
    [this.parseError() ? this.errorId : null, this.formatId, this.field?.describedBy()].filter(Boolean).join(' '),
  );
  /** Moves focus to the text field. */
  override focus(options?: FocusOptions): void {
    this.textField().nativeElement.focus(options);
  }

  protected onInput(event: Event): void {
    this.text.set((event.target as HTMLInputElement).value);
  }

  /** Reads the typed text when the user leaves the field or presses Enter. */
  protected commit(): void {
    const text = this.text().trim();
    if (text === '') {
      this.parseError.set(false);
      this.value.set(null);
      return;
    }
    const date = lgParseDate(text, this.format());
    this.parseError.set(date === null);
    if (date === null) return;
    this.value.set(date);
    this.text.set(lgFormatDate(date, this.format()));
  }

  protected pick(date: LgIsoDate): void {
    this.parseError.set(false);
    this.value.set(date);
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
