import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { LgFormField, LgHint, LgLabel } from '@domideimel/ng-liquid-glass/forms';
import { type LgRange, LgRangeSlider } from '@domideimel/ng-liquid-glass/range-slider';

@Component({
  selector: 'docs-range-slider-demo',
  imports: [FormField, LgFormField, LgHint, LgLabel, LgRangeSlider],
  template: `
    <lg-form-field class="max-w-md">
      <label lgLabel>Price per night</label>
      <lg-hint>{{ euros(filters.price().value()[0]) }} to {{ euros(filters.price().value()[1]) }}</lg-hint>
      <lg-range-slider valueMax="300" step="10" [valueText]="euros" [formField]="filters.price" />
    </lg-form-field>
  `,
})
export class RangeSliderDemo {
  protected readonly euros = (value: number): string => `${String(value)} €`;
  protected readonly filters = form(signal<{ price: LgRange }>({ price: [60, 180] }));
}
