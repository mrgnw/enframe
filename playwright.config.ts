// The browser tests: `bun run test:e2e` (builds the web app first). Playwright starts serve itself, on a
// port and database of its own, rooted on a throwaway folder of generated sample images (see
// scripts/make-samples.mjs), so no real photo is read or written. Screenshots go to captures/ (gitignored).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

const port = Number(process.env.ENFRAME_E2E_PORT ?? 17591);
const baseURL = `http://127.0.0.1:${port}`;

// Workers load this file again: the runner's work folder is passed down through the environment.
if (!process.env.ENFRAME_E2E_WORK) {
	process.env.ENFRAME_E2E_WORK = mkdtempSync(join(tmpdir(), 'enframe-e2e-'));
	execFileSync('node', ['scripts/make-samples.mjs', process.env.ENFRAME_E2E_WORK]);
}
const work = process.env.ENFRAME_E2E_WORK;
mkdirSync(join(work, 'inbox'), { recursive: true });
process.env.ENFRAME_E2E_FOLDER = join(work, 'series');

export default defineConfig({
	testDir: 'e2e',
	workers: 1,
	fullyParallel: false,
	retries: 0,
	timeout: 300_000,
	expect: { timeout: 60_000 },
	reporter: [['list']],
	outputDir: 'captures/stabilize/results',
	use: {
		baseURL,
		actionTimeout: 20_000,
		viewport: { width: 1280, height: 800 }
	},
	projects: [
		{
			name: 'chromium',
			use: {
				browserName: 'chromium',
				launchOptions: {
					executablePath: process.env.ENFRAME_E2E_CHROMIUM || undefined
				}
			}
		}
	],
	webServer: {
		command: [
			'cargo run --release --manifest-path src-tauri/Cargo.toml -p enframe-serve --',
			`--port ${port}`,
			'--web build',
			`--db "${join(work, 'enframe.db')}"`,
			`--inbox "${join(work, 'inbox')}"`,
			`--read-root "${work}"`,
			`--write-root "${work}"`
		].join(' '),
		url: baseURL,
		reuseExistingServer: false,
		timeout: 600_000
	}
});
