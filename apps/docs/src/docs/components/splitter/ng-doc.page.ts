import type { NgDocPage } from '@ng-doc/core';
import { SplitterPersistedDemo } from './demos/persisted';
import { SplitterDemo } from './demos/splitter';
import Category from '../ng-doc.category';

const SplitterPage: NgDocPage = {
  title: 'Splitter',
  mdFile: './index.md',
  category: Category,
  demos: { SplitterDemo, SplitterPersistedDemo },
};

export default SplitterPage;
