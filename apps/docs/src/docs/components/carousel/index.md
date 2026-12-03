`lg-carousel` shows one slide at a time (WAI-ARIA carousel). Previous and next buttons wrap around, and a button per slide ("2 of 3", the current one marked with `aria-current`) jumps to it. The carousel is a region named with `label`; each `[lgSlide]` is announced as "slide, 2 of 3", and only the current one is shown, so screen readers don't read hidden slides. Bind `[(index)]` to change the slide from outside.

{{ NgDocActions.demo("CarouselDemo") }}

Prefer a list or a grid when users need to compare items: content in a carousel is easy to miss. Slide changes are announced politely, except while it rotates.

## Automatic rotation

It never moves by itself unless you set `autoplay` (milliseconds per slide, at least a few seconds so everyone can read it: WCAG 2.2.2). Then a Stop button comes first, rotation pauses while the pointer or keyboard focus is in the carousel, and it doesn't start for users who prefer reduced motion; they can still start it with the button.

{{ NgDocActions.demo("CarouselAutoplayDemo") }}

The texts (`carousel`, `slide`, `slideOf`, `previousSlide`, `nextSlide`, `startRotation`, `stopRotation`) come from `LG_I18N`.
