import { Component, computed, signal } from '@angular/core';
import { LgButton } from '@domideimel/ng-liquid-glass/button';
import { LgDataGrid, LgDataGridRow } from '@domideimel/ng-liquid-glass/data-grid';
import { lgSortRows, LgSortHeader, LgTable, LgTableScroll, type LgSort } from '@domideimel/ng-liquid-glass/table';

interface Order {
  id: string;
  customer: string;
  total: number;
}

@Component({
  selector: 'docs-data-grid-demo',
  imports: [LgButton, LgDataGrid, LgDataGridRow, LgSortHeader, LgTable, LgTableScroll],
  template: `
    <div lgTableScroll aria-label="Orders">
      <table lgTable lgDataGrid aria-label="Orders" rowSelection="multiple" [(sort)]="sort" [(selection)]="selected">
        <thead>
          <tr>
            <th lgSortHeader="id">Order</th>
            <th lgSortHeader="customer">Customer</th>
            <th lgSortHeader="total">Total</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          @for (order of rows(); track order.id) {
            <tr lgDataGridRow [value]="order">
              <td>{{ order.id }}</td>
              <td>{{ order.customer }}</td>
              <td>{{ order.total }} €</td>
              <td>
                <button lgButton variant="ghost" type="button" (click)="opened.set(order.id)">Open {{ order.id }}</button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    <p class="mt-3 mb-0">Selected: {{ selectedText() }}</p>
    <p class="mb-0">Last opened: {{ opened() ?? 'none' }}</p>
  `,
})
export class DataGridDemo {
  protected readonly sort = signal<LgSort | null>(null);
  protected readonly selected = signal<readonly Order[]>([]);
  protected readonly opened = signal<string | null>(null);
  private readonly orders: Order[] = [
    { id: 'A-1001', customer: 'Northwind', total: 120 },
    { id: 'A-1002', customer: 'Contoso', total: 89 },
    { id: 'A-1003', customer: 'Fabrikam', total: 340 },
    { id: 'A-1004', customer: 'Adventure Works', total: 56 },
    { id: 'A-1005', customer: 'Tailspin', total: 210 },
  ];
  protected readonly rows = computed(() => lgSortRows(this.orders, this.sort()));
  protected readonly selectedText = computed(
    () =>
      this.selected()
        .map((order) => order.id)
        .join(', ') || 'none',
  );
}
