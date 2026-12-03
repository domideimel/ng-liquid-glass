import type { NgDocPage } from '@ng-doc/core';
import { CarouselAutoplayDemo } from './demos/autoplay';
import { CarouselDemo } from './demos/carousel';
import Category from '../ng-doc.category';

const CarouselPage: NgDocPage = {
  title: 'Carousel',
  mdFile: './index.md',
  category: Category,
  demos: { CarouselDemo, CarouselAutoplayDemo },
};

export default CarouselPage;
