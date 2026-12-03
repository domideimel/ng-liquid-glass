import { Component, signal } from '@angular/core';
import { LgCalendar, type LgIsoDate } from '@domideimel/ng-liquid-glass/calendar';

@Component({
  selector: 'docs-calendar-demo',
  imports: [LgCalendar],
  template: `
    <lg-calendar [dateFilter]="weekdays" [(value)]="day" />
    <p class="mt-3 mb-0">Delivery on: {{ day() ?? 'no day chosen' }}</p>
  `,
})
export class CalendarDemo {
  protected readonly day = signal<LgIsoDate | null>('2033-11-22');
  /** Deliveries on weekdays only. */
  protected readonly weekdays = (date: LgIsoDate): boolean => ![0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
}
