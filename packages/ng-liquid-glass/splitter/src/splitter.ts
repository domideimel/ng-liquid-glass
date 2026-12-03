import { Component, computed, type ElementRef, input, model, numberAttribute, viewChild } from '@angular/core';
import { lgUniqueId } from '@domideimel/ng-liquid-glass';

/**
 * Two panes with a movable separator between them (WAI-ARIA window splitter). `position` is the start pane's
 * share in percent. Drag the separator, or focus it and use the arrow keys (by `step`), Home/End (to `min` and
 * `max`) or Enter (collapse the start pane to `min`, Enter again restores it). Put the panes' content in
 * elements with the `lgSplitterStart` and `lgSplitterEnd` attributes; `label` names the start pane, which the
 * separator controls. Bind `[(position)]` to keep the size, e.g. in `localStorage`.
 *
 * @example
 * <lg-splitter label="Files" min="15" max="60" [(position)]="sidebar">
 *   <nav lgSplitterStart>…</nav>
 *   <main lgSplitterEnd>…</main>
 * </lg-splitter>
 */
@Component({
  selector: 'lg-splitter',
  host: {
    class: 'grid min-h-0 min-w-0',
    '[style.grid-template-columns]': "orientation() === 'horizontal' ? template() : null",
    '[style.grid-template-rows]': "orientation() === 'vertical' ? template() : null",
  },
  template: `
    <div class="min-h-0 min-w-0 overflow-auto" [id]="startId">
      <ng-content select="[lgSplitterStart]" />
    </div>
    <!-- The separator is a focusable widget (WAI-ARIA window splitter); its keys are handled here. -->
    <div
      #separator
      role="separator"
      tabindex="0"
      class="lg-focus-ring lg-hit-area z-10 touch-none bg-lg-control-border hover:bg-lg-primary focus-visible:bg-lg-primary forced-colors:bg-[CanvasText]"
      [class]="orientation() === 'horizontal' ? 'w-px cursor-col-resize' : 'h-px cursor-row-resize'"
      [attr.aria-orientation]="orientation() === 'horizontal' ? 'vertical' : 'horizontal'"
      [attr.aria-valuenow]="clamped()"
      [attr.aria-valuemin]="min()"
      [attr.aria-valuemax]="max()"
      [attr.aria-controls]="startId"
      [attr.aria-label]="label() || null"
      (keydown)="onKeydown($event)"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="dragging = false"
      (lostpointercapture)="dragging = false"
    ></div>
    <div class="min-h-0 min-w-0 overflow-auto">
      <ng-content select="[lgSplitterEnd]" />
    </div>
  `,
})
export class LgSplitter {
  private readonly separator = viewChild.required<ElementRef<HTMLElement>>('separator');

  /** The start pane's share of the space, in percent. */
  readonly position = model(50);
  /** `horizontal`: panes side by side (default). `vertical`: stacked. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** The smallest share of the start pane, in percent. */
  readonly min = input(0, { transform: numberAttribute });
  /** The largest share of the start pane, in percent. */
  readonly max = input(100, { transform: numberAttribute });
  /** How far an arrow key moves the separator, in percent. */
  readonly step = input(5, { transform: numberAttribute });
  /** Names the start pane, e.g. "Files"; the separator announces it. */
  readonly label = input('');

  protected readonly startId = lgUniqueId('lg-splitter-pane');
  protected dragging = false;
  /** The position before Enter collapsed the start pane. */
  private restore: number | null = null;

  protected readonly clamped = computed(() => Math.round(Math.min(Math.max(this.position(), this.min()), this.max())));
  protected readonly template = computed(() => `minmax(0, ${String(this.clamped())}fr) auto minmax(0, ${String(100 - this.clamped())}fr)`);

  protected onKeydown(event: KeyboardEvent): void {
    const horizontal = this.orientation() === 'horizontal';
    const rtl = horizontal && getComputedStyle(this.separator().nativeElement).direction === 'rtl';
    const forward = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    const back = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
    const current = this.clamped();
    let next: number;
    switch (event.key) {
      case forward:
        next = current + this.step();
        break;
      case back:
        next = current - this.step();
        break;
      case 'Home':
        next = this.min();
        break;
      case 'End':
        next = this.max();
        break;
      case 'Enter':
        if (this.restore !== null && current === this.min()) {
          next = this.restore;
          this.restore = null;
        } else {
          this.restore = current;
          next = this.min();
        }
        break;
      default:
        return;
    }
    event.preventDefault();
    if (event.key !== 'Enter') this.restore = null;
    this.set(next);
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.dragging = true;
    this.restore = null;
    this.separator().nativeElement.setPointerCapture(event.pointerId);
    event.preventDefault();
    this.separator().nativeElement.focus();
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.dragging) return;
    const host = this.separator().nativeElement.parentElement;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    const horizontal = this.orientation() === 'horizontal';
    const size = horizontal ? rect.width : rect.height;
    if (size === 0) return;
    let fraction = horizontal ? (event.clientX - rect.left) / size : (event.clientY - rect.top) / size;
    if (horizontal && getComputedStyle(host).direction === 'rtl') fraction = 1 - fraction;
    this.set(fraction * 100);
  }

  private set(value: number): void {
    this.position.set(Math.round(Math.min(Math.max(value, this.min()), this.max())));
  }
}
