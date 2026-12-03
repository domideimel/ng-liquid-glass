import { Component, signal } from '@angular/core';
import { LgSplitter } from '@domideimel/ng-liquid-glass/splitter';

@Component({
  selector: 'docs-splitter-demo',
  imports: [LgSplitter],
  template: `
    <lg-splitter class="h-56 rounded-lg-surface border border-lg-border" label="Files" min="20" max="70" [(position)]="sidebar">
      <nav lgSplitterStart class="p-3" aria-label="Project files">
        <ul class="m-0 list-none p-0 leading-8">
          <li>src/</li>
          <li>package.json</li>
          <li>README.md</li>
        </ul>
      </nav>
      <div lgSplitterEnd class="p-3">
        <p class="m-0">Drag the line, or focus it and use the arrow keys, Home, End or Enter.</p>
        <p class="mb-0">Files pane: {{ sidebar() }} %</p>
      </div>
    </lg-splitter>
  `,
})
export class SplitterDemo {
  protected readonly sidebar = signal(30);
}
