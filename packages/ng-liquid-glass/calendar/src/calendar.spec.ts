import { LOCALE_ID, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../../test/a11y';
import { LgCalendar } from './calendar';
import { lgToday } from './dates';

async function renderCalendar(
  attributes = '',
  value: string | null = '2033-11-22',
  providers: { provide: unknown; useValue: unknown }[] = [],
) {
  const model = signal<string | null>(value);
  const picked = vi.fn();
  const view = await render(`<lg-calendar [(value)]="model" (picked)="picked($event)" ${attributes} />`, {
    imports: [LgCalendar],
    providers,
    componentProperties: { model, picked },
  });
  const grid = screen.getByRole('grid');
  const day = (name: string) => screen.getByRole('gridcell', { name });
  return { ...view, model, picked, grid, day };
}

describe('LgCalendar', () => {
  it('shows a month grid named by its heading, with the selected day focusable', async () => {
    const { grid, day } = await renderCalendar();
    expect(screen.getByRole('heading', { name: 'November 2033' })).toHaveAttribute('aria-live', 'polite');
    expect(grid).toHaveAccessibleName('November 2033');
    // en-US weeks start on Sunday; the header cells carry the full names.
    const headers = within(grid).getAllByRole('columnheader');
    expect(headers[0]).toHaveAttribute('abbr', 'Sunday');
    expect(headers).toHaveLength(7);
    const selected = day('Tuesday, November 22, 2033');
    expect(selected).toHaveAttribute('aria-selected', 'true');
    expect(selected).toHaveAttribute('tabindex', '0');
    expect(day('Monday, November 21, 2033')).toHaveAttribute('tabindex', '-1');
    expect(day('Monday, November 21, 2033')).toHaveAttribute('aria-selected', 'false');
    await expectNoA11yViolations();
  });

  it('moves focus with arrows, Home/End and Page Up/Down, and selects with Enter or Space', async () => {
    const user = userEvent.setup();
    const { day, model, picked, fixture } = await renderCalendar();
    day('Tuesday, November 22, 2033').focus();
    const press = async (key: string) => {
      await user.keyboard(key);
      await fixture.whenStable();
    };
    await press('{ArrowRight}');
    expect(day('Wednesday, November 23, 2033')).toHaveFocus();
    await press('{ArrowDown}');
    expect(day('Wednesday, November 30, 2033')).toHaveFocus();
    await press('{ArrowRight}');
    expect(screen.getByRole('heading', { name: 'December 2033' })).toBeInTheDocument();
    expect(day('Thursday, December 1, 2033')).toHaveFocus();
    await press('{ArrowUp}{ArrowLeft}');
    expect(day('Wednesday, November 23, 2033')).toHaveFocus();
    await press('{Home}');
    expect(day('Sunday, November 20, 2033')).toHaveFocus();
    await press('{End}');
    expect(day('Saturday, November 26, 2033')).toHaveFocus();
    await press('{PageDown}');
    expect(day('Monday, December 26, 2033')).toHaveFocus();
    await press('{Shift>}{PageUp}{/Shift}');
    expect(day('Sunday, December 26, 2032')).toHaveFocus();
    await press('{PageUp}{Shift>}{PageDown}{/Shift}');
    expect(day('Saturday, November 26, 2033')).toHaveFocus();
    expect(model()).toBe('2033-11-22');

    await press('{Enter}');
    expect(model()).toBe('2033-11-26');
    expect(picked).toHaveBeenCalledWith('2033-11-26');
    await press('{ArrowLeft} ');
    expect(model()).toBe('2033-11-25');
    await press('a');
    expect(model()).toBe('2033-11-25');
  });

  it('pages with the buttons and selects with a click', async () => {
    const user = userEvent.setup();
    const { model, picked } = await renderCalendar();
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'December 2033' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next month' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Next year' }));
    expect(screen.getByRole('heading', { name: 'December 2034' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous year' }));
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByRole('heading', { name: 'November 2033' })).toBeInTheDocument();
    await user.click(screen.getByRole('gridcell', { name: 'Friday, November 4, 2033' }));
    expect(model()).toBe('2033-11-04');
    expect(picked).toHaveBeenCalledOnce();
  });

  it('lets dates outside the bounds or the filter be focused but not selected', async () => {
    const user = userEvent.setup();
    const weekdays = (date: string) => ![0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
    const model = signal<string | null>(null);
    await render(`<lg-calendar minDate="2033-11-10" maxDate="2033-11-25" [dateFilter]="weekdays" [(value)]="model" />`, {
      imports: [LgCalendar],
      componentProperties: { model, weekdays },
    });
    // Without a value the calendar starts at today, kept within the bounds.
    expect(screen.getByRole('heading', { name: 'November 2033' })).toBeInTheDocument();
    const early = screen.getByRole('gridcell', { name: 'Wednesday, November 9, 2033' });
    const weekend = screen.getByRole('gridcell', { name: 'Saturday, November 12, 2033' });
    expect(early).toHaveAttribute('aria-disabled', 'true');
    expect(weekend).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('gridcell', { name: 'Friday, November 11, 2033' })).not.toHaveAttribute('aria-disabled');
    await user.click(early);
    await user.click(weekend);
    await user.click(screen.getByRole('gridcell', { name: 'Saturday, November 26, 2033' }));
    expect(model()).toBeNull();
    await user.click(screen.getByRole('gridcell', { name: 'Friday, November 11, 2033' }));
    expect(model()).toBe('2033-11-11');
  });

  it('marks today and focuses it without a value', async () => {
    const { fixture } = await renderCalendar('', null);
    const today = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`[data-date="${lgToday()}"]`);
    expect(today).toHaveAttribute('aria-current', 'date');
    (fixture.debugElement.query(By.directive(LgCalendar)).componentInstance as LgCalendar).focus();
    await fixture.whenStable();
    expect(today).toHaveFocus();
  });

  it('follows the locale and a given first day of the week', async () => {
    await renderCalendar('firstDayOfWeek="1"', '2033-11-22', [{ provide: LOCALE_ID, useValue: 'de-DE' }]);
    expect(screen.getByRole('heading', { name: 'November 2033' })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader')[0]).toHaveAttribute('abbr', 'Montag');
    expect(screen.getByRole('gridcell', { name: 'Dienstag, 22. November 2033' })).toHaveAttribute('aria-selected', 'true');
  });

  it('shows a range: every day in it selected, start and end standing out', async () => {
    await render(`<lg-calendar value="2033-11-20" [range]="['2033-11-20', '2033-11-23']" />`, { imports: [LgCalendar] });
    const cell = (name: string) => screen.getByRole('gridcell', { name });
    expect(cell('Sunday, November 20, 2033')).toHaveClass('bg-lg-primary');
    expect(cell('Monday, November 21, 2033')).toHaveAttribute('aria-selected', 'true');
    expect(cell('Monday, November 21, 2033')).toHaveClass('bg-lg-surface-muted');
    expect(cell('Wednesday, November 23, 2033')).toHaveClass('bg-lg-primary');
    expect(cell('Thursday, November 24, 2033')).toHaveAttribute('aria-selected', 'false');
    await expectNoA11yViolations();
  });

  it('shows a start without an end while a range is being chosen', async () => {
    await render(`<lg-calendar [range]="['2033-11-20', null]" />`, { imports: [LgCalendar] });
    expect(screen.getByRole('gridcell', { name: 'Sunday, November 20, 2033' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('gridcell', { name: 'Monday, November 21, 2033' })).toHaveAttribute('aria-selected', 'false');
  });

  it('mirrors left and right in right-to-left layouts', async () => {
    const user = userEvent.setup();
    const model = signal<string | null>('2033-11-22');
    const { fixture } = await render(`<div dir="rtl"><lg-calendar [(value)]="model" /></div>`, {
      imports: [LgCalendar],
      componentProperties: { model },
    });
    screen.getByRole('gridcell', { name: 'Tuesday, November 22, 2033' }).focus();
    await user.keyboard('{ArrowLeft}');
    await fixture.whenStable();
    expect(screen.getByRole('gridcell', { name: 'Wednesday, November 23, 2033' })).toHaveFocus();
  });
});
