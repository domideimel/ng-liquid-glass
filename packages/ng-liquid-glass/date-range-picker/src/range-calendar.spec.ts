import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../../test/a11y';
import { type LgDateRange, LgRangeCalendar } from './range-calendar';

describe('LgRangeCalendar', () => {
  it('picks a start, then an end in either order, then starts over', async () => {
    const user = userEvent.setup();
    const model = signal<LgDateRange | null>(['2033-11-01', '2033-11-03']);
    const picked = vi.fn();
    const { fixture } = await render(`<lg-range-calendar [(value)]="model" (picked)="picked($event)" />`, {
      imports: [LgRangeCalendar],
      componentProperties: { model, picked },
    });
    const cell = (day: number) => screen.getByRole('gridcell', { name: new RegExp(`November ${String(day)}, 2033`) });
    expect(cell(2)).toHaveAttribute('aria-selected', 'true');

    await user.click(cell(24));
    await fixture.whenStable();
    expect(model()).toEqual(['2033-11-01', '2033-11-03']);
    expect(cell(24)).toHaveAttribute('aria-selected', 'true');
    expect(cell(2)).toHaveAttribute('aria-selected', 'false');

    await user.click(cell(20));
    await fixture.whenStable();
    expect(model()).toEqual(['2033-11-20', '2033-11-24']);
    expect(picked).toHaveBeenCalledWith(['2033-11-20', '2033-11-24']);
    expect(cell(22)).toHaveAttribute('aria-selected', 'true');
    await expectNoA11yViolations();

    // With the keyboard: Enter on the focused day picks it.
    cell(22).focus();
    await user.keyboard('{Enter}{ArrowRight}{ArrowRight}{Enter}');
    await fixture.whenStable();
    expect(model()).toEqual(['2033-11-22', '2033-11-24']);
  });

  it('focuses the start of the range', async () => {
    const { fixture } = await render(`<lg-range-calendar [value]="['2033-11-20', '2033-11-24']" />`, { imports: [LgRangeCalendar] });
    (fixture.debugElement.children[0]?.componentInstance as LgRangeCalendar).focus();
    await fixture.whenStable();
    expect(screen.getByRole('gridcell', { name: /November 20, 2033/ })).toHaveFocus();
  });
});
