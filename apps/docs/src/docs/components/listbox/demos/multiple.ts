import { Component, signal } from '@angular/core';
import { LgListbox } from '@domideimel/ng-liquid-glass/listbox';

interface Topping {
  name: string;
  kind: string;
  available: boolean;
}

@Component({
  selector: 'docs-listbox-multiple-demo',
  imports: [LgListbox],
  template: `
    <lg-listbox
      class="max-w-sm"
      label="Toppings"
      multiple
      [options]="toppings"
      [displayWith]="name"
      [groupBy]="kind"
      [disableWith]="unavailable"
      [(value)]="chosen"
    />
    <p class="mt-3 mb-0">{{ summary() }}</p>
  `,
})
export class ListboxMultipleDemo {
  protected readonly toppings: Topping[] = [
    { name: 'Mozzarella', kind: 'Cheese', available: true },
    { name: 'Gorgonzola', kind: 'Cheese', available: true },
    { name: 'Parmesan', kind: 'Cheese', available: false },
    { name: 'Mushrooms', kind: 'Vegetables', available: true },
    { name: 'Peppers', kind: 'Vegetables', available: true },
    { name: 'Olives', kind: 'Vegetables', available: true },
    { name: 'Basil', kind: 'Herbs', available: true },
  ];
  protected readonly name = (topping: Topping): string => topping.name;
  protected readonly kind = (topping: Topping): string => topping.kind;
  protected readonly unavailable = (topping: Topping): boolean => !topping.available;
  protected readonly chosen = signal<Topping | readonly Topping[] | null>([]);
  protected summary(): string {
    const chosen = (this.chosen() ?? []) as readonly Topping[];
    return chosen.length === 0 ? 'No toppings chosen.' : `Chosen: ${chosen.map((topping) => topping.name).join(', ')}`;
  }
}
