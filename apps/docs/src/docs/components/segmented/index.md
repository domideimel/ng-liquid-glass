A choice between a few options, built from native radio buttons: arrow keys, forms and `[formField]` work as with any radio group. Give the `fieldset` a `<legend>`. Each radio is transparent and covers its segment, so it is the pointer target, and end-to-end tests can use `getByRole('radio', { name }).check()`.

{{ NgDocActions.demo("SegmentedDemo") }}

## Full width

Add `fill` to stretch the control to its container and give every segment the same width, however long its label. Long labels wrap inside their segment. With `stackBelow` (any CSS length), the segments stack in one column when the control is narrower than that width, so you never get an uneven last row. Pick a width at which the labels no longer fit side by side. Drag the slider to try it:

{{ NgDocActions.demo("SegmentedFillDemo") }}

`stackBelow` only applies together with `fill`. Each segment keeps its 44 px minimum height (24 px with `data-density="compact"`) in either layout.

## Toggle button

`button[lgToggle]` stays on or off and exposes it with `aria-pressed`. Use it for independent settings like "Bold"; use a segmented control when exactly one option applies.

{{ NgDocActions.demo("ToggleDemo") }}
