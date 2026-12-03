import { booleanAttribute, computed, Directive, input, model } from '@angular/core';

/**
 * A segmented control built from native radio buttons: put `label[lgSegment]` elements, each wrapping an
 * `<input type="radio">`, in a `fieldset[lgSegmented]` with a `<legend>`. Arrow keys, form submission and
 * `[formField]` work natively.
 *
 * @example
 * <fieldset lgSegmented>
 *   <legend class="sr-only">View</legend>
 *   <label lgSegment><input type="radio" name="view" value="list" [formField]="form.view" /> List</label>
 *   <label lgSegment><input type="radio" name="view" value="grid" [formField]="form.view" /> Grid</label>
 * </fieldset>
 *
 * Add `fill` to stretch the control to its container with equal-width segments, and `stackBelow` (a CSS
 * length) to stack the segments in one column when the control is narrower than that, so rows stay even.
 */
@Directive({
  selector: 'fieldset[lgSegmented]',
  host: {
    class:
      'm-0 min-w-0 flex-wrap gap-1 rounded-lg-surface border-0 bg-lg-surface-muted p-1 [&>legend]:sr-only forced-colors:border forced-colors:border-[CanvasText]',
    '[class]': 'layoutClass()',
    '[style.--lg-segmented-stack]': 'fill() ? stackBelow() : null',
  },
})
export class LgSegmented {
  /** Fill the container's width and give every segment the same width. */
  readonly fill = input(false, { transform: booleanAttribute });
  /**
   * With `fill`: below this width (a CSS length such as `20rem`), the segments stack in one column.
   * Without it they stay in one row and their labels wrap.
   */
  readonly stackBelow = input<string>();

  // Equal segments: they all grow from a zero basis. With `stackBelow`, the basis turns huge once the control
  // is narrower than that width, so every segment takes a row of its own (and rows stay even).
  protected readonly layoutClass = computed(() =>
    this.fill()
      ? 'box-border flex w-full [&>label]:grow [&>label]:basis-[calc((var(--lg-segmented-stack,0px)_-_100%)_*_999)] [&>label]:text-center'
      : 'inline-flex',
  );
}

/**
 * One option of `fieldset[lgSegmented]`: a `<label>` wrapping a radio input. The radio is transparent and
 * covers the whole segment, so it is the real pointer target and end-to-end tests can `check()` it.
 */
@Directive({
  selector: 'label[lgSegment]',
  host: {
    class:
      'relative inline-flex min-h-lg-control min-w-lg-control cursor-pointer items-center justify-center gap-2 rounded-lg-control border border-transparent px-lg-control-px font-medium text-lg-fg-muted hover:text-lg-fg has-checked:border-lg-control-border has-checked:bg-lg-surface has-checked:text-lg-fg has-checked:shadow-sm has-checked:lg-forced-selected has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-lg-focus has-disabled:cursor-not-allowed has-disabled:opacity-60 [&>input]:absolute [&>input]:inset-0 [&>input]:m-0 [&>input]:size-full [&>input]:cursor-pointer [&>input]:appearance-none [&>input]:rounded-lg-control [&>input]:opacity-0 [&>input]:disabled:cursor-not-allowed',
  },
})
export class LgSegment {}

/**
 * A button that stays on or off (`aria-pressed`), e.g. "Bold" in an editor toolbar. For a choice between
 * options, use a segmented control instead.
 *
 * @example
 * <button lgToggle [(pressed)]="bold" aria-label="Bold">B</button>
 */
@Directive({
  selector: 'button[lgToggle]',
  host: {
    type: 'button',
    class:
      'lg-focus-ring inline-flex min-h-lg-control min-w-lg-control cursor-pointer items-center justify-center gap-2 rounded-lg-control border border-lg-control-border bg-lg-surface px-lg-control-px-sm font-[inherit] text-base font-medium text-lg-fg hover:bg-lg-surface-muted aria-pressed:border-lg-primary aria-pressed:bg-lg-primary aria-pressed:text-lg-on-primary aria-pressed:lg-forced-selected disabled:cursor-not-allowed disabled:opacity-60',
    '[attr.aria-pressed]': 'pressed()',
    '(click)': 'pressed.set(!pressed())',
  },
})
export class LgToggle {
  readonly pressed = model(false);
}
