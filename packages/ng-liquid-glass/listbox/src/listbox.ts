import { NgTemplateOutlet } from '@angular/common';
import { afterRenderEffect, booleanAttribute, Component, computed, type ElementRef, input, model, signal, viewChild } from '@angular/core';
import { LgTypeahead } from '@domideimel/ng-liquid-glass';
import { LgCustomControl } from '@domideimel/ng-liquid-glass/forms';

interface LgListboxGroup<T> {
  readonly label: string | null;
  readonly id: string;
  readonly options: readonly { readonly option: T; readonly index: number }[];
}

/**
 * A list of options that is always visible (WAI-ARIA listbox), for single or multiple selection: filter
 * panels, transfer lists, settings. For a choice in a closed popup, use `lg-select` or `<select lgInput>`.
 *
 * Keyboard: arrow keys and Home/End move, typing jumps to a match. Single selection follows focus. With
 * `multiple`, Space toggles the focused option, Shift+arrow keys extend the selection, Shift+Space selects
 * from the last selected option, Ctrl/⌘+A selects or clears all and Ctrl/⌘+Shift+Home/End select to the
 * start or end. Works with `[formField]` and `lg-form-field`; outside a form field, name it with `label`.
 *
 * @example
 * <lg-listbox label="Toppings" multiple [options]="toppings" [groupBy]="byKind" [(value)]="chosen" />
 */
@Component({
  selector: 'lg-listbox',
  host: { class: 'block' },
  template: `
    <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -- the listbox itself is focusable (tabindex), options are reached via aria-activedescendant -->
    <div
      #list
      role="listbox"
      class="group lg-focus-ring max-h-72 overflow-y-auto rounded-lg-control border border-lg-control-border bg-lg-surface p-1 text-lg-fg aria-disabled:cursor-not-allowed aria-disabled:opacity-60 aria-invalid:border-2 aria-invalid:border-lg-danger"
      [id]="id"
      [attr.tabindex]="disabled() ? -1 : 0"
      [attr.aria-label]="field ? null : label() || null"
      [attr.aria-labelledby]="field?.labelId ?? null"
      [attr.aria-multiselectable]="multiple() || null"
      [attr.aria-activedescendant]="active() >= 0 ? optionId(active()) : null"
      [attr.aria-describedby]="field?.describedBy()"
      [attr.aria-invalid]="showInvalid() || null"
      [attr.aria-required]="required() || null"
      [attr.aria-disabled]="disabled() || null"
      (keydown)="onKeydown($event)"
      (focus)="onFocus()"
      (blur)="touch.emit()"
    >
      @for (group of groups(); track group.id) {
        @if (group.label === null) {
          @for (entry of group.options; track entry.index) {
            <ng-container *ngTemplateOutlet="optionTemplate; context: { $implicit: entry }" />
          }
        } @else {
          <div role="group" [attr.aria-labelledby]="group.id">
            <div role="presentation" class="px-3 pt-2 pb-1 text-sm font-semibold text-lg-fg-muted" [id]="group.id">
              {{ group.label }}
            </div>
            @for (entry of group.options; track entry.index) {
              <ng-container *ngTemplateOutlet="optionTemplate; context: { $implicit: entry }" />
            }
          </div>
        }
      }
    </div>

    <ng-template #optionTemplate let-entry>
      <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -- keyboard is handled on the listbox via aria-activedescendant -->
      <div
        role="option"
        class="flex min-h-lg-control cursor-pointer items-center gap-2 rounded-lg-control px-3 py-1.5 aria-disabled:cursor-not-allowed aria-disabled:text-lg-fg-muted aria-selected:bg-lg-surface-muted aria-selected:font-medium aria-selected:lg-forced-selected"
        [class]="
          entry.index === active()
            ? 'outline-2 -outline-offset-2 outline-transparent group-focus-visible:outline-lg-focus'
            : 'hover:bg-lg-surface-muted'
        "
        [id]="optionId(entry.index)"
        [attr.aria-selected]="isSelected(entry.index)"
        [attr.aria-disabled]="isDisabled(entry.option) || null"
        (pointerdown)="$event.preventDefault(); focusList()"
        (click)="onClick(entry.index, $event)"
      >
        <svg
          aria-hidden="true"
          class="shrink-0"
          [class.invisible]="!isSelected(entry.index)"
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m5 12 5 5 9-10" />
        </svg>
        <span class="flex min-w-0 flex-col">
          <span data-lg-part="label">{{ display(entry.option) }}</span>
          @if (describe(entry.option); as description) {
            <span class="text-sm font-normal text-lg-fg-muted">{{ description }}</span>
          }
        </span>
      </div>
    </ng-template>
  `,
  imports: [NgTemplateOutlet],
})
export class LgListbox<T> extends LgCustomControl<T | readonly T[] | null> {
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  /**
   * The selected option, or with `multiple` the selected options (an array, in the order of `options`).
   * Bind with `[formField]` or `[(value)]`.
   */
  readonly value = model<T | readonly T[] | null>(null);
  readonly options = input<readonly T[]>([]);
  /** Allow selecting several options; `value` is then an array. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Accessible name when the listbox isn't in an `lg-form-field`. */
  readonly label = input('');
  /** Main text of an option. */
  readonly displayWith = input<(option: T) => string>(String);
  /** Optional second line of an option. */
  readonly describeWith = input<((option: T) => string) | null>(null);
  /** Groups consecutive options under a heading; return `null` for options outside any group. */
  readonly groupBy = input<((option: T) => string | null) | null>(null);
  /** Options that can be focused but not selected. */
  readonly disableWith = input<((option: T) => boolean) | null>(null);
  /** Compares options with the value; defaults to identity. */
  readonly compareWith = input<(a: T, b: T) => boolean>(Object.is);

  readonly id = this.controlId('lg-listbox');
  protected readonly active = signal(-1);
  /** Where a Shift range starts: the option last selected or toggled. */
  private anchor = -1;
  private readonly typeahead = new LgTypeahead();

  private readonly selected = computed<readonly T[]>(() => {
    const value = this.value();
    if (value === null) return [];
    return this.multiple() ? (value as readonly T[]) : [value as T];
  });

  protected readonly groups = computed<readonly LgListboxGroup<T>[]>(() => {
    const groupBy = this.groupBy();
    const groups: { label: string | null; id: string; options: { option: T; index: number }[] }[] = [];
    this.options().forEach((option, index) => {
      const label = groupBy?.(option) ?? null;
      const last = groups.at(-1);
      if (last?.label === label) last.options.push({ option, index });
      else groups.push({ label, id: `${this.id}-group-${groups.length.toString()}`, options: [{ option, index }] });
    });
    return groups;
  });

  constructor() {
    super();
    afterRenderEffect(() => {
      const active = this.active();
      if (active >= 0)
        this.list()
          .nativeElement.querySelector(`#${CSS.escape(this.optionId(active))}`)
          ?.scrollIntoView({ block: 'nearest' });
    });
  }

  /** Moves focus to the listbox. */
  override focus(options?: FocusOptions): void {
    this.list().nativeElement.focus(options);
  }

  protected focusList(): void {
    if (!this.disabled()) this.focus();
  }

  protected display(option: T): string {
    return this.displayWith()(option);
  }

  protected describe(option: T): string {
    return this.describeWith()?.(option) ?? '';
  }

  protected isDisabled(option: T): boolean {
    return this.disableWith()?.(option) ?? false;
  }

  protected optionId(index: number): string {
    return `${this.id}-option-${index.toString()}`;
  }

  protected isSelected(index: number): boolean {
    const option = this.options()[index];
    if (option === undefined) return false;
    const compare = this.compareWith();
    return this.selected().some((value) => compare(option, value));
  }

  /** On focus, start at the (first) selected option, or the first option. */
  protected onFocus(): void {
    if (this.active() >= 0 || this.options().length === 0) return;
    const first = this.options().findIndex((_, index) => this.isSelected(index));
    this.active.set(Math.max(first, 0));
  }

  protected onClick(index: number, event: MouseEvent): void {
    if (this.disabled()) return;
    this.active.set(index);
    if (!this.multiple()) this.selectOnly(index);
    else if (event.shiftKey) this.selectRange(this.anchor < 0 ? index : this.anchor, index);
    else this.toggle(index);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.options().length;
    if (count === 0 || this.disabled()) return;
    const key = event.key;
    const multiple = this.multiple();
    const mod = event.ctrlKey || event.metaKey;
    const current = Math.max(this.active(), 0);
    let next: number | null = null;

    if (key === 'ArrowDown') next = Math.min(current + 1, count - 1);
    else if (key === 'ArrowUp') next = Math.max(current - 1, 0);
    else if (key === 'Home') next = 0;
    else if (key === 'End') next = count - 1;

    if (next !== null) {
      event.preventDefault();
      if (multiple && event.shiftKey && mod && (key === 'Home' || key === 'End')) {
        this.selectRange(current, next, true);
      } else if (multiple && event.shiftKey && (key === 'ArrowDown' || key === 'ArrowUp')) {
        if (next !== current) this.toggle(next);
      } else if (!multiple) {
        this.selectOnly(next);
      }
      this.active.set(next);
      return;
    }

    if (multiple && mod && key.toLowerCase() === 'a') {
      event.preventDefault();
      const all = this.options().filter((option) => !this.isDisabled(option));
      this.value.set(this.selected().length === all.length ? [] : all);
      return;
    }
    if (key === ' ' && !this.typeahead.typing) {
      event.preventDefault();
      if (!multiple) this.selectOnly(current);
      else if (event.shiftKey) this.selectRange(this.anchor < 0 ? current : this.anchor, current);
      else this.toggle(current);
      this.active.set(current);
      return;
    }

    const labels = this.options().map((option) => this.display(option));
    const match = this.typeahead.match(event, labels, current);
    if (match === null) return;
    event.preventDefault();
    if (match < 0) return;
    this.active.set(match);
    if (!multiple) this.selectOnly(match);
  }

  private selectOnly(index: number): void {
    const option = this.options()[index];
    if (option === undefined || this.isDisabled(option)) return;
    this.anchor = index;
    this.value.set(option);
  }

  private toggle(index: number): void {
    const option = this.options()[index];
    if (option === undefined || this.isDisabled(option)) return;
    this.anchor = index;
    const selected = !this.isSelected(index);
    this.setSelection((i) => (i === index ? selected : this.isSelected(i)));
  }

  /** Selects the options from `from` to `to`; `keep` adds them to the current selection. */
  private selectRange(from: number, to: number, keep = false): void {
    const [start, end] = from <= to ? [from, to] : [to, from];
    this.setSelection((i) => (i >= start && i <= end) || (keep && this.isSelected(i)));
  }

  private setSelection(selected: (index: number) => boolean): void {
    this.value.set(this.options().filter((option, index) => selected(index) && !this.isDisabled(option)));
  }
}
