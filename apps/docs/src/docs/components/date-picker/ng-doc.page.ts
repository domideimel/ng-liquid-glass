import type { NgDocPage } from '@ng-doc/core';
import { CalendarDemo } from './demos/calendar';
import { DatePickerDemo } from './demos/date-picker';
import Category from '../ng-doc.category';

const DatePickerPage: NgDocPage = {
  title: 'Date picker',
  mdFile: './index.md',
  category: Category,
  demos: { DatePickerDemo, CalendarDemo },
};

export default DatePickerPage;
