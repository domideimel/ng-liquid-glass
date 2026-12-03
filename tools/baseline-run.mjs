// Finds the last successful CI push run on a branch, for the visual regression job (whose Playwright image has
// no gh CLI) and writes its id to the step output `run-id`, or an empty value when there is none.
// Usage in GitHub Actions: `node tools/baseline-run.mjs <branch>`, with GH_TOKEN set.
import { appendFileSync } from 'node:fs';

const branch = process.argv[2];
const { GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_OUTPUT, GH_TOKEN } = process.env;
const url = `${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/actions/workflows/ci.yml/runs?branch=${encodeURIComponent(branch)}&event=push&status=success&per_page=1`;
const response = await fetch(url, { headers: { authorization: `Bearer ${GH_TOKEN}`, accept: 'application/vnd.github+json' } });
const runId = response.ok ? (await response.json()).workflow_runs[0]?.id : undefined;
console.log(runId ? `Comparing with the screenshots of run ${String(runId)} on ${branch}.` : `No CI push run on ${branch} found.`);
appendFileSync(GITHUB_OUTPUT, `run-id=${runId ? String(runId) : ''}\n`);
