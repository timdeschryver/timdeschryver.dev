import { expect, test } from '@playwright/test';
import { contentItems, searchContent } from '../mcp/src/content';

// Keep the questions intact to exercise the same input a developer would give the agent.
const searches = [
	['How do I expose MCP tools in ASP.NET?', 'your-first-mcp-server-with-aspnet'],
	[
		'How do I test Angular signal inputs with inputBinding?',
		'using-the-new-bindings-api-to-test-angular-components-with-angular-testing-library',
	],
	[
		'How do I split Playwright tests into shards on GitHub Actions?',
		'using-playwright-test-shards-in-combination-with-a-job-matrix-to-improve-your-ci-speed',
	],
	['How do I use parameterized selectors in NgRx?', 'parameterized-selectors'],
	['How do I use Vitest with Angular Testing Library?', 'angular-testing-library-with-vitest'],
	[
		'How do I compare models with promptfoo?',
		'testing-ai-prompts-and-comparing-models-with-promptfoo',
	],
	[
		'How do I test httpResource with HttpTestingController?',
		'writing-resilient-angular-component-tests-that-use-httpresource-with-httptestingcontroller',
	],
	[
		'How do I test angular components without zone.js?',
		'introducing-angular-testing-library-zoneless',
	],
	[
		'How do I use a job matrix with Playwright?',
		'using-playwright-test-shards-in-combination-with-a-job-matrix-to-improve-your-ci-speed',
	],
	['How do I poll with an NgRx effect?', 'polling-with-a-ngrx-effect'],
	['test.describe.configure', 'the-different-retry-apis-from-playwright'],
	['@testing-library/angular/zoneless', 'introducing-angular-testing-library-zoneless'],
	['WithToolsFromAssembly', 'your-first-mcp-server-with-aspnet'],
	['SearchProducts()', 'your-first-mcp-server-with-aspnet'],
	['inputBinding()', 'introducing-angular-testing-library-zoneless'],
];

test('developer questions and exact API names lead to the relevant article', async ({
	request,
}) => {
	const index = await request.get('/content.json');
	const items = contentItems(await index.json(), index.url());
	for (const [query, slug] of searches) {
		const [first] = searchContent(items, { query });
		expect.soft(first?.slug, query).toBe(slug);
	}
});

test('the authored bit summary is visible in the archive, article and search index', async ({
	page,
	request,
}) => {
	const slug = 'inferred-type-predicates';
	const index = await request.get('/content.json');
	const bit = contentItems(await index.json(), index.url()).find((item) => item.slug === slug)!;
	expect(bit.description).toContain('TypeScript 5.5');
	const markdown = await (await request.get(`/bits/${slug}.md`)).text();
	expect(markdown).toContain(`description: ${bit.description}`);
	await page.goto('/bits');
	await expect(page.locator('main article').filter({ hasText: bit.title })).toContainText(
		bit.description,
	);
	await page.goto(`/bits/${slug}`);
	await expect(page.locator('main .summary')).toHaveText(bit.description);
	await expect(page.locator('meta[name=description]')).toHaveAttribute('content', bit.description);
});

test('a search on the blog overview also finds the bits and field notes', async ({ page }) => {
	const bit = page.locator('[data-post-slug="creating-a-good-looking-windows-terminal"]');
	const article = page.locator(
		'[data-post-slug="how-i-have-set-up-my-new-windows-development-environment-in-2022"]',
	);

	await page.goto('/blog');
	await expect(article).toBeVisible();
	await expect(bit).toHaveCount(0);
	await expect(page.locator('main .post-type')).toHaveCount(0);

	await page.goto('/blog?q=windows');
	await expect(page.getByRole('searchbox', { name: 'Search articles and notes' })).toHaveValue(
		'windows',
	);
	await expect(article.locator('.post-type')).toHaveText('Article');
	await expect(bit.locator('.post-type')).toHaveText('Bit');
	await expect(bit.getByRole('link', { name: 'Read more' })).toHaveAttribute(
		'href',
		/\/bits\/creating-a-good-looking-windows-terminal$/,
	);

	await page.goto('/blog?q=xmin');
	const fieldNote = page.locator('[data-post-slug="every-postgres-row-has-a-version-xmin"]');
	await expect(fieldNote.locator('.post-type')).toHaveText('Field Note');
	await expect(fieldNote.getByRole('link', { name: 'Read more' })).toHaveAttribute(
		'href',
		/\/field-notes\/every-postgres-row-has-a-version-xmin$/,
	);
});

test('both spellings of Entity Framework find every Bit and the xmin note', async ({ page }) => {
	await page.goto('/blog?q=Entity+Framework');
	const search = page.getByRole('searchbox', { name: 'Search articles and notes' });
	await expect(search).toHaveValue('Entity Framework');
	for (const query of ['Entity Framework', 'entity-framework']) {
		await search.fill(query);
		await expect(page.locator('.post-type').filter({ hasText: /^Bit$/ })).toHaveCount(7);
		await expect(
			page.locator('[data-post-slug="every-postgres-row-has-a-version-xmin"]'),
		).toBeVisible();
	}
	await page.goto('/bits?q=Entity+Framework');
	const tag = page.getByRole('button', { name: '# entity-framework' });
	await expect(tag).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('main article')).toHaveCount(7);
	await tag.click();
	await expect(page).toHaveURL('/bits');
});

test('the .NET topic lists the articles and bits that spell the tag as dotnet', async ({
	page,
}) => {
	await page.goto('/blog?q=.NET');
	await expect(
		page.locator('[data-post-slug="wolverine-embraces-observability"] .post-type'),
	).toHaveText('Article');
	await expect(page.locator('[data-post-slug="switch-exhaustiveness"] .post-type')).toHaveText(
		'Bit',
	);
});

test('related articles connect blog posts and bits in both directions', async ({ page }) => {
	const related = page.getByRole('heading', { name: 'Related articles' }).locator('+ ul');

	await page.goto('/blog/how-i-have-set-up-my-new-windows-development-environment-in-2022');
	const bit = related.getByRole('listitem').filter({ hasText: 'Creating a good-looking' });
	await expect(bit).toContainText('Bit');
	await expect(bit.getByRole('link')).toHaveAttribute(
		'href',
		/\/bits\/creating-a-good-looking-windows-terminal$/,
	);

	await page.goto('/bits/creating-a-good-looking-windows-terminal');
	await expect(
		related.getByRole('link', {
			name: "How I've set up my new Windows development environment in 2022",
		}),
	).toHaveAttribute(
		'href',
		/\/blog\/how-i-have-set-up-my-new-windows-development-environment-in-2022$/,
	);

	await page.goto('/bits/load-testing');
	const otherBit = related.getByRole('listitem').filter({ hasText: 'Rate limiting' });
	await expect(otherBit).toContainText('Bit');
	await expect(otherBit.getByRole('link')).toHaveAttribute(
		'href',
		/\/bits\/rate-limiting-in-aspnet$/,
	);
});
