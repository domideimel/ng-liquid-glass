import { Component, LOCALE_ID, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { LG_I18N_DE, provideLgI18n } from '@domideimel/ng-liquid-glass';
import { LgFormField, LgLabel } from '@domideimel/ng-liquid-glass/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { userEvent as nativeEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../test/a11y';
import { LgDatePicker } from './date-picker';

async function renderPicker(value: string | null = null, attributes = '', locale = 'en-US') {
  const model = signal<string | null>(value);
  const view = await render(`<label for="when">Arrival</label><lg-date-picker id="when" [(value)]="model" ${attributes} />`, {
    imports: [LgDatePicker],
    providers: [{ provide: LOCALE_ID, useValue: locale }, ...(locale.startsWith('de') ? [provideLgI18n(LG_I18N_DE)] : [])],
    componentProperties: { model },
  });
  const field = screen.getByRole('textbox', { name: 'Arrival' });
  return { ...view, model, field };
}

describe('LgDatePicker', () => {
  it('shows the value in the locale format and explains the format', async () => {
    const { field } = await renderPicker('2033-11-02');
    expect(field).toHaveValue('11/02/2033');
    expect(field).toHaveAttribute('placeholder', 'mm/dd/yyyy');
    expect(field).toHaveAccessibleDescription('Format: mm/dd/yyyy');
    expect(screen.getByRole('button', { name: 'Choose date, 11/02/2033' })).toHaveAttribute('aria-haspopup', 'dialog');
    await expectNoA11yViolations();
  });

  it('reads a typed date when the user leaves the field, and marks text that is no date', async () => {
    const user = userEvent.setup();
    const { field, model, fixture } = await renderPicker(null, '', 'de-DE');
    expect(field).toHaveAttribute('placeholder', 'TT.MM.JJJJ');
    await user.type(field, '2.11.33');
    await user.tab();
    await fixture.whenStable();
    expect(model()).toBe('2033-11-02');
    expect(field).toHaveValue('02.11.2033');

    await user.clear(field);
    await user.type(field, '31.02.2033');
    await user.tab();
    await fixture.whenStable();
    expect(model()).toBe('2033-11-02');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription('Geben Sie ein Datum als TT.MM.JJJJ ein. Format: TT.MM.JJJJ');

    await user.clear(field);
    await user.tab();
    await fixture.whenStable();
    expect(model()).toBeNull();
    expect(field).not.toHaveAttribute('aria-invalid');
  });

  it('opens a calendar on the selected date, picks with Enter and gives focus back', async () => {
    const user = userEvent.setup();
    const { model, field, fixture } = await renderPicker('2033-11-22');
    const button = screen.getByRole('button', { name: /^Choose date/ });
    await user.click(button);
    await fixture.whenStable();
    const dialog = await screen.findByRole('dialog', { name: 'Choose date' });
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toBe('Tuesday, November 22, 2033');
    await expectNoA11yViolations();

    await user.keyboard('{ArrowRight}{Enter}');
    await fixture.whenStable();
    expect(model()).toBe('2033-11-23');
    expect(field).toHaveValue('11/23/2033');
    await expect.poll(() => dialog.matches(':popover-open')).toBe(false);
    expect(button).toHaveFocus();
  });

  it('closes with Escape without changing the value, and clears a parse error when a date is picked', async () => {
    const user = userEvent.setup();
    const { model, field, fixture } = await renderPicker();
    await user.type(field, 'soon');
    await user.tab();
    await fixture.whenStable();
    expect(field).toHaveAttribute('aria-invalid', 'true');

    const button = screen.getByRole('button', { name: 'Choose date' });
    await user.click(button);
    const dialog = await screen.findByRole('dialog', { name: 'Choose date' });
    // A real key press: the browser closes the popover itself.
    await nativeEvent.keyboard('{Escape}');
    await expect.poll(() => dialog.matches(':popover-open')).toBe(false);
    expect(model()).toBeNull();

    await user.click(button);
    await fixture.whenStable();
    await expect.poll(() => (document.activeElement as HTMLElement | null)?.getAttribute('role')).toBe('gridcell');
    await user.keyboard(' ');
    await fixture.whenStable();
    expect(model()).not.toBeNull();
    expect(field).not.toHaveAttribute('aria-invalid');
  });

  it('passes the bounds and the first day of the week to the calendar', async () => {
    const user = userEvent.setup();
    const { fixture } = await renderPicker('2033-11-22', 'minDate="2033-11-20" maxDate="2033-11-25" firstDayOfWeek="1"');
    await user.click(screen.getByRole('button', { name: /^Choose date/ }));
    await fixture.whenStable();
    expect(screen.getByRole('gridcell', { name: 'Saturday, November 19, 2033' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getAllByRole('columnheader')[0]).toHaveAttribute('abbr', 'Monday');
  });

  it('can be disabled', async () => {
    await render(`<lg-date-picker disabled />`, { imports: [LgDatePicker] });
    expect(screen.getAllByRole('textbox').at(-1)).toBeDisabled();
    expect(screen.getAllByRole('button', { name: 'Choose date' }).at(-1)).toBeDisabled();
  });
});

@Component({
  imports: [FormField, LgFormField, LgLabel, LgDatePicker],
  template: `
    <lg-form-field>
      <label lgLabel>Check-in</label>
      <lg-date-picker [formField]="booking.checkIn" />
    </lg-form-field>
  `,
})
class Booking {
  readonly model = signal<{ checkIn: string | null }>({ checkIn: null });
  readonly booking = form(this.model, (path) => {
    required(path.checkIn, { message: 'Choose a check-in date' });
  });
}

describe('LgDatePicker in a form', () => {
  it('is labelled by lg-form-field and binds to Signal Forms', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Booking);
    const field = screen.getByRole('textbox', { name: /Check-in/ });
    expect(field).toHaveAttribute('aria-required', 'true');
    await user.click(field);
    await user.tab();
    await fixture.whenStable();
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(/Choose a check-in date/);

    await user.type(field, '11/22/2033');
    await user.tab();
    await fixture.whenStable();
    expect(fixture.componentInstance.model().checkIn).toBe('2033-11-22');
    expect(field).not.toHaveAttribute('aria-invalid');
    await expectNoA11yViolations();
  });
});
