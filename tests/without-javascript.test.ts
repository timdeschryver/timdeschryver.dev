import { expect, test } from '@playwright/test';

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('the search box of the blog overview opens the search page', async ({ page }) => {
		await page.goto('/blog');
		const search = page.getByRole('searchbox', { name: 'Search articles and notes' });
		await expect(search).toHaveCSS('border-top-width', '1px');
		await search.fill('xmin "row"');
		await page.getByRole('button', { name: 'Search', exact: true }).click();

		await expect(page).toHaveURL('/search?q=xmin+%22row%22');
		await expect(page.getByRole('searchbox')).toHaveValue('xmin "row"');
		await expect(page.getByRole('status')).toContainText('for “xmin "row"”');
		const result = page.getByRole('listitem').first();
		await expect(result).toContainText('Field Note');
		await result.getByRole('link').click();
		await expect(page).toHaveURL('/field-notes/every-postgres-row-has-a-version-xmin');
	});

	test('the tags of the overviews open the content with that topic', async ({ page }) => {
		await page.goto('/blog');
		await page.getByRole('button', { name: 'Angular Testing Library', exact: true }).click();
		await expect(page).toHaveURL('/search?topic=Angular+Testing+Library');
		await expect(page.getByRole('status')).toContainText('for “Angular Testing Library”');
		await expect(
			page.getByRole('link', { name: 'Introducing Angular Testing Library Zoneless' }),
		).toBeVisible();

		await page.goto('/bits');
		await page.getByRole('button', { name: '# entity-framework' }).click();
		await expect(page).toHaveURL('/search?topic=entity-framework');
		await expect(page.getByRole('listitem').filter({ hasText: /^\s*Bit/ })).toHaveCount(7);
	});

	test('a search without results can be corrected', async ({ page }) => {
		await page.goto('/search?q=a-query-that-cannot-match-any-post');
		await expect(page.getByRole('status')).toContainText('0 results');
		await page.getByRole('searchbox').fill('Playwright');
		await page.getByRole('searchbox').press('Enter');
		await expect(page).toHaveURL('/search?q=Playwright');
		await expect(page.getByRole('listitem').first()).toBeVisible();
	});

	test('the code of all tabs is visible', async ({ page }) => {
		await page.goto('/bits/switch-exhaustiveness');
		const panels = page.locator('.code-group-code');
		await expect(panels).not.toHaveCount(0);
		for (const panel of await panels.all()) {
			await expect(panel.locator('pre')).toBeVisible();
		}
		await expect(page.locator('.code-group-tabs').first()).toBeHidden();
	});

	test('the menu has a background', async ({ page }) => {
		for (const path of ['/bits/switch-exhaustiveness', '/blog/your-first-mcp-server-with-aspnet']) {
			await page.goto(path);
			await expect(page.getByRole('banner')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
		}
	});
});

test('the search page keeps its results and escapes the search with JavaScript', async ({
	page,
}) => {
	const dialogs: string[] = [];
	page.on('dialog', async (dialog) => {
		dialogs.push(dialog.message());
		await dialog.dismiss();
	});
	const query = '"><img src=x onerror=alert(1)> Playwright';
	await page.goto(`/search?q=${encodeURIComponent(query)}`);

	await expect(page.getByRole('searchbox')).toHaveValue(query);
	await expect(page.getByRole('status')).toContainText(query);
	await expect(page.getByRole('listitem').first()).toBeVisible();
	await expect(page.locator('main img')).toHaveCount(0);
	await expect(page.getByRole('button', { name: /^Switch to/ })).toHaveCount(0);
	expect(dialogs).toEqual([]);
});

test('results are not cached with the ETag of the page', async ({ request }) => {
	const page = await request.get('/search');
	const etag = page.headers().etag;
	// Cloudflare serves HTML pages without an ETag on the production domain
	if (!process.env.PLAYWRIGHT_TEST_BASE_URL) expect(etag).toBeTruthy();

	const results = await request.get('/search?q=Playwright', {
		headers: etag ? { 'If-None-Match': etag } : {},
	});
	expect(results.status()).toBe(200);
	expect(results.headers().etag).toBeUndefined();
	expect(results.headers()['strict-transport-security']).toContain('max-age=');
	expect(await results.text()).toContain('<meta name="robots" content="noindex"');
});

test('only the code of the active tab is visible with JavaScript', async ({ page }) => {
	await page.goto('/bits/switch-exhaustiveness');
	const group = page.locator('.code-group').first();
	await expect(group.getByRole('tab').first()).toBeVisible();
	await expect(group.getByRole('tabpanel')).toHaveCount(1);
});

test('the menu only gets a background while scrolling with JavaScript', async ({ page }) => {
	await page.goto('/bits/switch-exhaustiveness');
	const menu = page.getByRole('banner');
	await expect(menu).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
	await page.evaluate(() => window.scrollTo(0, 500));
	await expect(menu).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('submitting the search with JavaScript stays on the overview', async ({ page }) => {
	await page.goto('/blog?q=xmin');
	const search = page.getByRole('searchbox', { name: 'Search articles and notes' });
	await expect(search).toHaveValue('xmin');
	await expect(page.getByRole('button', { name: 'Search', exact: true })).toHaveCount(0);

	await search.fill('Playwright');
	await search.press('Enter');
	await expect(page).toHaveURL('/blog?q=Playwright');
	await expect(search).toBeFocused();
});
