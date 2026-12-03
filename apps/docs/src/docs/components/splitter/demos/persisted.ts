import { Component, effect, signal } from '@angular/core';
import { LgSplitter } from '@domideimel/ng-liquid-glass/splitter';

@Component({
  selector: 'docs-splitter-persisted-demo',
  imports: [LgSplitter],
  template: `
    <lg-splitter
      class="h-64 rounded-lg-surface border border-lg-border"
      orientation="vertical"
      label="Editor"
      min="25"
      [(position)]="editor"
    >
      <div lgSplitterStart class="p-3">Editor</div>
      <div lgSplitterEnd class="p-3">Terminal (the size is kept across visits)</div>
    </lg-splitter>
  `,
})
export class SplitterPersistedDemo {
  protected readonly editor = signal(Number(localStorage.getItem('docs-editor-size') ?? 70));

  constructor() {
    effect(() => {
      localStorage.setItem('docs-editor-size', String(this.editor()));
    });
  }
}
