import { Component, signal } from '@angular/core';
import { LgButton } from '@domideimel/ng-liquid-glass/button';
import { LgDisclosure, LgDisclosurePanel } from '@domideimel/ng-liquid-glass/disclosure';
import { LgCluster } from '@domideimel/ng-liquid-glass/layout';
import { LgLink } from '@domideimel/ng-liquid-glass/link';

@Component({
  selector: 'docs-disclosure-demo',
  imports: [LgButton, LgCluster, LgDisclosure, LgDisclosurePanel, LgLink],
  template: `
    <div lgCluster>
      <button lgButton type="button" [lgDisclosure]="details">
        Order details
        <svg
          aria-hidden="true"
          class="transition-transform group-aria-expanded:rotate-180 motion-reduce:transition-none"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <button lgButton variant="ghost" type="button" (click)="expanded.set(true)">Show everything</button>
    </div>
    <lg-disclosure-panel #details [(expanded)]="expanded">
      <dl class="mt-3 mb-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
        <dt class="font-medium">Order</dt>
        <dd class="m-0">#4711</dd>
        <dt class="font-medium">Shipping</dt>
        <dd class="m-0">Standard, 2–3 days</dd>
      </dl>
      <p class="mt-2 mb-0">The parcel is on its way: <a lgLink href="#tracking">track parcel</a>.</p>
    </lg-disclosure-panel>
  `,
})
export class DisclosureDemo {
  protected readonly expanded = signal(false);
}
