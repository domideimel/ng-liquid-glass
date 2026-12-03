import { Component, Directive, input, model } from '@angular/core';
import { lgUniqueId } from '@domideimel/ng-liquid-glass';

/**
 * Content that a `button[lgDisclosure]` shows and hides (WAI-ARIA disclosure). Its height animates, except
 * with `prefers-reduced-motion`; collapsed, it is hidden from assistive technology and the tab order. Bind
 * `[(expanded)]` to open or close it from outside. For a plain show/hide that needs no outside control,
 * the native `<details lgAccordionItem>` is simpler.
 *
 * @example
 * <button lgButton type="button" [lgDisclosure]="filters">Filters</button>
 * <lg-disclosure-panel #filters [(expanded)]="showFilters">…</lg-disclosure-panel>
 */
@Component({
  selector: 'lg-disclosure-panel',
  exportAs: 'lgDisclosurePanel',
  host: {
    class: 'grid transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none',
    '[class]': "expanded() ? 'grid-rows-[1fr] visible' : 'grid-rows-[0fr] invisible'",
    '[id]': 'id',
  },
  template: `<div class="min-h-0 overflow-hidden"><ng-content /></div>`,
})
export class LgDisclosurePanel {
  /** Whether the content is shown. */
  readonly expanded = model(false);
  readonly id = lgUniqueId('lg-disclosure');

  toggle(): void {
    this.expanded.update((expanded) => !expanded);
  }
}

/**
 * The button that shows and hides an `lg-disclosure-panel`: `aria-expanded` and `aria-controls` follow
 * the panel. Style it like any button, e.g. with `lgButton`; `group-aria-expanded:` variants can turn an
 * icon inside it.
 */
@Directive({
  selector: 'button[lgDisclosure]',
  host: {
    type: 'button',
    // A static marker: `[lgDisclosure]="panel"` is a property binding, so no lgdisclosure attribute exists.
    'data-lg-disclosure': '',
    class: 'group lg-focus-ring',
    '[attr.aria-expanded]': 'lgDisclosure().expanded()',
    '[attr.aria-controls]': 'lgDisclosure().id',
    '(click)': 'lgDisclosure().toggle()',
  },
})
export class LgDisclosure {
  /** The panel this button shows and hides. */
  readonly lgDisclosure = input.required<LgDisclosurePanel>();
}
