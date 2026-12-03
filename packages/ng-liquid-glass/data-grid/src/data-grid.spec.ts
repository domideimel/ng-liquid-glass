import { computed, signal } from '@angular/core';
import { lgSortRows, LgSortHeader, LgTable, type LgSort } from '@domideimel/ng-liquid-glass/table';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../../test/a11y';
import { LgDataGrid, LgDataGridRow } from './data-grid';

interface Order {
  readonly id: string;
  readonly total: string;
}

const orders: readonly Order[] = Array.from({ length: 8 }, (_, i) => ({ id: `A-${String(i + 1)}`, total: `${String((i + 1) * 10)} €` }));

async function renderGrid(attributes = '', dir = 'ltr') {
  const selection = signal<readonly Order[]>([]);
  const view = await render(
    `
      <button type="button">Before</button>
      <div dir="${dir}">
        <table lgDataGrid aria-label="Orders" [(selection)]="selection" ${attributes}>
          <thead><tr><th>Order</th><th>Total</th><th>Note</th></tr></thead>
          <tbody>
            @for (order of orders; track order.id) {
              <tr lgDataGridRow [value]="order">
                <td>{{ order.id }}</td>
                <td>{{ order.total }}</td>
                <td><input [attr.aria-label]="'Note for ' + order.id" /></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <button type="button">After</button>
    `,
    { imports: [LgDataGrid, LgDataGridRow], componentProperties: { orders, selection } },
  );
  await view.fixture.whenStable();
  const grid = screen.getByRole('grid', { name: 'Orders' });
  const cell = (name: string) => within(grid).getByRole('gridcell', { name });
  const header = (name: string) => within(grid).getByRole('columnheader', { name });
  return { ...view, selection, grid, cell, header };
}

describe('LgDataGrid', () => {
  it('is a grid with one Tab stop; controls in cells are left out of the Tab order', async () => {
    const user = userEvent.setup();
    const { header } = await renderGrid();
    expect(header('Order')).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('textbox', { name: 'Note for A-1' })).toHaveAttribute('tabindex', '-1');
    screen.getByRole('button', { name: 'Before' }).focus();
    await user.tab();
    expect(header('Order')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    await expectNoA11yViolations();
  });

  it('moves between cells with arrows, Home/End, Ctrl+Home/End and Page Up/Down', async () => {
    const user = userEvent.setup();
    const { header, cell } = await renderGrid();
    header('Order').focus();
    await user.keyboard('{ArrowDown}');
    expect(cell('A-1')).toHaveFocus();
    expect(cell('A-1')).toHaveAttribute('tabindex', '0');
    expect(header('Order')).toHaveAttribute('tabindex', '-1');
    await user.keyboard('{ArrowRight}');
    expect(cell('10 €')).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('textbox', { name: 'Note for A-1' }).closest('td')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(cell('A-1')).toHaveFocus();
    await user.keyboard('{PageDown}');
    expect(cell('A-6')).toHaveFocus();
    await user.keyboard('{PageDown}{ArrowDown}');
    expect(cell('A-8')).toHaveFocus();
    await user.keyboard('{PageUp}');
    expect(cell('A-3')).toHaveFocus();
    await user.keyboard('{Control>}{End}{/Control}');
    expect(screen.getByRole('textbox', { name: 'Note for A-8' }).closest('td')).toHaveFocus();
    await user.keyboard('{Control>}{Home}{/Control}{ArrowUp}{ArrowLeft}');
    expect(header('Order')).toHaveFocus();
    await user.keyboard('x');
    expect(header('Order')).toHaveFocus();
  });

  it('mirrors left and right in right-to-left layouts', async () => {
    const user = userEvent.setup();
    const { cell } = await renderGrid('', 'rtl');
    cell('A-1').focus();
    await user.keyboard('{ArrowLeft}');
    expect(cell('10 €')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(cell('A-1')).toHaveFocus();
  });

  it('enters a cell control with Enter or F2 and leaves it with Escape or F2', async () => {
    const user = userEvent.setup();
    const { cell } = await renderGrid();
    const noteCell = screen.getByRole('textbox', { name: 'Note for A-2' }).closest('td')!;
    noteCell.focus();
    await user.keyboard('{Enter}');
    const note = screen.getByRole('textbox', { name: 'Note for A-2' });
    expect(note).toHaveFocus();
    // Keys type into the control instead of moving.
    await user.keyboard('fragile{ArrowLeft}');
    expect(note).toHaveValue('fragile');
    expect(note).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(noteCell).toHaveFocus();
    await user.keyboard('{F2}');
    expect(note).toHaveFocus();
    await user.keyboard('{F2}');
    expect(noteCell).toHaveFocus();
    // A cell without a control stays put.
    cell('A-2').focus();
    await user.keyboard('{Enter}');
    expect(cell('A-2')).toHaveFocus();
    // Clicking into a control moves the grid's position there.
    await user.click(screen.getByRole('textbox', { name: 'Note for A-5' }));
    await user.keyboard('{Escape}{ArrowLeft}');
    expect(cell('50 €')).toHaveFocus();
  });

  it('has no row selection unless asked', async () => {
    const user = userEvent.setup();
    const { grid, cell, selection } = await renderGrid();
    expect(grid).not.toHaveAttribute('aria-multiselectable');
    expect(cell('A-1').closest('tr')).not.toHaveAttribute('aria-selected');
    cell('A-1').focus();
    await user.keyboard(' {Control>}a{/Control}');
    await user.click(cell('A-2'));
    expect(selection()).toEqual([]);
  });

  it('selects rows with Space, Shift+Space, Ctrl+A and clicks', async () => {
    const user = userEvent.setup();
    const { grid, cell, selection, fixture } = await renderGrid('rowSelection="multiple"');
    expect(grid).toHaveAttribute('aria-multiselectable', 'true');
    const row = (id: string) => cell(id).closest('tr')!;
    expect(row('A-1')).toHaveAttribute('aria-selected', 'false');
    cell('A-2').focus();
    await user.keyboard(' ');
    await fixture.whenStable();
    expect(selection().map((o) => o.id)).toEqual(['A-2']);
    expect(row('A-2')).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowDown}{ArrowDown}{Shift>} {/Shift}');
    expect(selection().map((o) => o.id)).toEqual(['A-2', 'A-3', 'A-4']);
    await user.keyboard(' ');
    expect(selection().map((o) => o.id)).toEqual(['A-2', 'A-3']);
    await user.keyboard('{Control>}a{/Control}');
    expect(selection()).toHaveLength(8);
    await user.keyboard('{Control>}a{/Control}');
    expect(selection()).toEqual([]);
    await user.click(cell('A-6'));
    expect(selection().map((o) => o.id)).toEqual(['A-6']);
    // A click into a control doesn't change the selection; a header row isn't selectable.
    await user.click(screen.getByRole('textbox', { name: 'Note for A-7' }));
    expect(selection().map((o) => o.id)).toEqual(['A-6']);
    within(grid).getByRole('columnheader', { name: 'Total' }).focus();
    await user.keyboard(' ');
    expect(selection().map((o) => o.id)).toEqual(['A-6']);
    await expectNoA11yViolations();
  });

  it('selects one row at a time with single selection', async () => {
    const user = userEvent.setup();
    const { grid, cell, selection } = await renderGrid('rowSelection="single"');
    expect(grid).not.toHaveAttribute('aria-multiselectable');
    await user.click(cell('A-1'));
    await user.click(cell('A-3'));
    expect(selection().map((o) => o.id)).toEqual(['A-3']);
    cell('A-3').focus();
    await user.keyboard('{Control>}a{/Control}');
    expect(selection().map((o) => o.id)).toEqual(['A-3']);
  });

  it('keeps sort headers working: Enter reaches the sort button, and re-sorted rows stay in order', async () => {
    const user = userEvent.setup();
    const sort = signal<LgSort | null>(null);
    const rows = computed(() => lgSortRows(orders, sort()));
    const { fixture } = await render(
      `
        <table lgTable lgDataGrid aria-label="Orders" [(sort)]="sort">
          <thead><tr><th lgSortHeader="id">Order</th><th>Total</th></tr></thead>
          <tbody>
            @for (order of rows(); track order.id) {
              <tr><td>{{ order.id }}</td><td>{{ order.total }}</td></tr>
            }
          </tbody>
        </table>
      `,
      { imports: [LgDataGrid, LgSortHeader, LgTable], componentProperties: { sort, rows } },
    );
    await fixture.whenStable();
    const header = screen.getByRole('columnheader', { name: /Order/ });
    const sortButton = within(header).getByRole('button');
    expect(sortButton).toHaveAttribute('tabindex', '-1');
    header.focus();
    await user.keyboard('{Enter}');
    expect(sortButton).toHaveFocus();
    await user.keyboard('{Enter}');
    await fixture.whenStable();
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    await user.keyboard('{Enter}');
    await fixture.whenStable();
    expect(header).toHaveAttribute('aria-sort', 'descending');
    // Re-rendered rows get the grid's tabindex again.
    await expect.poll(() => screen.getByRole('gridcell', { name: 'A-8' }).getAttribute('tabindex')).toBe('-1');
    await user.keyboard('{Escape}{ArrowDown}');
    expect(screen.getByRole('gridcell', { name: 'A-8' })).toHaveFocus();
  });
});
