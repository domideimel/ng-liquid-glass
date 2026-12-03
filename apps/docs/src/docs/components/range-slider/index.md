`lg-range-slider` picks a range, such as a price from 60 to 180 € (WAI-ARIA multi-thumb slider). It is two native range inputs on one track: the browser handles the keyboard, touch and the slider role, and the thumbs can't cross. Clicking the track moves the nearer thumb there. For a single value, use `<input type="range" lgSlider>` from the forms entry point.

{{ NgDocActions.demo("RangeSliderDemo") }}

`value` is a `[start, end]` pair. The track runs from `valueMin` to `valueMax` (default 0 to 100) in steps of `step`; the names differ from `min` and `max` because Signal Forms reserves those for its validators. Give `valueText` a function to have screen readers read "60 €" instead of "60".

The thumbs are named "Minimum" and "Maximum" (translate them with `provideLgI18n({ rangeMinimum, rangeMaximum })`), inside a group named by the `lg-form-field` label, or by `label` outside a form field. Each thumb is a 44 × 44 px target with a 24 px handle, and gets the focus ring when focused.

## Keyboard

Each thumb is a native slider:

| Key                | Action                                     |
| ------------------ | ------------------------------------------ |
| → / ↑, ← / ↓       | Increase or decrease by one step           |
| Page Up, Page Down | Increase or decrease by a larger step      |
| Home, End          | Move to the lowest or highest it can reach |
