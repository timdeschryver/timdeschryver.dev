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
