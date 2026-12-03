A button that shows and hides a section (WAI-ARIA disclosure). `button[lgDisclosure]` points at an `lg-disclosure-panel` and keeps `aria-expanded` and `aria-controls` in sync with it; Enter and Space toggle it, as with any button. The panel's height animates, except for users who prefer reduced motion, and collapsed content is hidden from screen readers and the tab order.

{{ NgDocActions.demo("DisclosureDemo") }}

Bind `[(expanded)]` on the panel to open or close it from elsewhere, like the "Show everything" button above. `lgDisclosure` adds no styling beyond the focus ring, so combine it with `lgButton` or your own classes; `group-aria-expanded:` variants turn an icon inside the button.

When nothing outside needs to control it, the native [`<details lgAccordionItem>`](components/accordion) is simpler and also opens for the browser's find-in-page.
