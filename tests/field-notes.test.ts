import { expect, test } from '@playwright/test';
import { contentItems, markdownPath, parseContentIndex, searchContent } from '../mcp/src/content';

const slug = 'every-postgres-row-has-a-version-xmin';
const title = 'Preventing lost updates with PostgreSQL xmin and EF Core';

const linkedInNotes = [
	[
		'token bucket',
		'2026-12-15',
		'https://www.linkedin.com/posts/tim-deschryver_dotnet-aspnetcore-ratelimiting-activity-7538642451973013506-x3VQ',
		'allow-the-burst',
	],
	['httpResource', '2026-12-10', 'https://lnkd.in/p/em53ztHy', 'a-schema-is-a-check'],
	['risk labels', '2026-12-08', 'https://lnkd.in/p/eii6YMU4', 'rate-the-risk'],
	['FakeTimeProvider', '2026-12-03', 'https://lnkd.in/p/eMnTtqrN', 'move-the-clock'],
	['Submit', '2026-12-01', 'https://lnkd.in/p/et2Eq9cg', 'keep-submit-enabled'],
	['xmin', '2026-11-26', 'https://lnkd.in/p/e65Q8mq4', 'two-saves-one-record'],
];

test('the field notes index lists the notes and links to the bits archive', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'FIELD NOTES', exact: true }).click();
	await expect(page).toHaveURL('/field-notes');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Field Notes from Production');

	const note = page.locator('main article').filter({ hasText: title });
	await expect(note.getByRole('link', { name: 'Read field note' })).toHaveAttribute(
		'href',
		new RegExp(`/field-notes/${slug}$`),
	);

	// A plain link, the bits are no longer in the header
	await expect(page.getByRole('link', { name: 'BITS', exact: true })).toHaveCount(0);
	await page.getByRole('link', { name: 'Browse the Developer Bits archive' }).click();
	await expect(page).toHaveURL('/bits');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Developer Bits');
});

test('each LinkedIn note shows its infographic on mobile and links to the discussion', async ({
	page,
}) => {
	await page.setViewportSize({ width: 360, height: 800 });
	await page.goto('/field-notes');
	const links = await page.locator('main article').evaluateAll((articles) =>
		articles.map((article) => ({
			date: article.querySelector('time')!.dateTime,
			path: article.querySelector<HTMLAnchorElement>('h2 a')!.pathname,
		})),
	);
	expect(links.map((link) => link.date)).toEqual(
		links
			.map((link) => link.date)
			.sort()
			.reverse(),
	);
	for (const [, date, discussion, graphic] of linkedInNotes) {
		const link = links.find((item) => item.date === date)!.path;
		await page.goto(link);
		await page.evaluate(() => document.fonts.ready);
		await expect(
			page.getByRole('link', { name: 'Join the discussion on LinkedIn' }),
		).toHaveAttribute('href', discussion);
		await expect(page.locator('main .ai-note')).toHaveCount(0);
		await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute(
			'content',
			date,
		);
		const image = page.locator('main article header h1 + figure:last-child img');
		await expect(page.locator('main figure img')).toHaveCount(1);
		await expect(page.getByRole('link', { name: 'View full-size infographic' })).toHaveAttribute(
			'href',
			`${link}/images/${graphic}.webp`,
		);
		await expect(image).toHaveAttribute('fetchpriority', 'high');
		await expect(image).toHaveAttribute('src', `${link}/images/${graphic}.webp`);
		await expect(image).toHaveJSProperty('naturalWidth', 2160);
		await expect(image).toHaveJSProperty('naturalHeight', 2700);
		await expect(page.locator('main figcaption')).toHaveText(/\S/);
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
			link,
		).toBeLessThanOrEqual(360);
	}
});

test('a field note carries its pattern as text with the code', async ({ page }) => {
	await page.goto(`/field-notes/${slug}`);

	await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
	await expect(page.getByRole('note', { name: 'Written with AI' })).toHaveCount(0);
	await expect(page.locator('meta[name="description"]')).toHaveAttribute(
		'content',
		/system column xmin/,
	);
	await expect(page.locator('main article > p').first()).toHaveText(
		'Two people open the same record. Both press Save. Whose change survives?',
	);
	await expect(page.locator('main pre').first()).toContainText('IsRowVersion()');
	await expect(page.locator('main pre').nth(1)).toContainText('AND xmin = @version');
	await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
		'href',
		new RegExp(`/field-notes/${slug}$`),
	);

	await page.getByRole('link', { name: 'Field Notes from Production' }).click();
	await expect(page).toHaveURL('/field-notes');
});

test('a field note is listed for agents and search engines', async ({ request }) => {
	const markdown = await request.get(`/field-notes/${slug}.md`);
	expect(markdown.ok()).toBeTruthy();
	expect(markdown.headers()['content-type']).toContain('text/markdown');
	const content = await markdown.text();
	expect(content).toMatch(new RegExp(`^canonical: https?://.+/field-notes/${slug}$`, 'm'));
	expect(content).toContain('builder.Property(c => c.Version)');
	expect(content).toContain('DbUpdateConcurrencyException');
	expect(content).toContain(
		'/blog/new-in-entity-framework-7-bulk-operations-with-executedelete-and-executeupdate)',
	);

	const llms = await (await request.get('/llms.txt')).text();
	expect(llms).toContain('## Field notes');
	expect(llms).toContain(`/field-notes/${slug}.md)`);

	const sitemap = await (await request.get('/sitemap.xml')).text();
	expect(sitemap).toMatch(new RegExp(`<loc>https?://[^<]+/field-notes/${slug}</loc>`));
	expect(sitemap).toMatch(/<loc>https?:\/\/[^<]+\/field-notes<\/loc>/);
});

test('the LinkedIn notes are discoverable and readable through both agent indexes', async ({
	request,
}) => {
	const index = await request.get('/content.json');
	const json = contentItems(await index.json(), index.url());
	const fallback = parseContentIndex(await (await request.get('/llms.txt')).text());
	const overview = await (await request.get('/field-notes.md')).text();
	const sitemap = await (await request.get('/sitemap.xml')).text();
	const spec = await (await request.get('/openapi.json')).json();
	expect(spec.paths['/field-notes/{slug}.md'].get.operationId).toBe('getFieldNoteMarkdown');
	for (const [query, date, discussion, graphic] of linkedInNotes) {
		const [note] = searchContent(json, { query, type: 'field-note' });
		expect(note).toMatchObject({ date, type: 'field-note' });
		const [summary] = searchContent(fallback, { query, type: 'field-note' });
		expect(summary.slug).toBe(note.slug);
		expect(overview).toContain(`/field-notes/${note.slug})`);
		expect(sitemap).toContain(`/field-notes/${note.slug}</loc>`);
		const path = markdownPath(summary.url, summary.url)!;
		expect(path).toBe(`/field-notes/${note.slug}.md`);
		const markdown = await (await request.get(path)).text();
		expect(markdown).toContain(`canonical: ${summary.url}`);
		expect(markdown).toContain(discussion);
		const imagePath = `/field-notes/${note.slug}/images/${graphic}.webp`;
		expect(markdown).toContain(`](${summary.url}/images/${graphic}.webp)`);
		expect(markdown).toMatch(/^# .+\n\n!\[/m);
		const response = await request.get(imagePath);
		expect(response.ok()).toBeTruthy();
		expect(response.headers()['content-type']).toContain('image/webp');
		expect(markdown).not.toMatch(/^ai:/m);
	}
});
