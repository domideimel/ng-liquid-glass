import { Component } from '@angular/core';
import { LgThemeSwitcher } from '@domideimel/ng-liquid-glass/theme';

@Component({
  selector: 'docs-theme-fill-demo',
  imports: [LgThemeSwitcher],
  template: `
    <div class="max-w-sm">
      <lg-theme-switcher fill stackBelow="12rem" />
    </div>
  `,
})
export class ThemeFillDemo {}
