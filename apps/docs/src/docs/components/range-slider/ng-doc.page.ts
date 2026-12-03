import type { NgDocPage } from '@ng-doc/core';
import { RangeSliderDemo } from './demos/range-slider';
import Category from '../ng-doc.category';

const RangeSliderPage: NgDocPage = {
  title: 'Range slider',
  mdFile: './index.md',
  category: Category,
  demos: { RangeSliderDemo },
};

export default RangeSliderPage;
