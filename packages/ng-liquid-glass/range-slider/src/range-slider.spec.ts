import { Component, signal } from '@angular/core';
import { form, FormField, validate } from '@angular/forms/signals';
import { provideLgI18n } from '@domideimel/ng-liquid-glass';
import { LgFormField, LgLabel } from '@domideimel/ng-liquid-glass/forms';
import { render, screen } from '@testing-library/angular';
import { userEvent as nativeEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../test/a11y';
import { type LgRange, LgRangeSlider } from './range-slider';

async function renderSlider(attributes = '', value: LgRange = [20, 80], dir = 'ltr') {
  const model = signal<LgRange>(value);
  const euros = (v: number) => `${String(v)} €`;
  const view = await render(
    `<div dir="${dir}" style="width: 400px"><lg-range-slider label="Price" [valueText]="euros" [(value)]="model" ${attributes} /></div>`,
    { imports: [LgRangeSlider], componentProperties: { model, euros } },
  );
  const start = screen.getByRole('slider', { name: 'Minimum' });
  const end = screen.getByRole('slider', { name: 'Maximum' });
  const track = screen.getByRole('group', { name: 'Price' });
  return { ...view, model, start, end, track };
}

/** Clicks the track at a fraction of its width, measured from the left edge. */
async function clickTrack(track: HTMLElement, fraction: number) {
  const { width, height } = track.getBoundingClientRect();
  await nativeEvent.click(track, { position: { x: Math.round(width * fraction), y: Math.round(height / 2) } });
}

describe('LgRangeSlider', () => {
  it('is a named group of two native sliders with spoken values', async () => {
    const { start, end, track } = await renderSlider();
    expect(track).toBeInTheDocument();
    expect(start).toHaveAttribute('type', 'range');
    expect(start).toHaveValue('20');
    expect(end).toHaveValue('80');
    expect(start).toHaveAttribute('aria-valuetext', '20 €');
    expect(end).toHaveAttribute('aria-valuetext', '80 €');
    // Each thumb is a 44 px target (the input's height; the thumb fills it).
    expect(start.getBoundingClientRect().height).toBe(44);
    await expectNoA11yViolations();
  });

  it('moves a thumb with the keyboard, without crossing the other one', async () => {
    const { start, end, model, fixture } = await renderSlider('step="10"', [20, 40]);
    start.focus();
    await nativeEvent.keyboard('{ArrowRight}');
    await fixture.whenStable();
    expect(model()).toEqual([30, 40]);
    await nativeEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    await fixture.whenStable();
    expect(model()).toEqual([40, 40]);
    expect(start).toHaveValue('40');

    end.focus();
    await nativeEvent.keyboard('{End}');
    await fixture.whenStable();
    expect(model()).toEqual([40, 100]);
    await nativeEvent.keyboard('{Home}');
    await fixture.whenStable();
    expect(model()).toEqual([40, 40]);
    expect(end).toHaveAttribute('aria-valuetext', '40 €');
  });

  it('moves the nearer thumb to a click on the track and focuses it', async () => {
    const { start, end, model, track, fixture } = await renderSlider();
    await clickTrack(track, 0.05);
    await fixture.whenStable();
    expect(model()[0]).toBeLessThan(20);
    expect(model()[1]).toBe(80);
    expect(start).toHaveFocus();

    await clickTrack(track, 0.95);
    await fixture.whenStable();
    expect(model()[1]).toBeGreaterThan(80);
    expect(end).toHaveFocus();
  });

  it('mirrors track clicks right to left', async () => {
    const { end, model, track, fixture } = await renderSlider('', [20, 80], 'rtl');
    // The left edge is the maximum in right-to-left layouts.
    await clickTrack(track, 0.05);
    await fixture.whenStable();
    expect(model()[1]).toBeGreaterThan(80);
    expect(end).toHaveFocus();
  });

  it('keeps an out-of-order or out-of-range value inside the track', async () => {
    const { start, end } = await renderSlider('valueMin="10" valueMax="50"', [70, 0]);
    expect(start).toHaveValue('10');
    expect(end).toHaveValue('50');
  });

  it('keeps the start thumb on top when both are at the maximum, so it can be dragged back', async () => {
    const { start, end } = await renderSlider('', [100, 100]);
    expect(start).toHaveClass('z-10');
    expect(end).not.toHaveClass('z-10');
  });

  it('does nothing while disabled', async () => {
    const { start, model, track, fixture } = await renderSlider('disabled');
    expect(start).toBeDisabled();
    await clickTrack(track, 0.05);
    await fixture.whenStable();
    expect(model()).toEqual([20, 80]);
  });

  it('uses translated thumb names', async () => {
    await render(`<lg-range-slider label="Preis" />`, {
      imports: [LgRangeSlider],
      providers: [provideLgI18n({ rangeMinimum: 'Von', rangeMaximum: 'Bis' })],
    });
    expect(screen.getByRole('slider', { name: 'Von' })).toHaveValue('0');
    expect(screen.getByRole('slider', { name: 'Bis' })).toHaveValue('100');
  });
});

@Component({
  imports: [FormField, LgFormField, LgLabel, LgRangeSlider],
  template: `
    <lg-form-field>
      <label lgLabel>Budget</label>
      <lg-range-slider valueMax="1000" step="50" [formField]="search.budget" />
    </lg-form-field>
  `,
})
class Search {
  readonly model = signal<{ budget: LgRange }>({ budget: [100, 900] });
  readonly search = form(this.model, (path) => {
    validate(path.budget, ({ value }) =>
      value()[1] - value()[0] < 100 ? { kind: 'narrow', message: 'Leave at least 100 between them' } : undefined,
    );
  });
}

describe('LgRangeSlider in a form', () => {
  it('is labelled by lg-form-field and binds to Signal Forms', async () => {
    const { fixture } = await render(Search);
    expect(screen.getByRole('group', { name: 'Budget' })).toBeInTheDocument();
    const end = screen.getByRole('slider', { name: 'Maximum' });
    end.focus();
    await nativeEvent.keyboard('{Home}');
    end.blur();
    await fixture.whenStable();
    expect(fixture.componentInstance.model().budget).toEqual([100, 100]);
    expect(end).toHaveAttribute('aria-invalid', 'true');
    expect(end).toHaveAccessibleDescription(/Leave at least 100 between them/);
    await expectNoA11yViolations();
  });
});
