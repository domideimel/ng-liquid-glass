import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { LgFormField, LgLabel } from '@domideimel/ng-liquid-glass/forms';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../../test/a11y';
import { LgListbox } from './listbox';

interface Fruit {
  readonly name: string;
  readonly kind: string;
  readonly soldOut?: boolean;
}

const fruits: readonly Fruit[] = [
  { name: 'Apple', kind: 'Pome' },
  { name: 'Pear', kind: 'Pome' },
  { name: 'Quince', kind: 'Pome', soldOut: true },
  { name: 'Cherry', kind: 'Stone fruit' },
  { name: 'Plum', kind: 'Stone fruit' },
];
const byName = (fruit: Fruit) => fruit.name;
const byKind = (fruit: Fruit) => fruit.kind;
const soldOut = (fruit: Fruit) => fruit.soldOut === true;

const names = (value: unknown) => (value as readonly Fruit[]).map((fruit) => fruit.name);

async function renderListbox(template: string, value: unknown = null) {
  const model = signal<unknown>(value);
  const result = await render(template, {
    imports: [LgListbox],
    componentProperties: { fruits, byName, byKind, soldOut, model },
  });
  const listbox = screen.getByRole('listbox');
  return { ...result, model, listbox, option: (name: string) => screen.getByRole('option', { name }) };
}

describe('LgListbox (single)', () => {
  it('is a named, focusable listbox whose selection follows focus', async () => {
    const user = userEvent.setup();
    const { listbox, model, option } = await renderListbox(
      `<lg-listbox label="Fruit" [options]="fruits" [displayWith]="byName" [(value)]="model" />`,
    );
    expect(listbox).toHaveAccessibleName('Fruit');
    expect(listbox).not.toHaveAttribute('aria-multiselectable');
    expect(screen.getAllByRole('option')).toHaveLength(5);

    await user.tab();
    expect(listbox).toHaveFocus();
    expect(listbox).toHaveAttribute('aria-activedescendant', option('Apple').id);
    expect(option('Apple')).toHaveAttribute('aria-selected', 'false');

    await user.keyboard('{ArrowDown}');
    expect(listbox).toHaveAttribute('aria-activedescendant', option('Pear').id);
    expect(option('Pear')).toHaveAttribute('aria-selected', 'true');
    expect(model()).toBe(fruits[1]);

    await user.keyboard('{End}');
    expect(model()).toBe(fruits[4]);
    await user.keyboard('{Home}');
    expect(model()).toBe(fruits[0]);
    await user.keyboard('{ArrowUp}');
    expect(model()).toBe(fruits[0]);

    await user.keyboard('c');
    expect(model()).toBe(fruits[3]);
    await expectNoA11yViolations();
  });

  it('starts at the selected option, selects on click and with Space', async () => {
    const user = userEvent.setup();
    const { listbox, model, option } = await renderListbox(
      `<lg-listbox label="Fruit" [options]="fruits" [displayWith]="byName" [(value)]="model" />`,
      fruits[3],
    );
    await user.tab();
    expect(listbox).toHaveAttribute('aria-activedescendant', option('Cherry').id);
    await user.click(option('Plum'));
    expect(model()).toBe(fruits[4]);
    expect(listbox).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    model.set(null);
    await user.keyboard(' ');
    expect(model()).toBe(fruits[3]);
  });

  it('lets disabled options be focused but not selected', async () => {
    const user = userEvent.setup();
    const { model, option } = await renderListbox(
      `<lg-listbox label="Fruit" [options]="fruits" [displayWith]="byName" [disableWith]="soldOut" [(value)]="model" />`,
      fruits[1],
    );
    expect(option('Quince')).toHaveAttribute('aria-disabled', 'true');
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-activedescendant', option('Quince').id);
    expect(model()).toBe(fruits[1]);
    await user.click(option('Quince'));
    expect(model()).toBe(fruits[1]);
  });

  it('groups options under named groups', async () => {
    await renderListbox(`<lg-listbox label="Fruit" [options]="fruits" [displayWith]="byName" [groupBy]="byKind" [(value)]="model" />`);
    const pome = screen.getByRole('group', { name: 'Pome' });
    expect(
      within(pome)
        .getAllByRole('option')
        .map((o) => o.textContent.trim()),
    ).toEqual(['Apple', 'Pear', 'Quince']);
    expect(within(screen.getByRole('group', { name: 'Stone fruit' })).getAllByRole('option')).toHaveLength(2);
    await expectNoA11yViolations();
  });

  it('shows a description and compares with compareWith', async () => {
    const describe = (fruit: Fruit) => `${fruit.kind} family`;
    const sameName = (a: Fruit, b: Fruit) => a.name === b.name;
    const model = signal<unknown>({ name: 'Plum', kind: 'Stone fruit' });
    await render(
      `<lg-listbox label="Fruit" [options]="fruits" [displayWith]="byName" [describeWith]="describe" [compareWith]="sameName" [(value)]="model" />`,
      { imports: [LgListbox], componentProperties: { fruits, byName, describe, sameName, model } },
    );
    expect(screen.getByRole('option', { name: 'Plum Stone fruit family' })).toHaveAttribute('aria-selected', 'true');
  });

  it('does nothing while disabled', async () => {
    const user = userEvent.setup();
    const { listbox, model, option } = await renderListbox(
      `<lg-listbox label="Fruit" disabled [options]="fruits" [displayWith]="byName" [(value)]="model" />`,
    );
    expect(listbox).toHaveAttribute('aria-disabled', 'true');
    expect(listbox).toHaveAttribute('tabindex', '-1');
    await user.click(option('Pear'));
    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(model()).toBeNull();
    expect(listbox).not.toHaveFocus();
  });

  it('does nothing without options', async () => {
    const user = userEvent.setup();
    await render(`<lg-listbox label="Empty" />`, { imports: [LgListbox] });
    const empty = screen.getByRole('listbox', { name: 'Empty' });
    empty.focus();
    await user.keyboard('{ArrowDown}');
    expect(empty).not.toHaveAttribute('aria-activedescendant');
  });
});

describe('LgListbox (multiple)', () => {
  const template = `<lg-listbox label="Fruit" multiple [options]="fruits" [displayWith]="byName" [disableWith]="soldOut" [(value)]="model" />`;

  it('toggles with Space and click, and moves without selecting', async () => {
    const user = userEvent.setup();
    const { listbox, model, option } = await renderListbox(template, []);
    expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
    await user.tab();
    await user.keyboard(' ');
    expect(names(model())).toEqual(['Apple']);
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown} ');
    expect(names(model())).toEqual(['Apple', 'Cherry']);
    await user.keyboard(' ');
    expect(names(model())).toEqual(['Apple']);
    await user.click(option('Plum'));
    expect(names(model())).toEqual(['Apple', 'Plum']);
    expect(option('Plum')).toHaveAttribute('aria-selected', 'true');
    expect(option('Pear')).toHaveAttribute('aria-selected', 'false');
    await expectNoA11yViolations();
  });

  it('extends the selection with Shift+arrows, Shift+Space and Shift+click, skipping disabled options', async () => {
    const user = userEvent.setup();
    const { model, option } = await renderListbox(template, []);
    await user.tab();
    await user.keyboard(' {Shift>}{ArrowDown}{/Shift}');
    expect(names(model())).toEqual(['Apple', 'Pear']);

    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Shift>} {/Shift}');
    expect(names(model())).toEqual(['Pear', 'Cherry', 'Plum']);

    await user.click(option('Apple'));
    await user.keyboard('{Shift>}');
    await user.click(option('Cherry'));
    await user.keyboard('{/Shift}');
    expect(names(model())).toEqual(['Apple', 'Pear', 'Cherry']);
  });

  it('selects all or none with Ctrl+A and to the ends with Ctrl+Shift+Home/End', async () => {
    const user = userEvent.setup();
    const { model } = await renderListbox(template, []);
    await user.tab();
    await user.keyboard('{Control>}a{/Control}');
    expect(names(model())).toEqual(['Apple', 'Pear', 'Cherry', 'Plum']);
    await user.keyboard('{Control>}a{/Control}');
    expect(names(model())).toEqual([]);

    await user.keyboard('{ArrowDown}{Control>}{Shift>}{End}{/Shift}{/Control}');
    expect(names(model())).toEqual(['Pear', 'Cherry', 'Plum']);
    model.set([]);
    await user.keyboard('{Control>}{Shift>}{Home}{/Shift}{/Control}');
    expect(names(model())).toEqual(['Apple', 'Pear', 'Cherry', 'Plum']);
  });

  it('moves with type-ahead without selecting', async () => {
    const user = userEvent.setup();
    const { listbox, model, option } = await renderListbox(template, []);
    await user.tab();
    await user.keyboard('pl');
    expect(listbox).toHaveAttribute('aria-activedescendant', option('Plum').id);
    expect(names(model())).toEqual([]);
    await user.keyboard('x');
    expect(listbox).toHaveAttribute('aria-activedescendant', option('Plum').id);
  });
});

@Component({
  imports: [FormField, LgFormField, LgLabel, LgListbox],
  template: `
    <lg-form-field>
      <label lgLabel>Favourite fruit</label>
      <lg-listbox [options]="fruits" [displayWith]="byName" [formField]="order.fruit" />
    </lg-form-field>
  `,
})
class Order {
  protected readonly fruits = fruits;
  protected readonly byName = byName;
  readonly model = signal<{ fruit: Fruit | null }>({ fruit: null });
  readonly order = form(this.model, (path) => {
    required(path.fruit, { message: 'Pick a fruit' });
  });
}

describe('LgListbox in a form', () => {
  it('is labelled by lg-form-field, binds to Signal Forms and shows errors once touched', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Order);
    const listbox = screen.getByRole('listbox', { name: /Favourite fruit/ });
    expect(listbox).toHaveAttribute('aria-required', 'true');
    expect(listbox).not.toHaveAttribute('aria-invalid');

    await user.tab();
    await user.tab();
    await fixture.whenStable();
    expect(listbox).toHaveAttribute('aria-invalid', 'true');
    expect(listbox).toHaveAccessibleDescription(/Pick a fruit/);

    await user.click(screen.getByRole('option', { name: 'Cherry' }));
    await fixture.whenStable();
    expect(fixture.componentInstance.model().fruit).toBe(fruits[3]);
    expect(listbox).not.toHaveAttribute('aria-invalid');
    await expectNoA11yViolations();
  });
});
