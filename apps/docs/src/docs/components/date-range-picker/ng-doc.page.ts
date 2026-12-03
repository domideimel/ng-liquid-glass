import type { NgDocPage } from '@ng-doc/core';
import { DateRangePickerDemo } from './demos/date-range-picker';
import { RangeCalendarDemo } from './demos/range-calendar';
import Category from '../ng-doc.category';

const DateRangePickerPage: NgDocPage = {
  title: 'Date range picker',
  mdFile: './index.md',
  category: Category,
  demos: { DateRangePickerDemo, RangeCalendarDemo },
};

export default DateRangePickerPage;
