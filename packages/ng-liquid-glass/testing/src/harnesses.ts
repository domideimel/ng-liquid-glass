import {
  ComponentHarness,
  HarnessPredicate,
  type BaseHarnessFilters,
  type ComponentHarnessConstructor,
  type TestKey,
} from '@angular/cdk/testing';

/** Filters by the visible text of the harness's host (or its label/title, as documented per harness). */
export interface LgTextFilters extends BaseHarnessFilters {
  /** Text, or a pattern, the text must match. */
  text?: string | RegExp;
}

function withText<T extends ComponentHarness>(
  harness: ComponentHarnessConstructor<T>,
  options: LgTextFilters,
  getText: (harness: T) => Promise<string>,
): HarnessPredicate<T> {
  return new HarnessPredicate(harness, options).addOption('text', options.text, async (h, text) =>
    HarnessPredicate.stringMatches(getText(h), text),
  );
}

/** `button[lgButton]` / `a[lgButton]`. Filter by `text`. */
export class LgButtonHarness extends ComponentHarness {
  static hostSelector = '[lgButton]';

  static with(options: LgTextFilters = {}): HarnessPredicate<LgButtonHarness> {
    return withText(LgButtonHarness, options, (h) => h.getText());
  }

  async getText(): Promise<string> {
    return (await this.host()).text();
  }

  async click(): Promise<void> {
    await (await this.host()).click();
  }

  /** Disabled natively, or through `aria-disabled` (links, loading buttons). */
  async isDisabled(): Promise<boolean> {
    const host = await this.host();
    return (await host.getProperty<boolean | undefined>('disabled')) === true || (await host.getAttribute('aria-disabled')) === 'true';
  }

  async isLoading(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-busy')) === 'true';
  }
}

/** One tab of `lg-tabs`. Filter by `text` (the tab's label). */
export class LgTabHarness extends ComponentHarness {
  static hostSelector = '[role="tab"]';

  static with(options: LgTextFilters = {}): HarnessPredicate<LgTabHarness> {
    return withText(LgTabHarness, options, (h) => h.getLabel());
  }

  async getLabel(): Promise<string> {
    return (await this.host()).text();
  }

  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getProperty<boolean | undefined>('disabled')) === true;
  }

  async select(): Promise<void> {
    await (await this.host()).click();
  }
}

/** `lg-tabs`. Filter by `text` (the tab list's accessible name). */
export class LgTabsHarness extends ComponentHarness {
  static hostSelector = 'lg-tabs';
  private readonly tablist = this.locatorFor('[role="tablist"]');

  static with(options: LgTextFilters = {}): HarnessPredicate<LgTabsHarness> {
    return withText(LgTabsHarness, options, (h) => h.getLabel());
  }

  async getLabel(): Promise<string> {
    return (await (await this.tablist()).getAttribute('aria-label')) ?? '';
  }

  async getTabs(filter: LgTextFilters = {}): Promise<LgTabHarness[]> {
    return this.locatorForAll(LgTabHarness.with(filter))();
  }

  async getSelectedTab(): Promise<LgTabHarness | null> {
    for (const tab of await this.getTabs()) {
      if (await tab.isSelected()) return tab;
    }
    return null;
  }

  async selectTab(filter: LgTextFilters): Promise<void> {
    await (await this.locatorFor(LgTabHarness.with(filter))()).select();
  }

  /** Text of the visible panel. */
  async getPanelText(): Promise<string> {
    const panels = await this.locatorForAll('[role="tabpanel"]')();
    for (const panel of panels) {
      if ((await panel.getProperty<boolean | undefined>('hidden')) !== true) return panel.text();
    }
    return '';
  }
}

/** `lg-combobox`. */
export class LgComboboxHarness extends ComponentHarness {
  static hostSelector = 'lg-combobox';
  private readonly input = this.locatorFor('input[role="combobox"]');

  async getValue(): Promise<string> {
    return (await this.input()).getProperty<string>('value');
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.input()).getAttribute('aria-expanded')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.input()).getProperty<boolean | undefined>('disabled')) === true;
  }

  /** Replaces the text, like a user typing it. */
  async enterText(text: string): Promise<void> {
    const input = await this.input();
    await input.clear();
    await input.sendKeys(text);
  }

  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.input()).click();
  }

  /** Texts of the suggestions currently shown. */
  async getOptions(): Promise<string[]> {
    const options = await this.locatorForAll('[role="option"]')();
    return Promise.all(options.map((option) => option.text()));
  }

  /** Opens the list if needed and clicks the first suggestion matching `text`. */
  async selectOption(text: string | RegExp): Promise<void> {
    await this.open();
    for (const option of await this.locatorForAll('[role="option"]')()) {
      if (await HarnessPredicate.stringMatches(option.text(), text)) {
        await option.click();
        return;
      }
    }
    throw new Error(`lg-combobox has no option matching ${String(text)}`);
  }

  async blur(): Promise<void> {
    await (await this.input()).blur();
  }
}

/** `lg-dialog`. Filter by `text` (the title). */
export class LgDialogHarness extends ComponentHarness {
  static hostSelector = 'lg-dialog';
  private readonly dialog = this.locatorFor('dialog');

  static with(options: LgTextFilters = {}): HarnessPredicate<LgDialogHarness> {
    return withText(LgDialogHarness, options, (h) => h.getTitle());
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.dialog()).getProperty<boolean | undefined>('open')) === true;
  }

  async getTitle(): Promise<string> {
    return (await this.locatorForOptional('[lgDialogTitle]')())?.text() ?? '';
  }

  async getText(): Promise<string> {
    return (await this.dialog()).text();
  }

  /**
   * Closes through the dialog's `lgDialogClose` button. (A synthetic Escape key doesn't close a native
   * `<dialog>`; test Escape in an e2e test.)
   */
  async close(): Promise<void> {
    const button = await this.locatorForOptional('button[lgDialogClose]')();
    if (!button) throw new Error('The dialog has no lgDialogClose button');
    await button.click();
  }
}

/** One item of an `lg-menu`. Filter by `text`. */
export class LgMenuItemHarness extends ComponentHarness {
  static hostSelector = '[role="menuitem"]';

  static with(options: LgTextFilters = {}): HarnessPredicate<LgMenuItemHarness> {
    return withText(LgMenuItemHarness, options, (h) => h.getText());
  }

  async getText(): Promise<string> {
    return (await this.host()).text();
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getProperty<boolean | undefined>('disabled')) === true;
  }

  async click(): Promise<void> {
    await (await this.host()).click();
  }
}

/** A menu, located through its trigger (`button[lgMenuTrigger]`). Filter by `text` (the trigger's text). */
export class LgMenuHarness extends ComponentHarness {
  static hostSelector = 'button[aria-haspopup="menu"]';

  static with(options: LgTextFilters = {}): HarnessPredicate<LgMenuHarness> {
    return withText(LgMenuHarness, options, (h) => h.getTriggerText());
  }

  async getTriggerText(): Promise<string> {
    return (await this.host()).text();
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-expanded')) === 'true';
  }

  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.host()).click();
  }

  async close(): Promise<void> {
    if (await this.isOpen()) await (await this.host()).click();
  }

  /** The items of the menu (it opens first). */
  async getItems(filter: LgTextFilters = {}): Promise<LgMenuItemHarness[]> {
    await this.open();
    const menuId = await (await this.host()).getAttribute('aria-controls');
    return this.documentRootLocatorFactory().locatorForAll(LgMenuItemHarness.with({ ...filter, ancestor: `#${menuId ?? ''}` }))();
  }

  /** Opens the menu and clicks the first item matching `filter`. */
  async clickItem(filter: LgTextFilters): Promise<void> {
    const [item] = await this.getItems(filter);
    if (!item) throw new Error(`The menu has no item matching ${String(filter.text)}`);
    await item.click();
  }
}

/** `lg-pagination`. */
export class LgPaginationHarness extends ComponentHarness {
  static hostSelector = 'lg-pagination';

  async getCurrentPage(): Promise<number> {
    const current = await this.locatorForOptional('button[aria-current="page"]')();
    return current ? Number(await current.text()) : 0;
  }

  /** Page numbers currently shown (gaps excluded). */
  async getVisiblePages(): Promise<number[]> {
    const buttons = await this.locatorForAll('li:not(:first-child):not(:last-child) button')();
    const numbers = await Promise.all(buttons.map(async (button) => Number(await button.text())));
    return numbers.filter((page) => !Number.isNaN(page) && page > 0);
  }

  async goToPage(page: number): Promise<void> {
    for (const button of await this.locatorForAll('li button')()) {
      if ((await button.text()).trim() === String(page)) {
        await button.click();
        return;
      }
    }
    throw new Error(`Page ${String(page)} is not shown`);
  }

  async next(): Promise<void> {
    await (await this.locatorFor('li:last-child button')()).click();
  }

  async previous(): Promise<void> {
    await (await this.locatorFor('li:first-child button')()).click();
  }

  async isNextDisabled(): Promise<boolean> {
    return (await (await this.locatorFor('li:last-child button')()).getAttribute('aria-disabled')) === 'true';
  }

  async isPreviousDisabled(): Promise<boolean> {
    return (await (await this.locatorFor('li:first-child button')()).getAttribute('aria-disabled')) === 'true';
  }
}

/** `details[lgAccordionItem]`. Filter by `text` (the summary). */
export class LgAccordionItemHarness extends ComponentHarness {
  static hostSelector = 'details[lgAccordionItem]';
  private readonly summary = this.locatorFor('summary');

  static with(options: LgTextFilters = {}): HarnessPredicate<LgAccordionItemHarness> {
    return withText(LgAccordionItemHarness, options, (h) => h.getTitle());
  }

  async getTitle(): Promise<string> {
    return (await this.summary()).text();
  }

  async isExpanded(): Promise<boolean> {
    return (await (await this.host()).getProperty<boolean | undefined>('open')) === true;
  }

  async toggle(): Promise<void> {
    await (await this.summary()).click();
  }

  async expand(): Promise<void> {
    if (!(await this.isExpanded())) await this.toggle();
  }

  async collapse(): Promise<void> {
    if (await this.isExpanded()) await this.toggle();
  }
}

/** `lg-alert`. Filter by `text` (the heading). */
export class LgAlertHarness extends ComponentHarness {
  static hostSelector = 'lg-alert';

  static with(options: LgTextFilters = {}): HarnessPredicate<LgAlertHarness> {
    return withText(LgAlertHarness, options, (h) => h.getHeading());
  }

  async getHeading(): Promise<string> {
    return (await this.locatorForOptional('[data-lg-part="heading"]')())?.text() ?? '';
  }

  async getText(): Promise<string> {
    return (await this.host()).text();
  }
}

/** One toast in `lg-toaster`. Filter by `text` (the message). */
export class LgToastHarness extends ComponentHarness {
  static hostSelector = 'lg-toast';

  static with(options: LgTextFilters = {}): HarnessPredicate<LgToastHarness> {
    return withText(LgToastHarness, options, (h) => h.getMessage());
  }

  async getMessage(): Promise<string> {
    return (await this.locatorFor('[data-lg-part="message"]')()).text();
  }

  async getActionLabel(): Promise<string | null> {
    return (await this.locatorForOptional('[data-lg-part="action"]')())?.text() ?? null;
  }

  async clickAction(): Promise<void> {
    const action = await this.locatorForOptional('[data-lg-part="action"]')();
    if (!action) throw new Error('The toast has no action');
    await action.click();
  }

  async dismiss(): Promise<void> {
    await (await this.locatorFor('[data-lg-part="dismiss"]')()).click();
  }
}

/** `lg-form-field`. Filter by `text` (the label). */
export class LgFormFieldHarness extends ComponentHarness {
  static hostSelector = 'lg-form-field';

  static with(options: LgTextFilters = {}): HarnessPredicate<LgFormFieldHarness> {
    return withText(LgFormFieldHarness, options, (h) => h.getLabel());
  }

  /** The label text, without the required `*`. */
  async getLabel(): Promise<string> {
    const label = await this.locatorForOptional('label')();
    return label ? (await label.text()).replace(/\s*\*$/, '') : '';
  }

  async getHints(): Promise<string[]> {
    const hints = await this.locatorForAll('lg-hint')();
    return Promise.all(hints.map((hint) => hint.text()));
  }

  /** The error messages currently shown. */
  async getErrors(): Promise<string[]> {
    const errors = await this.locatorForAll('[aria-live] p, lg-error')();
    return Promise.all(errors.map((error) => error.text()));
  }

  async isRequired(): Promise<boolean> {
    return (await this.locatorForOptional('label span[aria-hidden="true"]')()) !== null;
  }

  async isInvalid(): Promise<boolean> {
    const control = await this.locatorForOptional('[aria-invalid="true"]')();
    return control !== null;
  }
}

/** `lg-select`. */
export class LgSelectHarness extends ComponentHarness {
  static hostSelector = 'lg-select';
  private readonly button = this.locatorFor('button[role="combobox"]');

  /** The selected option's text, or the placeholder. */
  async getValueText(): Promise<string> {
    return (await this.button()).text();
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.button()).getAttribute('aria-expanded')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.button()).getProperty<boolean | undefined>('disabled')) === true;
  }

  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.button()).click();
  }

  /** Main texts of the options (opens the list). */
  async getOptions(): Promise<string[]> {
    await this.open();
    const options = await this.locatorForAll('[role="option"] [data-lg-part="label"]')();
    return Promise.all(options.map((option) => option.text()));
  }

  /** Opens the list and clicks the first option whose text matches. */
  async selectOption(text: string | RegExp): Promise<void> {
    await this.open();
    const options = await this.locatorForAll('[role="option"]')();
    const labels = await this.locatorForAll('[role="option"] [data-lg-part="label"]')();
    for (const [index, label] of labels.entries()) {
      if (await HarnessPredicate.stringMatches(label.text(), text)) {
        await options[index]?.click();
        return;
      }
    }
    throw new Error(`lg-select has no option matching ${String(text)}`);
  }
}

/** `lg-listbox`. */
export class LgListboxHarness extends ComponentHarness {
  static hostSelector = 'lg-listbox';
  private readonly listbox = this.locatorFor('[role="listbox"]');

  async isMultiple(): Promise<boolean> {
    return (await (await this.listbox()).getAttribute('aria-multiselectable')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.listbox()).getAttribute('aria-disabled')) === 'true';
  }

  /** Main texts of the options. */
  async getOptions(): Promise<string[]> {
    const labels = await this.locatorForAll('[role="option"] [data-lg-part="label"]')();
    return Promise.all(labels.map((label) => label.text()));
  }

  /** Main texts of the selected options. */
  async getSelected(): Promise<string[]> {
    const labels = await this.locatorForAll('[role="option"][aria-selected="true"] [data-lg-part="label"]')();
    return Promise.all(labels.map((label) => label.text()));
  }

  /** Clicks the first option whose text matches: selects it, or with `multiple` toggles it. */
  async clickOption(text: string | RegExp): Promise<void> {
    const options = await this.locatorForAll('[role="option"]')();
    const labels = await this.locatorForAll('[role="option"] [data-lg-part="label"]')();
    for (const [index, label] of labels.entries()) {
      if (await HarnessPredicate.stringMatches(label.text(), text)) {
        await options[index]?.click();
        return;
      }
    }
    throw new Error(`lg-listbox has no option matching ${String(text)}`);
  }
}

/** `lg-range-slider`. */
export class LgRangeSliderHarness extends ComponentHarness {
  static hostSelector = 'lg-range-slider';
  private readonly thumbs = this.locatorForAll('input[type="range"]');

  /** The current `[start, end]`. */
  async getValue(): Promise<[number, number]> {
    const [start, end] = await this.thumbs();
    return [Number(await start?.getProperty<string>('value')), Number(await end?.getProperty<string>('value'))];
  }

  async isDisabled(): Promise<boolean> {
    const [start] = await this.thumbs();
    return (await start?.getProperty<boolean>('disabled')) === true;
  }

  /** Moves the start thumb, as dragging it would (it stops at the end thumb). */
  async setStart(value: number): Promise<void> {
    await this.setThumb(0, value);
  }

  /** Moves the end thumb, as dragging it would (it stops at the start thumb). */
  async setEnd(value: number): Promise<void> {
    await this.setThumb(1, value);
  }

  private async setThumb(index: number, value: number): Promise<void> {
    const thumb = (await this.thumbs())[index];
    if (!thumb) throw new Error('lg-range-slider has no thumbs');
    await thumb.setInputValue(String(value));
    await thumb.dispatchEvent('input');
  }
}

/** `button[lgDisclosure]` and the `lg-disclosure-panel` it controls. Filter by `text`. */
export class LgDisclosureHarness extends ComponentHarness {
  static hostSelector = 'button[data-lg-disclosure]';

  /** Finds a disclosure by its button's text. */
  static with(options: LgTextFilters = {}): HarnessPredicate<LgDisclosureHarness> {
    return withText(LgDisclosureHarness, options, (h) => h.getText());
  }

  async getText(): Promise<string> {
    return (await this.host()).text();
  }

  async isExpanded(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-expanded')) === 'true';
  }

  async toggle(): Promise<void> {
    await (await this.host()).click();
  }

  async expand(): Promise<void> {
    if (!(await this.isExpanded())) await this.toggle();
  }

  async collapse(): Promise<void> {
    if (await this.isExpanded()) await this.toggle();
  }

  /** The text of the panel the button controls. */
  async getPanelText(): Promise<string> {
    const id = await (await this.host()).getAttribute('aria-controls');
    const panel = await this.documentRootLocatorFactory().locatorFor(`#${id ?? ''}`)();
    return panel.text();
  }
}

/** `lg-date-picker`. */
export class LgDatePickerHarness extends ComponentHarness {
  static hostSelector = 'lg-date-picker';
  private readonly input = this.locatorFor('input');
  private readonly button = this.locatorFor('button[aria-haspopup="dialog"]');

  /** The text in the field, as the user sees it (e.g. `11/22/2033`). */
  async getText(): Promise<string> {
    return (await this.input()).getProperty<string>('value');
  }

  /** Types a date into the field and leaves it, as a user would. */
  async setText(text: string): Promise<void> {
    const input = await this.input();
    await input.clear();
    if (text) await input.sendKeys(text);
    await input.dispatchEvent('change');
    await input.blur();
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.input()).getAttribute('aria-invalid')) === 'true';
  }

  async isCalendarOpen(): Promise<boolean> {
    return (await (await this.button()).getAttribute('aria-expanded')) === 'true';
  }

  async openCalendar(): Promise<void> {
    if (!(await this.isCalendarOpen())) await (await this.button()).click();
  }

  /** Opens the calendar and clicks the day with this ISO date (`2033-11-22`) in the month shown. */
  async pickDate(date: string): Promise<void> {
    await this.openCalendar();
    const day = await this.locatorForOptional(`[data-date="${date}"]`)();
    if (!day) throw new Error(`lg-date-picker shows no day ${date}`);
    await day.click();
  }
}

/** `lg-date-range-picker`. */
export class LgDateRangePickerHarness extends ComponentHarness {
  static hostSelector = 'lg-date-range-picker';
  private readonly inputs = this.locatorForAll('input');
  private readonly button = this.locatorFor('button[aria-haspopup="dialog"]');

  /** The texts of the start and end fields, as the user sees them. */
  async getTexts(): Promise<[string, string]> {
    const [start, end] = await this.inputs();
    return [(await start?.getProperty<string>('value')) ?? '', (await end?.getProperty<string>('value')) ?? ''];
  }

  /** Types into both fields and leaves them, as a user would. */
  async setTexts(start: string, end: string): Promise<void> {
    const fields = await this.inputs();
    for (const [index, text] of [start, end].entries()) {
      const field = fields[index];
      if (!field) continue;
      await field.clear();
      if (text) await field.sendKeys(text);
      await field.dispatchEvent('change');
      await field.blur();
    }
  }

  async isInvalid(): Promise<boolean> {
    const states = await Promise.all((await this.inputs()).map((field) => field.getAttribute('aria-invalid')));
    return states.includes('true');
  }

  /** Opens the calendar and clicks the start and end days (ISO dates in the month shown). */
  async pickRange(start: string, end: string): Promise<void> {
    const button = await this.button();
    if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
    for (const date of [start, end]) {
      const day = await this.locatorForOptional(`[data-date="${date}"]`)();
      if (!day) throw new Error(`lg-date-range-picker shows no day ${date}`);
      await day.click();
    }
  }
}

/** `lg-splitter`. */
export class LgSplitterHarness extends ComponentHarness {
  static hostSelector = 'lg-splitter';
  private readonly separator = this.locatorFor('[role="separator"]');

  /** The start pane's share, in percent. */
  async getPosition(): Promise<number> {
    return Number(await (await this.separator()).getAttribute('aria-valuenow'));
  }

  /** Presses a key on the separator, e.g. `TestKey.RIGHT_ARROW`, `TestKey.HOME` or `TestKey.ENTER`. */
  async press(key: TestKey): Promise<void> {
    const separator = await this.separator();
    await separator.focus();
    await separator.sendKeys(key);
  }
}

/** `lg-carousel`. */
export class LgCarouselHarness extends ComponentHarness {
  static hostSelector = 'lg-carousel';
  private readonly pickers = this.locatorForAll('[data-lg-part="picker"]');

  /** The current slide, 0-based. */
  async getIndex(): Promise<number> {
    const states = await Promise.all((await this.pickers()).map((picker) => picker.getAttribute('aria-current')));
    return states.indexOf('true');
  }

  /** The text of the slide shown. */
  async getSlideText(): Promise<string> {
    return (await this.locatorFor('[lgSlide]:not([hidden])')()).text();
  }

  async next(): Promise<void> {
    await (await this.locatorFor('[data-lg-part="next"]')()).click();
  }

  async previous(): Promise<void> {
    await (await this.locatorFor('[data-lg-part="previous"]')()).click();
  }

  /** Clicks the button of the slide at `index` (0-based). */
  async goTo(index: number): Promise<void> {
    const picker = (await this.pickers())[index];
    if (!picker) throw new Error(`lg-carousel has no slide ${String(index)}`);
    await picker.click();
  }

  /** Whether automatic rotation is switched on (it still pauses while hovered or focused). */
  async isRotating(): Promise<boolean> {
    return (await (await this.host()).getAttribute('data-lg-autoplay')) === 'on';
  }

  /** Stops or starts automatic rotation. */
  async toggleRotation(): Promise<void> {
    await (await this.locatorFor('[data-lg-part="rotation"]')()).click();
  }
}

/** `table[lgDataGrid]`. */
export class LgDataGridHarness extends ComponentHarness {
  static hostSelector = 'table[data-lg-data-grid]';

  /** The texts of the body rows' cells, row by row. */
  async getRows(): Promise<string[][]> {
    const rows = await this.locatorForAll('tbody tr')();
    return Promise.all(
      rows.map(async (row) => {
        const index = await row.getProperty<number>('sectionRowIndex');
        const cells = await this.locatorForAll(`tbody tr:nth-child(${String(index + 1)}) > td`)();
        return Promise.all(cells.map((cell) => cell.text()));
      }),
    );
  }

  /** The texts of the selected rows' first cells. */
  async getSelected(): Promise<string[]> {
    const cells = await this.locatorForAll('tr[aria-selected="true"] > :first-child')();
    return Promise.all(cells.map((cell) => cell.text()));
  }

  /** Clicks the first cell of the body row at `index` (0-based): with row selection, selects it. */
  async clickRow(index: number): Promise<void> {
    const cell = await this.locatorForOptional(`tbody tr:nth-child(${String(index + 1)}) > :first-child`)();
    if (!cell) throw new Error(`The grid has no row ${String(index)}`);
    await cell.click();
  }
}

/** `lg-tag-input`. */
export class LgTagInputHarness extends ComponentHarness {
  static hostSelector = 'lg-tag-input';
  private readonly input = this.locatorFor('input');

  async getTags(): Promise<string[]> {
    const tags = await this.locatorForAll('lg-tag [data-lg-part="text"]')();
    return Promise.all(tags.map((tag) => tag.text()));
  }

  /** Types the text and presses Enter. */
  async addTag(text: string): Promise<void> {
    const input = await this.input();
    await input.sendKeys(text);
    await input.dispatchEvent('keydown', { key: 'Enter' });
  }

  /** Clicks the remove button of the first tag with this text. */
  async removeTag(text: string): Promise<void> {
    const labels = await this.locatorForAll('lg-tag [data-lg-part="text"]')();
    const buttons = await this.locatorForAll('lg-tag [data-lg-part="remove"]')();
    for (const [index, label] of labels.entries()) {
      if ((await label.text()) === text) {
        await buttons[index]?.click();
        return;
      }
    }
    throw new Error(`lg-tag-input has no tag "${text}"`);
  }
}

/** A popover, located through its trigger (`button[lgPopoverTrigger]`). Filter by `text` (the trigger's text). */
export class LgPopoverHarness extends ComponentHarness {
  static hostSelector = 'button[aria-haspopup="dialog"]';

  static with(options: LgTextFilters = {}): HarnessPredicate<LgPopoverHarness> {
    return withText(LgPopoverHarness, options, (h) => h.getTriggerText());
  }

  async getTriggerText(): Promise<string> {
    return (await this.host()).text();
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-expanded')) === 'true';
  }

  /** Toggles the popover through its trigger. */
  async toggle(): Promise<void> {
    await (await this.host()).click();
  }

  /** Text content of the popover. */
  async getText(): Promise<string> {
    const id = await (await this.host()).getAttribute('aria-controls');
    return (await this.documentRootLocatorFactory().locatorFor(`#${id ?? ''}`)()).text();
  }
}

/** One node of `lg-tree`. Filter by `text` (its label). */
export class LgTreeItemHarness extends ComponentHarness {
  static hostSelector = '[role="treeitem"]';
  private readonly row = this.locatorFor(':scope > [data-lg-part="row"]');

  static with(options: LgTextFilters = {}): HarnessPredicate<LgTreeItemHarness> {
    return withText(LgTreeItemHarness, options, (h) => h.getLabel());
  }

  async getLabel(): Promise<string> {
    return (await this.row()).text();
  }

  async getLevel(): Promise<number> {
    return Number(await (await this.host()).getAttribute('aria-level'));
  }

  /** `null` for a node without children. */
  async isExpanded(): Promise<boolean | null> {
    const expanded = await (await this.host()).getAttribute('aria-expanded');
    return expanded === null ? null : expanded === 'true';
  }

  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
  }

  /** Selects the node, like a click on its label. */
  async click(): Promise<void> {
    await (await this.row()).click();
  }

  /** Expands or collapses the node through its arrow. */
  async toggle(): Promise<void> {
    const toggle = await this.locatorForOptional(':scope > [data-lg-part="row"] [data-lg-part="toggle"]')();
    if (!toggle) throw new Error('The tree node has no children to toggle');
    await toggle.click();
  }
}

/** `lg-tree`. Filter by `text` (its accessible name). */
export class LgTreeHarness extends ComponentHarness {
  static hostSelector = 'lg-tree';

  static with(options: LgTextFilters = {}): HarnessPredicate<LgTreeHarness> {
    return withText(LgTreeHarness, options, async (h) => (await (await h.locatorFor('[role="tree"]')()).getAttribute('aria-label')) ?? '');
  }

  /** The visible nodes, in order. */
  async getItems(filter: LgTextFilters = {}): Promise<LgTreeItemHarness[]> {
    return this.locatorForAll(LgTreeItemHarness.with(filter))();
  }

  async getSelectedLabel(): Promise<string | null> {
    for (const item of await this.getItems()) {
      if (await item.isSelected()) return item.getLabel();
    }
    return null;
  }
}

/** `lg-number-field`. */
export class LgNumberFieldHarness extends ComponentHarness {
  static hostSelector = 'lg-number-field';
  private readonly input = this.locatorFor('[role="spinbutton"]');

  /** The current value, or `null` when empty. */
  async getValue(): Promise<number | null> {
    const now = await (await this.input()).getAttribute('aria-valuenow');
    return now === null ? null : Number(now);
  }

  async getValueText(): Promise<string | null> {
    return (await this.input()).getAttribute('aria-valuetext');
  }

  /** Types a value and applies it with Enter; an empty string clears the field. */
  async setValue(value: number | string): Promise<void> {
    const input = await this.input();
    await input.clear();
    if (String(value) !== '') await input.sendKeys(String(value));
    await input.dispatchEvent('keydown', { key: 'Enter' });
  }

  async increment(): Promise<void> {
    await this.press('increase');
  }

  async decrement(): Promise<void> {
    await this.press('decrease');
  }

  private async press(part: 'increase' | 'decrease'): Promise<void> {
    const button = await this.locatorFor(`[data-lg-part="${part}"]`)();
    await button.dispatchEvent('pointerdown', { button: 0 });
    await button.dispatchEvent('pointerup');
  }
}
