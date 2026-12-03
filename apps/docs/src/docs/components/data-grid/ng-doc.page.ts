import type { NgDocPage } from '@ng-doc/core';
import { DataGridDemo } from './demos/data-grid';
import Category from '../ng-doc.category';

const DataGridPage: NgDocPage = {
  title: 'Data grid',
  mdFile: './index.md',
  category: Category,
  demos: { DataGridDemo },
};

export default DataGridPage;
