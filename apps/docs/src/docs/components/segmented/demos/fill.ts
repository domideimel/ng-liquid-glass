import { Component, signal } from '@angular/core';
import { LgSlider } from '@domideimel/ng-liquid-glass/forms';
import { LgSegment, LgSegmented } from '@domideimel/ng-liquid-glass/segmented';

@Component({
  selector: 'docs-segmented-fill-demo',
  imports: [LgSegment, LgSegmented, LgSlider],
  template: `
    <label for="docs-fill-width">Container width: {{ width() }} px</label>
    <input
      id="docs-fill-width"
      type="range"
      lgSlider
      min="160"
      max="560"
      step="20"
      [value]="width()"
      (input)="width.set(+$any($event.target).value)"
    />
    <div class="mt-4 max-w-full" [style.width.px]="width()">
      <fieldset lgSegmented fill stackBelow="18rem">
        <legend>Billing period</legend>
        @for (option of options; track option) {
          <label lgSegment>
            <input type="radio" name="docs-period" [value]="option" [checked]="period() === option" (change)="period.set(option)" />
            {{ option }}
          </label>
        }
      </fieldset>
    </div>
  `,
})
export class SegmentedFillDemo {
  protected readonly options = ['Monthly', 'Quarterly', 'Yearly'];
  protected readonly period = signal('Monthly');
  protected readonly width = signal(480);
}
