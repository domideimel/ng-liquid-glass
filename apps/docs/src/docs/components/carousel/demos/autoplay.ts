import { Component } from '@angular/core';
import { LgCarousel, LgSlide } from '@domideimel/ng-liquid-glass/carousel';

@Component({
  selector: 'docs-carousel-autoplay-demo',
  imports: [LgCarousel, LgSlide],
  template: `
    <lg-carousel class="max-w-lg" label="Announcements" autoplay="6000">
      <div lgSlide class="rounded-lg-surface border border-lg-border p-6">Spring sale: 20 % off all lamps.</div>
      <div lgSlide class="rounded-lg-surface border border-lg-border p-6">Free delivery from 50 €.</div>
      <div lgSlide class="rounded-lg-surface border border-lg-border p-6">New store opening in Hamburg.</div>
    </lg-carousel>
  `,
})
export class CarouselAutoplayDemo {}
