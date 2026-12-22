import type { PlaywrightTestConfig } from '@playwright/test';
import { devices } from '@playwright/test';

const baseURL = process.env.PLAYWRIGHT_TEST_BASE_URL;

const config: PlaywrightTestConfig = {
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 1,
	timeout: 30_000,
	outputDir: 'test-results',
	testDir: 'tests',
	reporter: [['html', { open: 'never' }]],
	use: {
		baseURL: baseURL || 'http://127.0.0.1:8787',
		trace: 'on-first-retry',
		video: 'retain-on-failure',
		screenshot: 'on',
	},
	webServer: baseURL
		? undefined
		: {
				command: 'pnpm build && pnpm preview',
				url: 'http://127.0.0.1:8787',
				timeout: 180_000,
				reuseExistingServer: !process.env.CI,
			},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
		},
		{
			name: 'firefox',
			use: { ...devices['Desktop Firefox'] },
		},
		// {
		// 	name: 'webkit',
		// 	use: { ...devices['Desktop Safari'] },
		// },
	],
};
export default config;
