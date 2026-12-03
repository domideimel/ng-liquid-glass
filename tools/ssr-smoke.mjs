// Server-side rendering smoke test: renders every component of the *built* library with @angular/platform-server
// and checks the HTML. Catches code that touches browser-only globals (window, document, matchMedia …) while
// rendering, which breaks SSR and prerendering in consuming apps.
// Run after `pnpm nx build ng-liquid-glass`: `node tools/ssr-smoke.mjs`. With `--out <file>`, it also writes the
// HTML there (the hydration test, tools/hydration-test.mjs, serves it).
import { writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

// Resolve @domideimel/ng-liquid-glass[/<entry>] to the built package in dist/, as an installed package would.
const dist = pathToFileURL(`${process.cwd()}/dist/packages/ng-liquid-glass/fesm2022/`).href;
registerHooks({
  resolve(specifier, context, next) {
    const match = /^@domideimel\/ng-liquid-glass(?:\/(.+))?$/.exec(specifier);
    if (!match) return next(specifier, context);
    return next(`${dist}domideimel-ng-liquid-glass${match[1] ? `-${match[1]}` : ''}.mjs`, context);
  },
});

// JIT, so the partially compiled library and the test component below compile at runtime.
await import('@angular/compiler');
const { provideZonelessChangeDetection } = await import('@angular/core');
const { bootstrapApplication, provideClientHydration } = await import('@angular/platform-browser');
const { provideServerRendering, renderApplication } = await import('@angular/platform-server');

const { App } = await import('./ssr/app.mjs');

const html = await renderApplication(
  (context) =>
    bootstrapApplication(
      App,
      { providers: [provideZonelessChangeDetection(), provideServerRendering(), provideClientHydration()] },
      context,
    ),
  { document: '<!doctype html><html lang="en"><head></head><body><ssr-app></ssr-app></body></html>', url: '/' },
);

/** Markup every component must render on the server. */
const expected = [
  ['skip link', /<a[^>]*lgskiplink/i],
  ['accordion', /<details[^>]*lgaccordionitem/i],
  ['alert heading', />Saved</],
  ['avatar initials', />AL</],
  ['badge', />Active</],
  ['breadcrumbs', /<nav[^>]*aria-label="Breadcrumb"/],
  ['buttons', />Primary</],
  ['menu trigger', /aria-haspopup="menu"/],
  ['combobox', /role="combobox"/],
  ['form field hint', /We never share it\./],
  ['switch', /role="switch"/],
  ['grid column', />Column</],
  ['pagination current page', /aria-current="page"/],
  ['progress', /<progress[^>]*lgprogress/i],
  ['spinner', /role="status"/],
  ['tabs', /role="tablist"[^>]*aria-label="Sections"/],
  ['selected tab', /role="tab"[^>]*aria-selected="true"/],
  ['dialog', /<dialog/],
  ['toaster region', /aria-label="Notifications"/],
  ['hydration annotations', /ngh=/],
  ['separator', /<hr[^>]*lgseparator/i],
  ['external link', /opens in a new tab/],
  ['tag remove button', /Remove/],
  ['tag input', /Angular/],
  ['toggle', /aria-pressed="false"/],
  ['toolbar', /role="toolbar"/],
  ['sorted column', /aria-sort="ascending"/],
  ['popover', /role="dialog"[^>]*popover="auto"|popover="auto"[^>]*role="dialog"/],
  ['theme switcher', />\s*System\s*</],
  ['stepper', /aria-current="step"/],
  ['select', /<button[^>]*role="combobox"/],
  ['nav link', /lgnavlink/i],
  ['file input', /type="file"/],
  ['tree', /role="tree"/],
  ['tree item', /role="treeitem"[^>]*aria-expanded="true"/],
  ['card header', /lgcardheader/i],
  ['copy button', /aria-label="Copy"/],
  ['output', /<output[^>]*lgoutput/i],
  ['url text', /example\.com\/(<!--[^>]*-->)*<wbr>/],
  ['list', /<ul[^>]*role="list"/],
  ['inline undo', />Undo</],
  ['number field', /role="spinbutton"[^>]*aria-valuenow="4"|aria-valuenow="4"[^>]*role="spinbutton"/],
  ['listbox', /role="listbox"[^>]*aria-multiselectable="true"|aria-multiselectable="true"[^>]*role="listbox"/],
  ['range slider thumbs', /aria-label="Minimum"[\s\S]*aria-label="Maximum"/],
  ['disclosure', /aria-expanded="false"[^>]*aria-controls="lg-disclosure|aria-controls="lg-disclosure[^"]*"[^>]*aria-expanded="false"/],
  ['date picker value', /value="11\/22\/2033"/],
  ['calendar grid', /role="grid"/],
  [
    'selected calendar day',
    /aria-selected="true"[^>]*aria-label="Tuesday, November 22, 2033"|aria-label="Tuesday, November 22, 2033"[^>]*aria-selected="true"/,
  ],
  ['date range fields', /value="11\/20\/2033"[\s\S]*value="11\/24\/2033"/],
  ['splitter', /role="separator"[^>]*aria-valuenow="30"|aria-valuenow="30"[^>]*role="separator"/],
  ['carousel', /aria-roledescription="carousel"/],
  ['carousel slide', /aria-roledescription="slide"[^>]*aria-label="1 of 2"|aria-label="1 of 2"[^>]*aria-roledescription="slide"/],
  ['data grid', /role="grid"[^>]*aria-multiselectable="true"|aria-multiselectable="true"[^>]*role="grid"/],
  ['selected grid row', /<tr[^>]*aria-selected="true"/],
  ['selected listbox option', /role="option"[^>]*aria-selected="true"|aria-selected="true"[^>]*role="option"/],
];
const missing = expected.filter(([, pattern]) => !pattern.test(html)).map(([name]) => name);
if (missing.length > 0) {
  console.error(`SSR output is missing: ${missing.join(', ')}\n\n${html}`);
  process.exit(1);
}
const outIndex = process.argv.indexOf('--out');
if (outIndex !== -1) writeFileSync(process.argv[outIndex + 1], html);
console.log(`SSR smoke test passed: ${String(expected.length)} checks, ${String(html.length)} bytes of HTML.`);
