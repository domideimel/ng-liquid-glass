import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LgDataGrid, LgDataGridRow } from '@domideimel/ng-liquid-glass/data-grid';
import { LgCarousel, LgSlide } from '@domideimel/ng-liquid-glass/carousel';
import { LgDatePicker } from '@domideimel/ng-liquid-glass/date-picker';
import { type LgDateRange, LgDateRangePicker } from '@domideimel/ng-liquid-glass/date-range-picker';
import { LgDisclosure, LgDisclosurePanel } from '@domideimel/ng-liquid-glass/disclosure';
import { LgListbox } from '@domideimel/ng-liquid-glass/listbox';
import { LgNumberField } from '@domideimel/ng-liquid-glass/number-field';
import { LgPopover, LgPopoverTrigger } from '@domideimel/ng-liquid-glass/popover';
import { type LgRange, LgRangeSlider } from '@domideimel/ng-liquid-glass/range-slider';
import { LgSelect } from '@domideimel/ng-liquid-glass/select';
import { LgSplitter } from '@domideimel/ng-liquid-glass/splitter';
import { LgTagInput } from '@domideimel/ng-liquid-glass/tag';
import { LgTree, type LgTreeNode } from '@domideimel/ng-liquid-glass/tree';
import {
  LgCarouselHarness,
  LgDataGridHarness,
  LgDatePickerHarness,
  LgDateRangePickerHarness,
  LgDisclosureHarness,
  LgListboxHarness,
  LgNumberFieldHarness,
  LgPopoverHarness,
  LgRangeSliderHarness,
  LgSelectHarness,
  LgSplitterHarness,
  LgTagInputHarness,
  LgTreeHarness,
} from './harnesses';

@Component({
  imports: [
    LgCarousel,
    LgDataGrid,
    LgDataGridRow,
    LgDatePicker,
    LgDateRangePicker,
    LgDisclosure,
    LgDisclosurePanel,
    LgListbox,
    LgNumberField,
    LgPopover,
    LgPopoverTrigger,
    LgRangeSlider,
    LgSelect,
    LgSlide,
    LgSplitter,
    LgTagInput,
    LgTree,
  ],
  template: `
    <lg-number-field min="1" max="8" [valueText]="bars" [(value)]="count" />
    <label for="plan">Plan</label>
    <lg-select placeholder="Choose" [options]="plans" [(value)]="plan" />
    <label for="tags">Tags</label>
    <lg-tag-input [(value)]="tags" />
    <button type="button" [lgPopoverTrigger]="info">Info</button>
    <lg-popover #info label="Info">Version 2</lg-popover>
    <lg-tree label="Files" [nodes]="files" [(value)]="file" [(expanded)]="expanded" />
    <lg-listbox label="Days" multiple [options]="days" [(value)]="chosenDays" />
    <lg-range-slider label="Price" [(value)]="price" />
    <label for="arrival">Arrival</label>
    <lg-date-picker id="arrival" [(value)]="arrival" />
    <table lgDataGrid aria-label="People" rowSelection="multiple" [(selection)]="people">
      <tbody>
        <tr lgDataGridRow value="ada">
          <td>Ada</td>
          <td>Math</td>
        </tr>
        <tr lgDataGridRow value="grace">
          <td>Grace</td>
          <td>Navy</td>
        </tr>
      </tbody>
    </table>
    <lg-carousel label="Slides" autoplay="60000"
      ><div lgSlide>One</div>
      <div lgSlide>Two</div></lg-carousel
    >
    <lg-splitter label="Files" min="20" [(position)]="split"
      ><div lgSplitterStart>A</div>
      <div lgSplitterEnd>B</div></lg-splitter
    >
    <lg-date-range-picker label="Stay" [(value)]="stay" />
    <button type="button" [lgDisclosure]="more">More</button>
    <lg-disclosure-panel #more>Hidden details</lg-disclosure-panel>
  `,
})
class Host {
  readonly count = signal<number | null>(4);
  readonly bars = (value: number): string => `${String(value)} bars`;
  readonly plans = ['Free', 'Pro', 'Team'];
  readonly plan = signal<string | null>(null);
  readonly tags = signal<readonly string[]>(['a']);
  readonly files: LgTreeNode[] = [
    { label: 'src', value: 'src', children: [{ label: 'main.ts', value: 'main.ts' }] },
    { label: 'README.md', value: 'README.md' },
  ];
  readonly file = signal<string | null>(null);
  readonly expanded = signal<readonly string[]>([]);
  readonly days = ['Mon', 'Tue', 'Wed'];
  readonly chosenDays = signal<string | readonly string[] | null>(['Tue']);
  readonly price = signal<LgRange>([20, 80]);
  readonly arrival = signal<string | null>('2033-11-22');
  readonly people = signal<readonly unknown[]>([]);
  readonly split = signal(50);
  readonly stay = signal<LgDateRange | null>(['2033-11-20', '2033-11-24']);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  const loader = TestbedHarnessEnvironment.loader(fixture);
  await fixture.whenStable();
  return { host: fixture.componentInstance, loader };
}

describe('testing harnesses (selection and disclosure)', () => {
  it('select: options, selection and value text', async () => {
    const { host, loader } = await setup();
    const select = await loader.getHarness(LgSelectHarness);
    expect(await select.getValueText()).toBe('Choose');
    expect(await select.getOptions()).toEqual(['Free', 'Pro', 'Team']);
    expect(await select.isOpen()).toBe(true);
    await select.selectOption('Pro');
    expect(host.plan()).toBe('Pro');
    expect(await select.getValueText()).toBe('Pro');
    expect(await select.isDisabled()).toBe(false);
    await expect(select.selectOption('Gold')).rejects.toThrow('no option');
  });

  it('listbox: options, selection and toggling', async () => {
    const { host, loader } = await setup();
    const listbox = await loader.getHarness(LgListboxHarness);
    expect(await listbox.isMultiple()).toBe(true);
    expect(await listbox.isDisabled()).toBe(false);
    expect(await listbox.getOptions()).toEqual(['Mon', 'Tue', 'Wed']);
    expect(await listbox.getSelected()).toEqual(['Tue']);
    await listbox.clickOption('Wed');
    expect(host.chosenDays()).toEqual(['Tue', 'Wed']);
    await listbox.clickOption(/^Tu/);
    expect(await listbox.getSelected()).toEqual(['Wed']);
    await expect(listbox.clickOption('Sun')).rejects.toThrow('no option');
  });

  it('range slider: read and move the thumbs', async () => {
    const { host, loader } = await setup();
    const slider = await loader.getHarness(LgRangeSliderHarness);
    expect(await slider.getValue()).toEqual([20, 80]);
    expect(await slider.isDisabled()).toBe(false);
    await slider.setStart(30);
    await slider.setEnd(10);
    expect(host.price()).toEqual([30, 30]);
    expect(await slider.getValue()).toEqual([30, 30]);
  });

  it('disclosure: expand, collapse and read the panel', async () => {
    const { loader } = await setup();
    const disclosure = await loader.getHarness(LgDisclosureHarness.with({ text: 'More' }));
    expect(await disclosure.isExpanded()).toBe(false);
    await disclosure.expand();
    await disclosure.expand();
    expect(await disclosure.isExpanded()).toBe(true);
    expect(await disclosure.getPanelText()).toBe('Hidden details');
    await disclosure.collapse();
    await disclosure.collapse();
    expect(await disclosure.isExpanded()).toBe(false);
  });

  it('date picker: type, read and pick dates', async () => {
    const { host, loader } = await setup();
    const picker = await loader.getHarness(LgDatePickerHarness);
    expect(await picker.getText()).toBe('11/22/2033');
    await picker.setText('12/24/2033');
    expect(host.arrival()).toBe('2033-12-24');
    await picker.setText('soon');
    expect(await picker.isInvalid()).toBe(true);
    await picker.setText('');
    expect(host.arrival()).toBeNull();
    expect(await picker.isInvalid()).toBe(false);

    host.arrival.set('2033-11-22');
    await picker.pickDate('2033-11-25');
    expect(host.arrival()).toBe('2033-11-25');
    expect(await picker.getText()).toBe('11/25/2033');
    await expect(picker.pickDate('2040-01-01')).rejects.toThrow('no day');
  });

  it('date range picker: type, read and pick ranges', async () => {
    const { host, loader } = await setup();
    const picker = await loader.getHarness(LgDateRangePickerHarness);
    expect(await picker.getTexts()).toEqual(['11/20/2033', '11/24/2033']);
    await picker.setTexts('12/20/2033', '12/24/2033');
    expect(host.stay()).toEqual(['2033-12-20', '2033-12-24']);
    await picker.setTexts('soon', '12/24/2033');
    expect(await picker.isInvalid()).toBe(true);
    await picker.setTexts('', '');
    expect(host.stay()).toBeNull();

    host.stay.set(['2033-11-20', '2033-11-24']);
    await picker.pickRange('2033-11-08', '2033-11-02');
    expect(host.stay()).toEqual(['2033-11-02', '2033-11-08']);
    await expect(picker.pickRange('2040-01-01', '2040-01-02')).rejects.toThrow('no day');
  });

  it('splitter: read and move the separator', async () => {
    const { host, loader } = await setup();
    const splitter = await loader.getHarness(LgSplitterHarness);
    expect(await splitter.getPosition()).toBe(50);
    await splitter.press(TestKey.RIGHT_ARROW);
    expect(host.split()).toBe(55);
    await splitter.press(TestKey.HOME);
    expect(await splitter.getPosition()).toBe(20);
  });

  it('carousel: read and move slides, toggle rotation', async () => {
    const { loader } = await setup();
    const carousel = await loader.getHarness(LgCarouselHarness);
    expect(await carousel.getIndex()).toBe(0);
    expect(await carousel.getSlideText()).toBe('One');
    await carousel.next();
    expect(await carousel.getSlideText()).toBe('Two');
    await carousel.previous();
    expect(await carousel.getIndex()).toBe(0);
    await carousel.goTo(1);
    expect(await carousel.getIndex()).toBe(1);
    await expect(carousel.goTo(5)).rejects.toThrow('no slide');
    expect(await carousel.isRotating()).toBe(true);
    await carousel.toggleRotation();
    expect(await carousel.isRotating()).toBe(false);
  });

  it('data grid: rows, selection by click', async () => {
    const { host, loader } = await setup();
    const grid = await loader.getHarness(LgDataGridHarness);
    expect(await grid.getRows()).toEqual([
      ['Ada', 'Math'],
      ['Grace', 'Navy'],
    ]);
    await grid.clickRow(1);
    expect(host.people()).toEqual(['grace']);
    expect(await grid.getSelected()).toEqual(['Grace']);
    await expect(grid.clickRow(5)).rejects.toThrow('no row');
  });

  it('tag input: add and remove tags', async () => {
    const { host, loader } = await setup();
    const tags = await loader.getHarness(LgTagInputHarness);
    await tags.addTag('b');
    expect(await tags.getTags()).toEqual(['a', 'b']);
    await tags.removeTag('a');
    expect(host.tags()).toEqual(['b']);
    await expect(tags.removeTag('z')).rejects.toThrow('no tag');
  });

  it('popover: toggle and read its content', async () => {
    const { loader } = await setup();
    const popover = await loader.getHarness(LgPopoverHarness.with({ text: 'Info' }));
    await popover.toggle();
    // The browser fires the popover's toggle event asynchronously.
    await expect.poll(() => popover.isOpen()).toBe(true);
    expect(await popover.getText()).toBe('Version 2');
  });

  it('tree: items, levels, expansion and selection', async () => {
    const { host, loader } = await setup();
    const tree = await loader.getHarness(LgTreeHarness.with({ text: 'Files' }));
    expect(await tree.getItems()).toHaveLength(2);
    const [src] = await tree.getItems({ text: 'src' });
    expect(await src?.isExpanded()).toBe(false);
    await src?.toggle();
    expect(host.expanded()).toEqual(['src']);
    expect(host.file()).toBeNull();
    const [main] = await tree.getItems({ text: 'main.ts' });
    expect(await main?.getLevel()).toBe(2);
    expect(await main?.isExpanded()).toBeNull();
    await expect(main?.toggle()).rejects.toThrow('no children');
    await main?.click();
    expect(await tree.getSelectedLabel()).toBe('main.ts');
    expect(host.file()).toBe('main.ts');
  });

  it('number field: value, value text, set, increment and decrement', async () => {
    const { host, loader } = await setup();
    const field = await loader.getHarness(LgNumberFieldHarness);
    expect(await field.getValue()).toBe(4);
    expect(await field.getValueText()).toBe('4 bars');
    await field.increment();
    expect(host.count()).toBe(5);
    await field.decrement();
    await field.decrement();
    expect(host.count()).toBe(3);
    await field.setValue(20);
    expect(host.count()).toBe(8);
    await field.setValue('');
    expect(await field.getValue()).toBeNull();
  });
});
