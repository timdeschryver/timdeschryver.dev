import { expect, test } from '@playwright/test';
import { contentItems, parseContentIndex, searchContent } from '../mcp/src/content';
import { topics } from '../src/lib/topics';

test('guides link to each tagged article once, in the same order across formats', async ({
	page,
	request,
}) => {
	const sitemap = await (await request.get('/sitemap.xml')).text();
	const index = await (await request.get('/llms.txt')).text();
	const summaries = parseContentIndex(index);
	const posts = summaries.filter((item) => item.type === 'blog');
	const jsonIndex = contentItems(
		await (await request.get('/content.json')).json(),
		new URL(posts[0].url).origin,
	);
	const guides = (items: typeof summaries) => items.filter((item) => item.type === 'guide');
	expect(guides(jsonIndex)).toEqual(guides(summaries));
	expect(guides(jsonIndex)).toHaveLength(topics.length);

	for (const { name, slug } of topics) {
		const path = `/topics/${slug}`;
		const expected = posts
			.filter((post) => post.topics.some((tag) => tag.toLowerCase() === name.toLowerCase()))
			.map((post) => new URL(post.url).pathname);

		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
		const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
		expect(canonical).toMatch(new RegExp(`${path}$`));
		expect(sitemap).toContain(`<loc>${canonical}</loc>`);
		expect(index).toContain(`](${canonical}.md)`);
		expect(searchContent(jsonIndex, { query: `Find the ${name} guide` })[0]).toMatchObject({
			type: 'guide',
			slug,
			url: canonical,
			markdownUrl: `${canonical}.md`,
		});
		await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute(
			'href',
			`${canonical}.md`,
		);

		const links = await page
			.locator('main li a')
			.evaluateAll((anchors) =>
				anchors.map((a) => new URL((a as HTMLAnchorElement).href).pathname),
			);
		expect([...links].sort()).toEqual(expected.sort());
		const json = await page.locator('script[type="application/ld+json"]').textContent();
		const list = JSON.parse(json!)['@graph'].find(
			(node: { '@type': string }) => node['@type'] === 'ItemList',
		);
		expect(list.itemListElement.map((item: { url: string }) => new URL(item.url).pathname)).toEqual(
			links,
		);

		const markdown = await (await request.get(`${path}.md`)).text();
		expect(markdown).toContain(`canonical: ${canonical}`);
		expect(
			[...markdown.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map(([, url]) => new URL(url).pathname),
		).toEqual(links);
	}
});

test('readers can navigate from the homepage and blog to a guide and back from an article', async ({
	page,
}) => {
	const guides = page.getByRole('navigation', { name: 'Topic guides' });
	for (const path of ['/', '/blog']) {
		await page.goto(path);
		await expect(guides.getByRole('link')).toHaveCount(topics.length);
	}
	await guides.getByRole('link', { name: 'Angular Testing Library' }).click();
	await expect(page).toHaveURL('/topics/angular-testing-library');
	await page
		.getByRole('link', { name: 'Angular Testing Library with Vitest', exact: true })
		.click();
	await expect(page).toHaveURL('/blog/angular-testing-library-with-vitest');
	await page.getByRole('link', { name: '#Angular Testing Library' }).click();
	await expect(page).toHaveURL('/topics/angular-testing-library');
});

test('MCP finds the examples by API name in the search index and summary fallback', async ({
	request,
}) => {
	const [summaries, content] = await Promise.all([
		request.get('/llms.txt'),
		request.get('/content.json'),
	]);
	const index = contentItems(await content.json(), content.url());
	for (const items of [index, parseContentIndex(await summaries.text())]) {
		for (const query of ['WithToolsFromAssembly', 'WithHttpTransport', 'MapMcp']) {
			expect(searchContent(items, { query })[0]?.slug).toBe('your-first-mcp-server-with-aspnet');
		}
		expect(searchContent(items, { query: '@testing-library/angular/zoneless' })[0]?.slug).toBe(
			'introducing-angular-testing-library-zoneless',
		);
	}
	expect(searchContent(index, { query: 'SearchProducts()' })[0]?.slug).toBe(
		'your-first-mcp-server-with-aspnet',
	);
});
