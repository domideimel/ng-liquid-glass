import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import type { LgIsoDate } from '@domideimel/ng-liquid-glass/calendar';
import { LgDatePicker } from '@domideimel/ng-liquid-glass/date-picker';
import { LgFormField, LgLabel } from '@domideimel/ng-liquid-glass/forms';

@Component({
  selector: 'docs-date-picker-demo',
  imports: [FormField, LgDatePicker, LgFormField, LgLabel],
  template: `
    <lg-form-field class="max-w-xs">
      <label lgLabel>Check-in</label>
      <lg-date-picker minDate="2033-11-01" maxDate="2034-03-31" [formField]="booking.checkIn" />
    </lg-form-field>
    <p class="mt-3 mb-0">Value: {{ booking.checkIn().value() ?? 'none' }}</p>
  `,
})
export class DatePickerDemo {
  protected readonly booking = form(signal<{ checkIn: LgIsoDate | null }>({ checkIn: '2033-11-22' }), (path) => {
    required(path.checkIn, { message: 'Choose a check-in date' });
  });
}
