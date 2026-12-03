import { Component } from '@angular/core';
import { LgCarousel, LgSlide } from '@domideimel/ng-liquid-glass/carousel';

@Component({
  selector: 'docs-carousel-demo',
  imports: [LgCarousel, LgSlide],
  template: `
    <lg-carousel class="max-w-lg" label="New arrivals">
      @for (product of products; track product.name) {
        <div lgSlide class="rounded-lg-surface border border-lg-border p-6">
          <p class="m-0 text-lg font-semibold">{{ product.name }}</p>
          <p class="mb-0">{{ product.text }}</p>
        </div>
      }
    </lg-carousel>
  `,
})
export class CarouselDemo {
  protected readonly products = [
    { name: 'Desk lamp', text: 'Warm light, three brightness levels.' },
    { name: 'Lounge chair', text: 'Oak frame with a wool cover.' },
    { name: 'Side table', text: 'Fits next to any sofa.' },
  ];
}
