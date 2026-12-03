// The app that the SSR smoke test (tools/ssr-smoke.mjs) renders on the server and the hydration test
// (tools/hydration-test.mjs) hydrates in the browser: one instance of every component. Plain JavaScript, compiled
// JIT at runtime, so both run it against the built package without a build step of their own.
import { Component, signal } from '@angular/core';
import * as core from '@domideimel/ng-liquid-glass';
import { LgAccordionItem } from '@domideimel/ng-liquid-glass/accordion';
import { LgAlert } from '@domideimel/ng-liquid-glass/alert';
import { LgAvatar } from '@domideimel/ng-liquid-glass/avatar';
import { LgBadge } from '@domideimel/ng-liquid-glass/badge';
import { LgBreadcrumbs } from '@domideimel/ng-liquid-glass/breadcrumbs';
import { LgButton } from '@domideimel/ng-liquid-glass/button';
import { LgCard, LgCardActions, LgCardHeader } from '@domideimel/ng-liquid-glass/card';
import { LgCarousel, LgSlide } from '@domideimel/ng-liquid-glass/carousel';
import { LgCombobox } from '@domideimel/ng-liquid-glass/combobox';
import { LgCalendar } from '@domideimel/ng-liquid-glass/calendar';
import { LgDataGrid, LgDataGridRow } from '@domideimel/ng-liquid-glass/data-grid';
import { LgDatePicker } from '@domideimel/ng-liquid-glass/date-picker';
import { LgDateRangePicker } from '@domideimel/ng-liquid-glass/date-range-picker';
import { LgDialog, LgDialogClose, LgDialogTitle } from '@domideimel/ng-liquid-glass/dialog';
import { LgDisclosure, LgDisclosurePanel } from '@domideimel/ng-liquid-glass/disclosure';
import * as forms from '@domideimel/ng-liquid-glass/forms';
import * as layout from '@domideimel/ng-liquid-glass/layout';
import { LgMenu, LgMenuItem, LgMenuTrigger } from '@domideimel/ng-liquid-glass/menu';
import { LgPagination } from '@domideimel/ng-liquid-glass/pagination';
import { LgMeter, LgProgress, LgSpinner } from '@domideimel/ng-liquid-glass/progress';
import { LgSkeleton } from '@domideimel/ng-liquid-glass/skeleton';
import { LgTab, LgTabPanel, LgTabs } from '@domideimel/ng-liquid-glass/tabs';
import { LgToasterRegion } from '@domideimel/ng-liquid-glass/toast';
import { LgTooltip } from '@domideimel/ng-liquid-glass/tooltip';
import { LgSeparator } from '@domideimel/ng-liquid-glass/separator';
import { LgLink, LgUrlText } from '@domideimel/ng-liquid-glass/link';
import { LgKbd } from '@domideimel/ng-liquid-glass/kbd';
import { LgTag, LgTagInput } from '@domideimel/ng-liquid-glass/tag';
import { LgSegment, LgSegmented, LgToggle } from '@domideimel/ng-liquid-glass/segmented';
import { LgToolbar } from '@domideimel/ng-liquid-glass/toolbar';
import { LgSortHeader, LgTable, LgTableScroll } from '@domideimel/ng-liquid-glass/table';
import { LgPopover, LgPopoverTrigger } from '@domideimel/ng-liquid-glass/popover';
import { LgThemeSwitcher } from '@domideimel/ng-liquid-glass/theme';
import { LgSplitter } from '@domideimel/ng-liquid-glass/splitter';
import { LgStepper } from '@domideimel/ng-liquid-glass/stepper';
import { LgSelect } from '@domideimel/ng-liquid-glass/select';
import { LgNav, LgNavGroup, LgNavLink } from '@domideimel/ng-liquid-glass/navigation';
import { LgFileDrop, LgFileInput } from '@domideimel/ng-liquid-glass/file-input';
import { LgTree } from '@domideimel/ng-liquid-glass/tree';
import { LgNumberField } from '@domideimel/ng-liquid-glass/number-field';
import { LgOutput } from '@domideimel/ng-liquid-glass/output';
import { LgInlineUndo, LgList, LgListActions, LgListItem } from '@domideimel/ng-liquid-glass/list';
import { LgListbox } from '@domideimel/ng-liquid-glass/listbox';
import { LgRangeSlider } from '@domideimel/ng-liquid-glass/range-slider';
import { LgCopyButton } from '@domideimel/ng-liquid-glass/copy-button';

export class App {
  open = signal(false);
  tab = signal('one');
  page = signal(2);
  languages = ['English', 'German', 'Spanish'];
  sort = signal({ active: 'name', direction: 'ascending' });
  files = [{ label: 'src', value: 'src', children: [{ label: 'main.ts', value: 'main.ts' }] }];
  expanded = signal(['src']);
}
Component({
  selector: 'ssr-app',
  imports: [
    core.LgSkipLink,
    core.LgVisuallyHidden,
    LgAccordionItem,
    LgAlert,
    LgAvatar,
    LgBadge,
    LgBreadcrumbs,
    LgButton,
    LgCard,
    LgCardActions,
    LgCardHeader,
    LgCombobox,
    LgDialog,
    LgDialogClose,
    LgDialogTitle,
    forms.LgFormField,
    forms.LgLabel,
    forms.LgHint,
    forms.LgInput,
    forms.LgCheckbox,
    forms.LgRadio,
    forms.LgSwitch,
    forms.LgSlider,
    forms.LgChoice,
    forms.LgFieldset,
    layout.LgGrid,
    layout.LgCol,
    layout.LgContainer,
    layout.LgStack,
    layout.LgCluster,
    LgMenu,
    LgMenuItem,
    LgMenuTrigger,
    LgPagination,
    LgMeter,
    LgProgress,
    LgSpinner,
    LgSkeleton,
    LgTab,
    LgTabPanel,
    LgTabs,
    LgToasterRegion,
    LgTooltip,
    LgSeparator,
    LgLink,
    LgKbd,
    LgTag,
    LgTagInput,
    LgSegment,
    LgSegmented,
    LgToggle,
    LgToolbar,
    LgSortHeader,
    LgTable,
    LgTableScroll,
    LgPopover,
    LgPopoverTrigger,
    LgThemeSwitcher,
    LgStepper,
    LgSelect,
    LgNav,
    LgNavGroup,
    LgNavLink,
    LgFileInput,
    LgTree,
    LgNumberField,
    LgUrlText,
    LgFileDrop,
    LgOutput,
    LgList,
    LgListItem,
    LgListActions,
    LgInlineUndo,
    LgCopyButton,
    LgListbox,
    LgDisclosure,
    LgDisclosurePanel,
    LgRangeSlider,
    LgCalendar,
    LgDatePicker,
    LgDateRangePicker,
    LgSplitter,
    LgCarousel,
    LgSlide,
    LgDataGrid,
    LgDataGridRow,
  ],
  template: `
    <a lgSkipLink href="#main">Skip to content</a>
    <main id="main" lgContainer>
      <div lgStack>
        <span lgVisuallyHidden>Hidden text</span>
        <details lgAccordionItem><summary>Question</summary><p>Answer</p></details>
        <lg-alert status="success" heading="Saved">Your changes are live.</lg-alert>
        <lg-avatar name="Ada Lovelace" />
        <span lgBadge variant="success">Active</span>
        <nav lgBreadcrumbs><ol><li><a href="/">Home</a></li><li><a aria-current="page">Settings</a></li></ol></nav>
        <div lgCluster>
          <button lgButton variant="primary" type="button">Primary</button>
          <button lgButton variant="accent" type="button" lgTooltip="Accent tooltip">Accent</button>
          <button lgButton type="button" [lgMenuTrigger]="menu">Options</button>
        </div>
        <lg-menu #menu><button lgMenuItem>Edit</button></lg-menu>
        <article lgCard>Card</article>
        <section lgCard aria-labelledby="result" (lgFileDrop)="open.set(true)">
          <header lgCardHeader><h2 id="result">Result</h2><div lgCardActions><lg-copy-button value="abc" /></div></header>
          <output lgOutput mono>e3b0c442</output>
          <p><lg-url-text url="https://example.com/a?b=c" /></p>
          <ul lgList aria-label="Saved">
            <li lgListItem><span>One</span><div lgListActions><button lgButton type="button">Edit</button></div></li>
            <li lgListItem><lg-inline-undo message="Two removed" /></li>
          </ul>
        </section>
        <lg-form-field>
          <label lgLabel>Language</label>
          <lg-combobox [options]="languages" />
        </lg-form-field>
        <lg-form-field>
          <label lgLabel>Email</label>
          <lg-hint>We never share it.</lg-hint>
          <input lgInput type="email" />
        </lg-form-field>
        <fieldset lgFieldset>
          <legend>Options</legend>
          <label lgChoice><input type="checkbox" lgCheckbox /> Check</label>
          <label lgChoice><input type="radio" lgRadio name="r" /> Radio</label>
          <label lgChoice><input type="checkbox" lgSwitch /> Switch</label>
        </fieldset>
        <label for="volume">Volume</label>
        <input id="volume" type="range" lgSlider />
        <div lgGrid><div lgCol [span]="{ base: 12, md: 6 }">Column</div></div>
        <lg-pagination pageCount="10" [(page)]="page" />
        <progress lgProgress value="40" max="100" aria-label="Upload"></progress>
        <meter lgMeter value="0.6" aria-label="Storage"></meter>
        <lg-spinner />
        <lg-skeleton />
        <lg-tabs label="Sections" [(value)]="tab">
          <button lgTab value="one">One</button>
          <button lgTab value="two">Two</button>
          <div lgTabPanel value="one">Panel one</div>
          <div lgTabPanel value="two">Panel two</div>
        </lg-tabs>
        <lg-dialog [(open)]="open"><h2 lgDialogTitle>Title</h2><button lgButton lgDialogClose>Close</button></lg-dialog>
        <lg-toaster />
        <hr lgSeparator />
        <p>Read <a lgLink href="https://angular.dev" target="_blank">Angular</a>, press <kbd lgKbd>K</kbd>.</p>
        <lg-tag removable>Draft</lg-tag>
        <lg-tag-input [value]="['Angular']" />
        <fieldset lgSegmented><legend>View</legend><label lgSegment><input type="radio" name="v" checked /> List</label></fieldset>
        <div lgToolbar aria-label="Format"><button lgToggle type="button">Bold</button></div>
        <div lgTableScroll aria-label="People">
          <table lgTable [(sort)]="sort"><thead><tr><th lgSortHeader="name">Name</th></tr></thead><tbody><tr><td>Ada</td></tr></tbody></table>
        </div>
        <button type="button" [lgPopoverTrigger]="pop">Filters</button>
        <lg-popover #pop label="Filters">Content</lg-popover>
        <lg-theme-switcher />
        <lg-stepper label="Checkout" [steps]="['Cart', 'Pay']" current="2" />
        <lg-select placeholder="Plan" [options]="languages" />
        <nav lgNav aria-label="Side"><ul><li><a lgNavLink href="/" aria-current="page">Home</a></li><li><details lgNavGroup><summary>More</summary></details></li></ul></nav>
        <lg-file-input multiple />
        <lg-tree label="Files" [nodes]="files" [(expanded)]="expanded" />
        <lg-number-field min="1" max="10" [value]="4" />
        <lg-listbox label="Days" multiple [options]="languages" [value]="['German']" />
        <lg-range-slider label="Price" [value]="[20, 80]" />
        <label for="arrival">Arrival</label>
        <lg-date-picker id="arrival" value="2033-11-22" />
        <lg-calendar value="2033-11-22" />
        <table lgDataGrid aria-label="People" rowSelection="multiple" [selection]="['ada']"><tbody><tr lgDataGridRow value="ada"><td>Ada</td></tr></tbody></table>
        <lg-carousel label="Offers" autoplay="5000"><div lgSlide>First</div><div lgSlide>Second</div></lg-carousel>
        <lg-splitter label="Files" [position]="30"><nav lgSplitterStart>Files</nav><div lgSplitterEnd>Editor</div></lg-splitter>
        <lg-date-range-picker label="Stay" [value]="['2033-11-20', '2033-11-24']" />
        <button type="button" [lgDisclosure]="more">More</button>
        <lg-disclosure-panel #more>Hidden details</lg-disclosure-panel>
      </div>
    </main>
  `,
})(App);
