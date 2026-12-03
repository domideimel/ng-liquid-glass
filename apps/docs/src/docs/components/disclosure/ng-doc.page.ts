import type { NgDocPage } from '@ng-doc/core';
import { DisclosureDemo } from './demos/disclosure';
import Category from '../ng-doc.category';

const DisclosurePage: NgDocPage = {
  title: 'Disclosure',
  mdFile: './index.md',
  category: Category,
  demos: { DisclosureDemo },
};

export default DisclosurePage;
