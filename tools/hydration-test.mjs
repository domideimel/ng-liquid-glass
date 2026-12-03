// Client-side hydration test: serves the HTML that tools/ssr-smoke.mjs rendered on the server, hydrates it in
// Chromium with a browser build of the same app, and checks that Angular reuses the server's DOM: no hydration
// errors, no skipped components, every server-rendered element kept, and the user's focus, typed text and open
// popover survive.
// Run after `pnpm nx build ng-liquid-glass`: `node tools/hydration-test.mjs`.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { build } from 'vite';

const root = process.cwd();
const out = join(root, 'dist/ssr-hydration');
mkdirSync(out, { recursive: true });

// 1. Server render (and the SSR smoke checks) into dist/ssr-hydration/index.html.
execFileSync(process.execPath, ['tools/ssr-smoke.mjs', '--out', join(out, 'server.html')], { stdio: 'inherit' });

// 2. Browser build of the same app, against the built package as an installed app would use it.
const dist = join(root, 'dist/packages/ng-liquid-glass/fesm2022');
await build({
  configFile: false,
  logLevel: 'warn',
  mode: 'development',
  plugins: [
    {
      name: 'built-ng-liquid-glass',
      resolveId(id) {
        const match = /^@domideimel\/ng-liquid-glass(?:\/(.+))?$/.exec(id);
        return match ? join(dist, `domideimel-ng-liquid-glass${match[1] ? `-${match[1]}` : ''}.mjs`) : null;
      },
    },
  ],
  build: {
    outDir: out,
    emptyOutDir: false,
    minify: false,
    lib: { entry: join(root, 'tools/ssr/browser.mjs'), formats: ['es'], fileName: () => 'main.js' },
  },
});

// Mark every server-rendered element before the app starts, so the test can tell whether hydration kept it.
const page = readFileSync(join(out, 'server.html'), 'utf8').replace(
  '</body>',
  `<script>window.lgServerNodes = [...document.querySelectorAll('ssr-app *')];</script>
<script type="module" src="/main.js"></script></body>`,
);
writeFileSync(join(out, 'index.html'), page);

// 3. Hydrate in Chromium.
const origin = 'http://hydration.test';
const browser = await chromium.launch();
const problems = [];
try {
  const tab = await browser.newPage();
  await tab.route(`${origin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    route.fulfill({
      body: readFileSync(join(out, file)),
      contentType: file.endsWith('.js') ? 'text/javascript' : 'text/html',
    });
  });
  const messages = [];
  tab.on('console', (message) => messages.push({ type: message.type(), text: message.text() }));
  tab.on('pageerror', (error) => problems.push(`page error: ${error.message}`));

  await tab.goto(`${origin}/`);
  await tab.waitForFunction(() => typeof window.lgHydrate === 'function');

  // What a user does while the app is still loading: type into a field (focus stays there) and open a popover.
  const email = tab.getByRole('textbox', { name: 'Email' });
  await tab
    .locator('[popover]')
    .first()
    .evaluate((popover) => popover.showPopover());
  await email.focus();
  await tab.keyboard.type('ada@example.com');

  await tab.evaluate(() => window.lgHydrate());

  const result = await tab.evaluate(() => ({
    serverNodes: window.lgServerNodes.length,
    replaced: window.lgServerNodes
      .filter((node) => !node.isConnected)
      .map((node) => `<${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ''}> ${node.textContent.trim().slice(0, 40)}`),
    focused: document.activeElement?.getAttribute('type') === 'email',
    active: document.activeElement?.outerHTML.slice(0, 160),
    popoverOpen: document.querySelector('[popover]')?.matches(':popover-open') ?? false,
  }));
  const value = await email.inputValue();

  const stats = messages.find((m) => m.text.startsWith('Angular hydrated'))?.text;
  if (!stats) problems.push('Angular did not report hydration (is provideClientHydration missing?)');
  else if (!/, 0 component\(s\) were skipped/.test(stats)) problems.push(`components skipped hydration: ${stats}`);
  for (const m of messages) {
    if (m.type === 'error' || (m.type === 'warning' && /NG0\d{3}|hydrat/i.test(m.text))) problems.push(`${m.type}: ${m.text}`);
  }
  if (result.replaced.length > 0) {
    problems.push(`${String(result.replaced.length)} server-rendered elements were replaced:\n  ${result.replaced.join('\n  ')}`);
  }
  if (!result.focused) problems.push(`focus moved away from the email field to ${result.active}`);
  if (value !== 'ada@example.com') problems.push(`the typed email was lost (now "${value}")`);
  if (!result.popoverOpen) problems.push('the open popover closed');

  if (problems.length === 0) {
    console.log(`Hydration test passed: ${String(result.serverNodes)} server-rendered elements kept. ${stats}`);
  }
} finally {
  await browser.close();
}
if (problems.length > 0) {
  console.error(`Hydration test failed:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
