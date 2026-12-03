import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { LgFormField, LgLabel } from '@domideimel/ng-liquid-glass/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { userEvent as nativeEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../test/a11y';
import { LgDateRangePicker } from './date-range-picker';
import type { LgDateRange } from './range-calendar';

async function renderPicker(value: LgDateRange | null = null, attributes = '') {
  const model = signal<LgDateRange | null>(value);
  const view = await render(`<lg-date-range-picker label="Stay" [(value)]="model" ${attributes} />`, {
    imports: [LgDateRangePicker],
    componentProperties: { model },
  });
  const start = screen.getByRole('textbox', { name: 'Start date' });
  const end = screen.getByRole('textbox', { name: 'End date' });
  return { ...view, model, start, end };
}

describe('LgDateRangePicker', () => {
  it('is a named group of two labelled fields and a calendar button', async () => {
    const { start, end } = await renderPicker(['2033-11-20', '2033-11-24']);
    expect(screen.getByRole('group', { name: 'Stay' })).toContainElement(start);
    expect(start).toHaveValue('11/20/2033');
    expect(end).toHaveValue('11/24/2033');
    expect(start).toHaveAccessibleDescription('Format: mm/dd/yyyy');
    expect(screen.getByRole('button', { name: 'Choose dates, 11/20/2033 – 11/24/2033' })).toHaveAttribute('aria-haspopup', 'dialog');
    await expectNoA11yViolations();
  });

  it('reads typed dates into a range, and marks text that is no date or an end before the start', async () => {
    const user = userEvent.setup();
    const { start, end, model, fixture } = await renderPicker();
    await user.type(start, '11/24/2033');
    await user.tab();
    await fixture.whenStable();
    // One field alone is no range yet, and what was typed stays.
    expect(model()).toBeNull();
    expect(start).toHaveValue('11/24/2033');
    await user.type(end, '11/20/33');
    await user.tab();
    await fixture.whenStable();
    // The end is before the start: marked, not swapped.
    expect(model()).toBeNull();
    expect(end).toHaveAttribute('aria-invalid', 'true');
    expect(end).toHaveAccessibleDescription('The end date is before the start date. Format: mm/dd/yyyy');
    expect(start).toHaveValue('11/24/2033');

    await user.clear(start);
    await user.type(start, '11/2/2033');
    await user.tab();
    await fixture.whenStable();
    expect(model()).toEqual(['2033-11-02', '2033-11-20']);
    expect(start).toHaveValue('11/02/2033');
    expect(end).toHaveValue('11/20/2033');
    expect(end).not.toHaveAttribute('aria-invalid');

    await user.clear(end);
    await user.type(end, 'later');
    await user.tab();
    await fixture.whenStable();
    expect(end).toHaveAttribute('aria-invalid', 'true');
    expect(start).not.toHaveAttribute('aria-invalid');
    expect(end).toHaveAccessibleDescription('Enter a date as mm/dd/yyyy. Format: mm/dd/yyyy');
    expect(model()).toEqual(['2033-11-02', '2033-11-20']);

    await user.clear(end);
    await user.tab();
    await fixture.whenStable();
    expect(model()).toBeNull();
    expect(end).not.toHaveAttribute('aria-invalid');
  });

  it('picks a range in the calendar and gives focus back to the button', async () => {
    const user = userEvent.setup();
    const { model, start, fixture } = await renderPicker(['2033-11-20', '2033-11-24']);
    const button = screen.getByRole('button', { name: /^Choose dates/ });
    await user.click(button);
    await fixture.whenStable();
    const dialog = await screen.findByRole('dialog', { name: 'Choose dates' });
    await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toBe('Sunday, November 20, 2033');
    await user.keyboard('{ArrowDown}{Enter}{ArrowRight}{ArrowRight}{Enter}');
    await fixture.whenStable();
    expect(model()).toEqual(['2033-11-27', '2033-11-29']);
    expect(start).toHaveValue('11/27/2033');
    await expect.poll(() => dialog.matches(':popover-open')).toBe(false);
    expect(button).toHaveFocus();

    await user.click(button);
    await screen.findByRole('dialog', { name: 'Choose dates' });
    await nativeEvent.keyboard('{Escape}');
    await expect.poll(() => dialog.matches(':popover-open')).toBe(false);
    expect(model()).toEqual(['2033-11-27', '2033-11-29']);
  });

  it('passes the bounds to the calendar', async () => {
    const user = userEvent.setup();
    const { fixture } = await renderPicker(['2033-11-20', '2033-11-24'], 'minDate="2033-11-15" maxDate="2033-11-30" firstDayOfWeek="1"');
    await user.click(screen.getByRole('button', { name: /^Choose dates/ }));
    await fixture.whenStable();
    expect(screen.getByRole('gridcell', { name: 'Monday, November 14, 2033' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getAllByRole('columnheader')[0]).toHaveAttribute('abbr', 'Monday');
  });

  it('can be disabled', async () => {
    const { start, end } = await renderPicker(null, 'disabled');
    expect(start).toBeDisabled();
    expect(end).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Choose dates' })).toBeDisabled();
  });
});

@Component({
  imports: [FormField, LgFormField, LgLabel, LgDateRangePicker],
  template: `
    <lg-form-field>
      <label lgLabel>Stay</label>
      <lg-date-range-picker [formField]="booking.stay" />
    </lg-form-field>
  `,
})
class Booking {
  readonly model = signal<{ stay: LgDateRange | null }>({ stay: null });
  readonly booking = form(this.model, (path) => {
    required(path.stay, { message: 'Choose your dates' });
  });
}

describe('LgDateRangePicker in a form', () => {
  it('is named by lg-form-field and binds to Signal Forms', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Booking);
    const group = screen.getByRole('group', { name: /Stay/ });
    const start = screen.getByRole('textbox', { name: /Start date/ });
    expect(group).toContainElement(start);
    expect(start).toHaveAttribute('aria-required', 'true');
    await user.click(start);
    await user.tab();
    await fixture.whenStable();
    expect(start).toHaveAttribute('aria-invalid', 'true');
    expect(start).toHaveAccessibleDescription(/Choose your dates/);

    await user.type(start, '11/20/2033');
    await user.type(screen.getByRole('textbox', { name: /End date/ }), '11/24/2033');
    await user.tab();
    await fixture.whenStable();
    expect(fixture.componentInstance.model().stay).toEqual(['2033-11-20', '2033-11-24']);
    await expectNoA11yViolations();
  });
});
