import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { type LgDateRange, LgDateRangePicker } from '@domideimel/ng-liquid-glass/date-range-picker';
import { LgFormField, LgLabel } from '@domideimel/ng-liquid-glass/forms';

@Component({
  selector: 'docs-date-range-picker-demo',
  imports: [FormField, LgDateRangePicker, LgFormField, LgLabel],
  template: `
    <lg-form-field class="max-w-md">
      <label lgLabel>Stay</label>
      <lg-date-range-picker minDate="2033-11-01" [formField]="booking.stay" />
    </lg-form-field>
    <p class="mt-3 mb-0">Value: {{ stayText() }}</p>
  `,
})
export class DateRangePickerDemo {
  protected readonly booking = form(signal<{ stay: LgDateRange | null }>({ stay: ['2033-11-20', '2033-11-24'] }), (path) => {
    required(path.stay, { message: 'Choose your dates' });
  });
  protected stayText(): string {
    const stay = this.booking.stay().value();
    return stay ? `${stay[0]} to ${stay[1]}` : 'none';
  }
}
