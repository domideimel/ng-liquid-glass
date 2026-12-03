import { afterNextRender, computed, contentChildren, DestroyRef, Directive, ElementRef, inject, input, model } from '@angular/core';

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not(td):not(th)';
const PAGE = 5;

/** A row of a `table[lgDataGrid]` that can be selected; `value` identifies it in the grid's `selection`. */
@Directive({
  selector: 'tr[lgDataGridRow]',
  host: {
    class: 'aria-selected:bg-lg-surface-muted aria-selected:lg-forced-selected',
    '[attr.aria-selected]': "grid.rowSelection() === 'none' ? null : grid.isSelected(value())",
  },
})
export class LgDataGridRow<T = unknown> {
  protected readonly grid = inject(LgDataGrid);
  readonly element = inject<ElementRef<HTMLTableRowElement>>(ElementRef).nativeElement;
  /** What the row stands for in the grid's `selection`. */
  readonly value = input.required<T>();
}

/**
 * Turns a native table into an interactive grid (WAI-ARIA grid): one Tab stop, then the arrow keys move
 * between cells, Home/End to the ends of the row, Ctrl+Home/End to the first or last cell, Page Up/Down by
 * five rows. Enter or F2 moves into a cell's control (input, button, link), Escape or F2 back to the cell.
 * With `rowSelection`, Space selects the focused row (Shift+Space: a range, Ctrl/⌘+A: all), as does a click.
 * Use it with `lgTable` and `lgSortHeader`; mark selectable rows with `tr[lgDataGridRow][value]`.
 *
 * @example
 * <table lgTable lgDataGrid aria-label="Orders" rowSelection="multiple" [(selection)]="picked">
 *   <thead><tr><th>Order</th><th>Total</th></tr></thead>
 *   <tbody>
 *     @for (order of orders; track order.id) {
 *       <tr lgDataGridRow [value]="order"><td>{{ order.id }}</td><td>{{ order.total }}</td></tr>
 *     }
 *   </tbody>
 * </table>
 */
@Directive({
  selector: 'table[lgDataGrid]',
  host: {
    role: 'grid',
    // A marker for test harnesses: other grids (e.g. lg-calendar) use role="grid" too.
    'data-lg-data-grid': '',
    class: '[&_td]:lg-focus-ring [&_th]:lg-focus-ring [&_td:focus-visible]:-outline-offset-3 [&_th:focus-visible]:-outline-offset-3',
    '[attr.aria-multiselectable]': "rowSelection() === 'multiple' || null",
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusIn($event)',
    '(click)': 'onClick($event)',
  },
})
export class LgDataGrid<T = unknown> {
  private readonly table = inject<ElementRef<HTMLTableElement>>(ElementRef).nativeElement;
  private readonly rows = contentChildren<LgDataGridRow<T>>(LgDataGridRow, { descendants: true });

  /** `none` (default), `single` or `multiple` rows can be selected. */
  readonly rowSelection = input<'none' | 'single' | 'multiple'>('none');
  /** The selected rows' values. */
  readonly selection = model<readonly T[]>([]);

  private row = 0;
  private column = 0;
  /** Where a Shift range starts: the row last selected. */
  private anchor: T | null = null;

  readonly selectedSet = computed(() => new Set(this.selection()));

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Rows come and go (sorting, filtering): keep one Tab stop and the controls out of the Tab order.
    afterNextRender(() => {
      this.sync();
      const observer = new MutationObserver(() => {
        this.sync();
      });
      observer.observe(this.table, { childList: true, subtree: true });
      destroyRef.onDestroy(() => {
        observer.disconnect();
      });
    });
  }

  isSelected(value: unknown): boolean {
    return this.selectedSet().has(value as T);
  }

  protected onFocusIn(event: FocusEvent): void {
    const cell = this.cellOf(event.target);
    if (!cell) return;
    const position = this.positionOf(cell);
    if (position) [this.row, this.column] = position;
    this.sync();
  }

  protected onClick(event: MouseEvent): void {
    if (this.rowSelection() === 'none' || this.widgetOf(event.target)) return;
    const row = this.dataRowOf(event.target);
    if (row) this.select(row, event.shiftKey);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    const cell = this.cellOf(target);
    if (!cell) return;
    // Inside a cell's control: only Escape and F2 belong to the grid.
    if (target !== cell) {
      if (event.key === 'Escape' || event.key === 'F2') {
        event.preventDefault();
        cell.focus();
      }
      return;
    }
    const rows = this.table.rows;
    const rtl = getComputedStyle(this.table).direction === 'rtl';
    const mod = event.ctrlKey || event.metaKey;
    let [row, column] = [this.row, this.column];
    switch (event.key) {
      case 'ArrowRight':
        column += rtl ? -1 : 1;
        break;
      case 'ArrowLeft':
        column += rtl ? 1 : -1;
        break;
      case 'ArrowDown':
        row += 1;
        break;
      case 'ArrowUp':
        row -= 1;
        break;
      case 'PageDown':
        row += PAGE;
        break;
      case 'PageUp':
        row -= PAGE;
        break;
      case 'Home':
        column = 0;
        if (mod) row = 0;
        break;
      case 'End':
        column = Number.MAX_SAFE_INTEGER;
        if (mod) row = rows.length - 1;
        break;
      case 'Enter':
      case 'F2': {
        const widget = cell.querySelector<HTMLElement>(FOCUSABLE);
        if (widget) {
          event.preventDefault();
          widget.focus();
        }
        return;
      }
      case ' ': {
        const dataRow = this.dataRowOf(cell);
        if (this.rowSelection() === 'none' || !dataRow) return;
        event.preventDefault();
        this.select(dataRow, event.shiftKey);
        return;
      }
      case 'a':
      case 'A':
        if (!mod || this.rowSelection() !== 'multiple') return;
        event.preventDefault();
        this.selection.set(this.selection().length === this.rows().length ? [] : this.rows().map((r) => r.value()));
        return;
      default:
        return;
    }
    event.preventDefault();
    row = Math.min(Math.max(row, 0), rows.length - 1);
    const cells = rows[row]?.cells;
    if (!cells) return;
    column = Math.min(Math.max(column, 0), cells.length - 1);
    [this.row, this.column] = [row, column];
    this.sync();
    cells[column]?.focus();
  }

  /** Selects a row: alone (single), toggled, or as a range from the last selected row (Shift). */
  private select(row: LgDataGridRow<T>, range: boolean): void {
    const value = row.value();
    if (this.rowSelection() === 'single') {
      this.selection.set([value]);
    } else if (range && this.anchor !== null) {
      const values = this.rows().map((r) => r.value());
      const [from, to] = [values.indexOf(this.anchor), values.indexOf(value)].sort((a, b) => a - b);
      this.selection.set(values.slice(Math.max(from ?? 0, 0), (to ?? 0) + 1));
      return;
    } else {
      this.selection.set(this.isSelected(value) ? this.selection().filter((v) => v !== value) : [...this.selection(), value]);
    }
    this.anchor = value;
  }

  /** One Tab stop: the active cell; controls inside cells are reached with Enter/F2. */
  private sync(): void {
    const rows = this.table.rows;
    if (rows.length === 0) return;
    this.row = Math.min(this.row, rows.length - 1);
    for (let r = 0; r < rows.length; r++) {
      const cells = rows[r]?.cells ?? [];
      for (let c = 0; c < cells.length; c++) {
        const cell = cells[c];
        if (!cell) continue;
        if (cell.tagName === 'TD' && !cell.hasAttribute('role')) cell.setAttribute('role', 'gridcell');
        cell.tabIndex = r === this.row && c === Math.min(this.column, cells.length - 1) ? 0 : -1;
        for (const widget of cell.querySelectorAll<HTMLElement>(FOCUSABLE)) widget.tabIndex = -1;
      }
    }
  }

  private cellOf(target: EventTarget | null): HTMLTableCellElement | null {
    const cell = target instanceof Element ? target.closest('td, th') : null;
    return cell instanceof HTMLTableCellElement && this.table.contains(cell) ? cell : null;
  }

  private widgetOf(target: EventTarget | null): Element | null {
    const cell = this.cellOf(target);
    return cell && target instanceof Element && target !== cell ? target.closest(FOCUSABLE) : null;
  }

  private dataRowOf(target: EventTarget | null): LgDataGridRow<T> | undefined {
    const tr = target instanceof Element ? target.closest('tr') : null;
    return this.rows().find((row) => row.element === tr);
  }

  private positionOf(cell: HTMLTableCellElement): [number, number] | null {
    const row = cell.parentElement;
    return row instanceof HTMLTableRowElement ? [row.rowIndex, cell.cellIndex] : null;
  }
}
