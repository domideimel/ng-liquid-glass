# ng-liquid-glass

An accessible, native-first Angular component library styled with Tailwind CSS v4, targeting **WCAG 2.2 AAA**, with documentation and live demos built with [NgDoc](https://ng-doc.com).

📦 `@domideimel/ng-liquid-glass` on GitHub Packages · 📖 [Documentation](https://domideimel.github.io/ng-liquid-glass/)

## Workspace

| Path                       | Project           | What                                                                                 |
| -------------------------- | ----------------- | ------------------------------------------------------------------------------------ |
| `packages/ng-liquid-glass` | `ng-liquid-glass` | The publishable library: one secondary entry point per component, `styles/theme.css` |
| `apps/docs`                | `docs`            | NgDoc documentation site with a demo for every component                             |
| `apps/docs-e2e`            | `docs-e2e`        | Playwright: axe (WCAG A–AAA) and 44 px target checks on every demo, keyboard flows   |
| `tools`                    | —                 | `size-report.mjs`, the per-entry bundle-size budget used in CI                       |

Stack: Nx 24.1 · Angular 22.3 (zoneless, signals, Signal Forms) · Tailwind CSS 4 · NgDoc 22 · Vitest 5 in real Chromium · Playwright · pnpm 12.

## Commands

```bash
pnpm install
pnpm start                         # docs at http://localhost:4200
pnpm nx test ng-liquid-glass       # unit tests in headless Chromium, with coverage gates
pnpm nx build ng-liquid-glass      # library → dist/packages/ng-liquid-glass
pnpm lint                          # ESLint (strict, type-aware) + type checks
pnpm e2e                           # accessibility e2e against the docs
pnpm size                          # gzipped size per entry point
```

Browser tests use Playwright's Chromium (`pnpm exec playwright install chromium`). To use an installed Chrome instead, set `CHROME_BIN` (unit tests) or `CHROMIUM_PATH` (e2e).

## Quality gates

- **TypeScript:** `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` and related flags.
- **Angular compiler:** strict templates and host bindings, with extended diagnostics treated as errors.
- **ESLint:** `typescript-eslint` `strictTypeChecked` + `stylisticTypeChecked`, angular-eslint template accessibility rules, and Nx module boundaries.
- **Unit tests:** run in real Chromium with the library's CSS (Tailwind without Preflight, plus the theme), so visibility and size assertions are real; every component is checked with axe-core. Coverage must stay ≥ 95 % statements, functions and lines and ≥ 90 % branches overall, and every file ≥ 90 % statements and lines and ≥ 85 % branches and functions (`tools/coverage-floor.mjs`).
- **E2E:** every demo in light and dark mode is checked with axe, including the AAA rules, plus a 44 × 44 px target-size check.
- **Bundle size:** every entry point must stay under 5 KB gzipped; apps only ship the entry points they import.
- **SSR and hydration:** `tools/ssr-smoke.mjs` renders one instance of every component (`tools/ssr/app.mjs`) with `@angular/platform-server` and checks the markup. `tools/hydration-test.mjs` then hydrates that HTML in Chromium and fails on hydration errors or skipped components, on any server-rendered element that gets replaced, and when the user's focus, typed text or an open popover doesn't survive. Run both after `pnpm nx build ng-liquid-glass`.

## CI/CD

| Workflow           | Trigger                       | Does                                                                                                                                                                              |
| ------------------ | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ci.yml`           | push to `main`/`develop`, PRs | format check, lint, typecheck, unit tests, library build, size budget, SSR and hydration tests; one production docs build, shared by the e2e jobs in Chromium, Firefox and WebKit |
| `pr.yml`           | PRs                           | Conventional Commits PR title (it becomes the squash commit and changelog entry); dependency review                                                                               |
| `docs.yml`         | push to `main`                | deploys the docs to GitHub Pages                                                                                                                                                  |
| `sync-develop.yml` | push to `main`                | fast-forwards `develop` to `main` (after a release merge or the release commit)                                                                                                   |
| `release.yml`      | manual                        | `nx release`: version, `CHANGELOG.md`, tag, GitHub release, publish to GitHub Packages and, once enabled, npmjs.com with provenance (dry run by default)                          |
| `codeql.yml`       | push, PRs, weekly             | security analysis                                                                                                                                                                 |
| `scorecard.yml`    | push to `main`, weekly        | OpenSSF Scorecard                                                                                                                                                                 |

On every PR:

- visual regression (not a required check): every demo (light, right-to-left, forced colors) is compared with the screenshots of the base branch's last CI run, or of `develop` for a release PR. The screenshots are CI artifacts, not files in git;

- a comment with the bundle size and coverage, and their change against the base branch;
- the built docs as the `docs-preview` artifact (download it, then `npx vite preview --outDir <folder>`).

Actions are pinned to commit SHAs. Dependabot keeps npm packages and actions up to date, in a few grouped PRs. The browser jobs run in the `mcr.microsoft.com/playwright` image (pinned by digest), which ships the browsers and their system libraries. Dependabot doesn't update it: when it bumps Playwright, the jobs fail fast with the image tag to set in `ci.yml`.

### Branches and protection

Work happens on feature branches off `develop`, squash-merged into `develop`. A release is a PR from `develop` into `main`, merged with a merge commit. `sync-develop.yml` then fast-forwards `develop` to `main`, so the two never drift apart.

Both branches are protected by the rulesets in [`.github/rulesets`](.github/rulesets):

- changes only through pull requests, with all review threads resolved. `develop` takes squash merges only and keeps a linear history; `main` takes merge commits (from `develop`) and squash merges (hotfixes);
- required checks: lint/typecheck/test/build, the docs build, e2e in Chromium, Firefox and WebKit, CodeQL, the PR title and dependency review. On `main` they must pass on an up-to-date branch. On `develop` they needn't, so a PR doesn't need another CI round after every other merge, and auto-merge (`gh pr merge --auto --squash`) merges it as soon as its checks pass. CI on every push to `develop` catches two PRs that only break together;
- no force pushes, no deletion;
- only deploy keys may bypass them. The release and sync workflows push with the `RELEASE_DEPLOY_KEY` deploy key, because on a personal repository GitHub Actions itself can't be a bypass actor.

Apply a changed ruleset with `gh api -X PUT repos/domideimel/ng-liquid-glass/rulesets/<id> --input .github/rulesets/<file>.json` (`gh api repos/domideimel/ng-liquid-glass/rulesets` lists the ids), or create one with `-X POST …/rulesets`.

## Known constraints

- **`@angular-devkit/architect` pin:** Nx (24.0.6 through 24.1.0) imports `@angular-devkit/architect/node/index.js`, which the `exports` map of architect 0.2203 (Angular 22.3) rejects. `pnpm-workspace.yaml` therefore keeps architect on `0.2202.8`; the rest of the Angular toolchain is on 22.3. Remove the override once Nx imports `@angular-devkit/architect/node`.
- **Security overrides:** `pnpm-workspace.yaml` forces minimatch ≥ 11.0.1 and katex ≥ 0.18.2, because NgDoc (`@ng-doc/builder`, `ng-morph`, mermaid) still depends on vulnerable versions.
- **TypeScript 6.0:** Angular 22.3 supports TypeScript `>=6.0 <6.1`, so TypeScript 7 waits for Angular.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).
