import type { NgDocPage } from '@ng-doc/core';
import { ListboxDemo } from './demos/listbox';
import { ListboxMultipleDemo } from './demos/multiple';
import Category from '../ng-doc.category';

const ListboxPage: NgDocPage = {
  title: 'Listbox',
  mdFile: './index.md',
  category: Category,
  demos: { ListboxDemo, ListboxMultipleDemo },
};

export default ListboxPage;
