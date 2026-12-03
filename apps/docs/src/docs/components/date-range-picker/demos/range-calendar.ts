import { Component, signal } from '@angular/core';
import { type LgDateRange, LgRangeCalendar } from '@domideimel/ng-liquid-glass/date-range-picker';

@Component({
  selector: 'docs-range-calendar-demo',
  imports: [LgRangeCalendar],
  template: `
    <lg-range-calendar [(value)]="period" />
    <p class="mt-3 mb-0">Period: {{ period()?.join(' to ') ?? 'none' }}</p>
  `,
})
export class RangeCalendarDemo {
  protected readonly period = signal<LgDateRange | null>(['2033-11-07', '2033-11-11']);
}
