import { Component, signal } from '@angular/core';
import { email, form, FormField, max, min, required } from '@angular/forms/signals';
import { LgSignalField } from '@domideimel/ng-liquid-glass/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../../test/a11y';
import { LgCheckbox, LgInput, LgRadio, LgSlider, LgSwitch } from './control';
import { LG_CONTROL_STATE, type LgControlState } from './control-state';
import { LgError, LgFormField, LgHint, LgLabel } from './form-field';
import { LgChoice, LgFieldset } from './layout';

@Component({
  imports: [FormField, LgSignalField, LgFormField, LgLabel, LgHint, LgError, LgInput],
  template: `
    <lg-form-field>
      <label lgLabel>Email</label>
      @if (showHint()) {
        <lg-hint>We never share it.</lg-hint>
      }
      <input lgInput type="email" [formField]="profile.email" />
      <lg-error>Use your work address.</lg-error>
    </lg-form-field>
  `,
})
class EmailField {
  readonly showHint = signal(true);
  readonly profile = form(signal({ email: '' }), (path) => {
    required(path.email, { message: 'Email is required' });
    email(path.email, { message: 'Enter a valid email' });
  });
}

describe('lg-form-field', () => {
  it('connects label, hint and control', async () => {
    await render(EmailField);
    const input = screen.getByRole('textbox', { name: /Email/ });
    const hint = screen.getByText('We never share it.');
    expect(input).toHaveAttribute('aria-describedby', hint.id);
    expect(input).toBeRequired();
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(screen.getByText('*')).toHaveAttribute('aria-hidden', 'true');
    await expectNoA11yViolations();
  });

  it('shows Signal Forms errors once the field is touched', async () => {
    await render(EmailField);
    const input = screen.getByRole('textbox', { name: /Email/ });
    expect(screen.queryByText('Email is required')).not.toBeInTheDocument();

    await userEvent.click(input);
    await userEvent.tab();

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Email is required')).toBeVisible();
    expect(screen.getByText('Use your work address.')).toBeVisible();
    expect(input.getAttribute('aria-describedby')?.split(' ')).toHaveLength(2);
    expect(input).toHaveAccessibleDescription(/We never share it\..*Email is required/);

    await userEvent.type(input, 'not-an-email');
    expect(screen.getByText('Enter a valid email')).toBeVisible();
    await userEvent.clear(input);
    await userEvent.type(input, 'ada@example.com');
    expect(input).not.toHaveAttribute('aria-invalid');
    await expectNoA11yViolations();
  });

  it('shows a custom error at once, in place of validator messages', async () => {
    const error = signal<string | null>('Line 3, column 7: unexpected comma');
    @Component({
      imports: [FormField, LgSignalField, LgFormField, LgLabel, LgInput],
      template: `
        <lg-form-field [error]="error()">
          <label lgLabel>JSON</label>
          <textarea lgInput [formField]="doc.json"></textarea>
        </lg-form-field>
      `,
    })
    class JsonField {
      readonly error = error;
      readonly doc = form(signal({ json: '' }), (path) => {
        required(path.json, { message: 'Paste a document' });
      });
    }
    const { fixture } = await render(JsonField);
    const textarea = screen.getByRole('textbox', { name: /JSON/ });
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAccessibleDescription('Line 3, column 7: unexpected comma');
    expect(screen.queryByText('Paste a document')).toBeNull();
    await expectNoA11yViolations();

    error.set(null);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(textarea).not.toHaveAttribute('aria-invalid');
    expect(textarea).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByText(/unexpected comma/)).toBeNull();
  });

  it('unregisters a removed hint', async () => {
    const { fixture } = await render(EmailField);
    fixture.componentInstance.showHint.set(false);
    fixture.detectChanges();
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');
  });

  it('binds Signal Forms without LgSignalField, but shows no field state', async () => {
    @Component({
      imports: [FormField, LgFormField, LgLabel, LgInput],
      template: `<lg-form-field><label lgLabel>Email</label><input lgInput [formField]="profile.email" /></lg-form-field>`,
    })
    class Plain {
      readonly profile = form(signal({ email: 'ada@example.com' }), (path) => {
        required(path.email, { message: 'Email is required' });
      });
    }
    const { fixture } = await render(Plain);
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveValue('ada@example.com');
    await userEvent.clear(input);
    await userEvent.tab();
    expect(fixture.componentInstance.profile.email().invalid()).toBe(true);
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByText('*')).not.toBeInTheDocument();
  });

  it('reads the field state of any forms library from LG_CONTROL_STATE', async () => {
    const touched = signal(false);
    const state: LgControlState = {
      invalid: () => true,
      touched,
      required: () => true,
      errorMessages: () => ['Pick a colour', ''].filter(Boolean),
    };
    await render(`<lg-form-field><label lgLabel>Colour</label><input lgInput /></lg-form-field>`, {
      imports: [LgFormField, LgLabel, LgInput],
      configureTestBed: (testBed) =>
        testBed.overrideDirective(LgInput, { add: { providers: [{ provide: LG_CONTROL_STATE, useValue: state }] } }),
    });
    const input = screen.getByRole('textbox', { name: /Colour/ });
    expect(screen.getByText('*')).toBeInTheDocument();
    expect(input).not.toHaveAttribute('aria-invalid');
    touched.set(true);
    expect(await screen.findByText('Pick a colour')).toBeVisible();
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('keeps an explicit id and works without a form field', async () => {
    await render(`<label for="name">Name</label><input lgInput id="name" />`, { imports: [LgInput] });
    const input = screen.getByRole('textbox', { name: 'Name' });
    expect(input).toHaveAttribute('id', 'name');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('styles textareas and selects', async () => {
    await render(
      `<lg-form-field><label lgLabel>Bio</label><textarea lgInput></textarea></lg-form-field>
       <lg-form-field><label lgLabel>Size</label><select lgInput><option>S</option></select></lg-form-field>`,
      { imports: [LgFormField, LgLabel, LgInput] },
    );
    expect(screen.getByRole('textbox', { name: 'Bio' })).toHaveClass('min-h-lg-control');
    expect(screen.getByRole('combobox', { name: 'Size' })).toHaveClass('min-h-lg-control');
    await expectNoA11yViolations();
  });

  it('draws single selects itself so they keep their height, and leaves list boxes native', async () => {
    await render(
      `<label for="one">One</label><select lgInput id="one"><option>S</option></select>
       <label for="many">Many</label><select lgInput id="many" multiple><option>S</option></select>`,
      { imports: [LgInput] },
    );
    const single = screen.getByRole('combobox', { name: 'One' });
    expect(getComputedStyle(single).appearance).toBe('none');
    expect(getComputedStyle(single).backgroundImage).toContain('linear-gradient');
    // The arrow's room beats lgInput's px-3, so long option text doesn't run under it.
    expect(getComputedStyle(single).paddingInlineEnd).toBe('36px');
    expect(Math.round(single.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    expect(getComputedStyle(screen.getByRole('listbox', { name: 'Many' })).appearance).not.toBe('none');
  });

  it('fits date and time inputs into narrow grid columns', async () => {
    await render(
      // 22rem: a 440 px phone sheet, where iOS Safari pushed the second field past the edge.
      `<div class="grid grid-cols-2 gap-4" style="width: 22rem">
         <lg-form-field><label lgLabel>Start</label><input lgInput type="date" /></lg-form-field>
         <lg-form-field><label lgLabel>At</label><input lgInput type="datetime-local" value="2026-01-01T10:00" /></lg-form-field>
       </div>`,
      { imports: [LgFormField, LgLabel, LgInput] },
    );
    const start = screen.getByLabelText('Start');
    const at = screen.getByLabelText('At');
    expect(getComputedStyle(start).minWidth).toBe('0px');
    expect(Math.round(start.getBoundingClientRect().width)).toBe(Math.round(at.getBoundingClientRect().width));
    expect(start.getBoundingClientRect().right).toBeLessThanOrEqual(at.getBoundingClientRect().left);
    expect(at.parentElement?.parentElement?.scrollWidth).toBeLessThanOrEqual(352);
    // Desktop browsers keep their native look (and calendar button); only iOS Safari drops it.
    expect(getComputedStyle(start).appearance).not.toBe('none');
  });
});

@Component({
  imports: [FormField, LgSignalField, LgCheckbox, LgRadio, LgSwitch, LgSlider, LgChoice, LgFieldset],
  template: `
    <label lgChoice><input type="checkbox" lgCheckbox [formField]="prefs.terms" /> Accept terms</label>
    <label lgChoice><input type="checkbox" lgSwitch [formField]="prefs.dark" /> Dark mode</label>
    <fieldset lgFieldset>
      <legend>Plan</legend>
      <label lgChoice><input type="radio" lgRadio value="free" [formField]="prefs.plan" /> Free</label>
      <label lgChoice><input type="radio" lgRadio value="pro" [formField]="prefs.plan" /> Pro</label>
    </fieldset>
    <label for="volume">Volume</label>
    <input id="volume" type="range" lgSlider [formField]="prefs.volume" />
  `,
})
class Preferences {
  readonly model = signal({ terms: false, dark: true, plan: 'free', volume: 5 });
  readonly prefs = form(this.model, (path) => {
    min(path.volume, 0);
    max(path.volume, 10);
  });
}

describe('choice controls', () => {
  it('binds checkbox, switch, radios and slider to Signal Forms', async () => {
    const { fixture } = await render(Preferences);
    const model = fixture.componentInstance.model;
    const toggle = screen.getByRole('switch', { name: 'Dark mode' });
    expect(toggle).toBeChecked();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Accept terms' }));
    await userEvent.click(toggle);
    await userEvent.click(screen.getByRole('radio', { name: 'Pro' }));

    expect(model()).toMatchObject({ terms: true, dark: false, plan: 'pro' });
    expect(screen.getByRole('group', { name: 'Plan' })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveValue('5');
    await expectNoA11yViolations();
  });

  it('keeps a full-width slider inside its container', async () => {
    await render(`<div style="width: 300px"><label for="v">Volume</label><input id="v" type="range" lgSlider /></div>`, {
      imports: [LgSlider],
    });
    const slider = screen.getByRole('slider', { name: 'Volume' });
    const box = (slider.parentElement as HTMLElement).getBoundingClientRect();
    const rect = slider.getBoundingClientRect();
    // Browsers give range inputs a default margin, which would push a 100 % wide slider out of its container.
    expect(rect.left).toBeGreaterThanOrEqual(box.left);
    expect(rect.right).toBeLessThanOrEqual(box.right);
  });
});
