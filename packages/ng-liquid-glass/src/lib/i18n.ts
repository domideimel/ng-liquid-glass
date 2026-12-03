import { InjectionToken, type Provider } from '@angular/core';

/** Every text the library renders itself. Override them to translate the components. */
export interface LgI18n {
  close: string;
  dismiss: string;
  loading: string;
  noResults: string;
  /** Announced to screen readers when the number of typeahead suggestions changes. */
  resultsCount: (count: number) => string;
  breadcrumbs: string;
  pagination: string;
  previousPage: string;
  nextPage: string;
  page: (page: number) => string;
  notifications: string;
  /** Read after links that open in a new tab. */
  opensInNewTab: string;
  /** Accessible name of a tag's remove button, followed by the tag's text. */
  remove: string;
  /** Announced when `lg-tag-input` adds or removes a tag. */
  tagAdded: (label: string) => string;
  tagRemoved: (label: string) => string;
  theme: string;
  themeLight: string;
  themeDark: string;
  themeSystem: string;
  /** Read after a completed step of `lg-stepper`. */
  completed: string;
  /** `lg-file-input` texts. */
  chooseFiles: string;
  dropFiles: string;
  filesSelected: (count: number) => string;
  /** Shown and announced when files don't match `accept`; `names` is a comma-separated list. */
  filesRejected: (names: string) => string;
  /** Names of `lg-number-field`'s buttons. */
  increase: string;
  decrease: string;
  /** `lg-copy-button` texts: its default name, the confirmation and the message where copying fails. */
  copy: string;
  copied: string;
  copyFailed: string;
  /** The button of `lg-inline-undo`. */
  undo: string;
  /** Names of `lg-range-slider`'s two thumbs. */
  rangeMinimum: string;
  rangeMaximum: string;
  /** `lg-date-picker` and `lg-calendar` texts. The placeholders spell the expected format, e.g. dd.mm.yyyy. */
  chooseDate: string;
  previousMonth: string;
  nextMonth: string;
  previousYear: string;
  nextYear: string;
  dayPlaceholder: string;
  monthPlaceholder: string;
  yearPlaceholder: string;
  /** Hint below the date field; `pattern` is e.g. `dd.mm.yyyy`. */
  dateFormat: (pattern: string) => string;
  /** Shown when the typed text isn't a date. */
  invalidDate: (pattern: string) => string;
  /** `lg-date-range-picker` texts: the two fields and the calendar button. */
  startDate: string;
  endDate: string;
  chooseDates: string;
  /** Shown when the typed end date is before the start date. */
  endBeforeStart: string;
  /** `lg-carousel` texts: role descriptions, slide names and buttons. */
  carousel: string;
  slide: string;
  slideOf: (position: number, total: number) => string;
  previousSlide: string;
  nextSlide: string;
  startRotation: string;
  stopRotation: string;
}

export const LG_I18N_DEFAULTS: LgI18n = {
  close: 'Close',
  dismiss: 'Dismiss',
  loading: 'Loading',
  noResults: 'No results',
  resultsCount: (count) => (count === 1 ? '1 result available' : `${String(count)} results available`),
  breadcrumbs: 'Breadcrumb',
  pagination: 'Pagination',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  page: (page) => `Page ${String(page)}`,
  notifications: 'Notifications',
  opensInNewTab: 'opens in a new tab',
  remove: 'Remove',
  tagAdded: (label) => `${label} added`,
  tagRemoved: (label) => `${label} removed`,
  theme: 'Theme',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeSystem: 'System',
  completed: 'completed',
  chooseFiles: 'Choose files',
  dropFiles: 'or drop them here',
  filesSelected: (count) => (count === 1 ? '1 file selected' : `${String(count)} files selected`),
  filesRejected: (names) => `Not an accepted file type: ${names}`,
  increase: 'Increase',
  decrease: 'Decrease',
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: "Couldn't copy. Select the text and copy it yourself.",
  undo: 'Undo',
  rangeMinimum: 'Minimum',
  rangeMaximum: 'Maximum',
  chooseDate: 'Choose date',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousYear: 'Previous year',
  nextYear: 'Next year',
  dayPlaceholder: 'dd',
  monthPlaceholder: 'mm',
  yearPlaceholder: 'yyyy',
  dateFormat: (pattern) => `Format: ${pattern}`,
  invalidDate: (pattern) => `Enter a date as ${pattern}.`,
  startDate: 'Start date',
  endDate: 'End date',
  chooseDates: 'Choose dates',
  endBeforeStart: 'The end date is before the start date.',
  carousel: 'carousel',
  slide: 'slide',
  slideOf: (position, total) => `${String(position)} of ${String(total)}`,
  previousSlide: 'Previous slide',
  nextSlide: 'Next slide',
  startRotation: 'Start slide show',
  stopRotation: 'Stop slide show',
};

export const LG_I18N = new InjectionToken<LgI18n>('LG_I18N', {
  providedIn: 'root',
  factory: () => LG_I18N_DEFAULTS,
});

/**
 * Overrides some or all built-in texts, e.g. `provideLgI18n({ close: 'Schließen' })`. Missing texts fall
 * back to English, so pass partial objects: new versions may add texts (see the changelog), and a complete
 * object provided directly as `LG_I18N` would miss them.
 */
export function provideLgI18n(texts: Partial<LgI18n>): Provider {
  return { provide: LG_I18N, useValue: { ...LG_I18N_DEFAULTS, ...texts } };
}
