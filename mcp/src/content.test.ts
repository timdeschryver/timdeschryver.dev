import { describe, expect, it } from 'vitest';
import { contentItems, keywords, markdownPath, parseContentIndex, searchContent } from './content';

const siteUrl = 'https://timdeschryver.dev';

const llmsTxt = `# Tim Deschryver

## Main sections

- [Blog](https://timdeschryver.dev/blog): Long-form technical articles

## Blog posts

- [Testing Signals with Angular Testing Library](https://timdeschryver.dev/blog/testing-signals-with-angular-testing-library.md) (2024-04-11; topics: Angular Testing Library, Angular, Testing): TLDR: Angular Testing Library handles Signal properties.
- [Your first MCP server with ASP.NET](https://timdeschryver.dev/blog/your-first-mcp-server-with-aspnet.md) (2026-06-25; topics: .NET, AI, MCP): Query your application's data using natural language.
- [Escaped \\[brackets\\] and \\\\ slashes](https://timdeschryver.dev/blog/escaped.md) (2023-01-01; technical note): A description with \\[brackets\\]

## Developer bits

- [Inferred Type Predicates](https://timdeschryver.dev/bits/inferred-type-predicates.md) (2024-06-18; topics: typescript): Type predicates are inferred.

## Optional

- [RSS feed](https://timdeschryver.dev/blog/rss.xml): Full-content feed of long-form articles
`;

describe('parseContentIndex', () => {
	const items = parseContentIndex(llmsTxt);

	it('produces the same canonical guide from the JSON and Markdown indexes', () => {
		const guide = {
			slug: 'ngrx',
			title: 'NgRx guide',
			description: 'Where to start with NgRx.',
			date: '2026-12-12',
			tags: ['NgRx'],
		};
		const index = contentItems({ guides: [guide], posts: [], bits: [] }, siteUrl);
		const fallback = parseContentIndex(`## Topic guides
- [NgRx guide](${siteUrl}/topics/ngrx.md) (2026-12-12; topics: NgRx): Where to start with NgRx.
`);
		expect(index).toEqual(fallback);
		expect(searchContent(index, { type: 'guide', topic: 'ngrx' })).toMatchObject([
			{ type: 'guide', url: `${siteUrl}/topics/ngrx`, markdownUrl: `${siteUrl}/topics/ngrx.md` },
		]);
		expect(searchContent(index, { type: 'blog' })).toEqual([]);
	});

	it('finds a field note in both indexes with the same tag aliases as bits', () => {
		const note = {
			slug: 'xmin',
			title: 'PostgreSQL xmin',
			description: 'Preventing lost updates.',
			date: '2026-11-26',
			tags: ['Entity Framework', '.NET'],
		};
		const bit = {
			...note,
			slug: 'bulk-updates',
			title: 'Bulk updates',
			tags: ['entity-framework', 'dotnet'],
		};
		const index = contentItems({ posts: [], fieldNotes: [note], bits: [bit] }, siteUrl);
		const fallback = parseContentIndex(`## Field notes
- [PostgreSQL xmin](${siteUrl}/field-notes/xmin.md) (2026-11-26; topics: Entity Framework, .NET): Preventing lost updates.

## Developer bits
- [Bulk updates](${siteUrl}/bits/bulk-updates.md) (2026-11-26; topics: entity-framework, dotnet): Preventing lost updates.
`);
		expect(index).toEqual(fallback);
		for (const tag of ['Entity Framework', 'entity-framework', '.NET', 'dotnet']) {
			expect(searchContent(index, { topic: tag })).toEqual(index);
			expect(searchContent(index, { query: tag })).toEqual(index);
		}
		expect(searchContent(index, { type: 'field-note' })).toEqual([index[0]]);
	});

	it('reads the blog posts and bits', () => {
		expect(items.map((item) => [item.type, item.slug])).toEqual([
			['blog', 'testing-signals-with-angular-testing-library'],
			['blog', 'your-first-mcp-server-with-aspnet'],
			['blog', 'escaped'],
			['bit', 'inferred-type-predicates'],
		]);
	});

	it('reads the details of an item', () => {
		expect(items[1]).toEqual({
			type: 'blog',
			slug: 'your-first-mcp-server-with-aspnet',
			title: 'Your first MCP server with ASP.NET',
			url: 'https://timdeschryver.dev/blog/your-first-mcp-server-with-aspnet',
			markdownUrl: 'https://timdeschryver.dev/blog/your-first-mcp-server-with-aspnet.md',
			date: '2026-06-25',
			topics: ['.NET', 'AI', 'MCP'],
			description: "Query your application's data using natural language.",
		});
	});

	it('unescapes markdown text and allows content without topics', () => {
		expect(items[2]).toMatchObject({
			title: 'Escaped [brackets] and \\ slashes',
			topics: [],
			description: 'A description with [brackets]',
		});
	});
});

describe('keywords', () => {
	it('extracts distinct terms and simplifies ordinary plurals', () => {
		expect(keywords('Which articles explain how to test Angular components?')).toEqual([
			'test',
			'angular',
			'component',
		]);
		expect(keywords('Angular component components angular')).toEqual(['angular', 'component']);
	});

	it('keeps technical punctuation and API names ending in s', () => {
		expect(keywords('Posts about .NET, C#, C++ and Node.js.')).toEqual([
			'.net',
			'c#',
			'c++',
			'node.js',
		]);
		expect(
			keywords(
				'Use @testing-library/angular/zoneless, SearchProducts() or test.describe.configure()?',
			),
		).toEqual(['@testing-library/angular/zoneless', 'searchproducts', 'test.describe.configure']);
		expect(keywords('CSS class status')).toEqual(['css', 'class', 'status']);
	});
});

describe('searchContent', () => {
	const items = parseContentIndex(llmsTxt);

	it('returns the most recent content without a query', () => {
		expect(searchContent(items, { limit: 2 }).map((item) => item.slug)).toEqual([
			'your-first-mcp-server-with-aspnet',
			'inferred-type-predicates',
		]);
	});

	it('breaks score ties by newest date and keeps the original order for equal dates', () => {
		const older = { ...items[0], date: '2025-12-31' };
		const first = { ...items[0], date: '2026-01-01', slug: 'first' };
		const second = { ...first, slug: 'second' };
		expect(searchContent([older, first, second], { query: 'Angular' })).toEqual([
			first,
			second,
			older,
		]);
	});

	it('ranks title matches above description matches', () => {
		expect(searchContent(items, { query: 'Signal' }).map((item) => item.slug)).toEqual([
			'testing-signals-with-angular-testing-library',
		]);
		expect(searchContent(items, { query: 'mcp natural' }).map((item) => item.slug)).toEqual([
			'your-first-mcp-server-with-aspnet',
		]);
	});

	it('filters by type and topic', () => {
		expect(searchContent(items, { type: 'bit' }).map((item) => item.slug)).toEqual([
			'inferred-type-predicates',
		]);
		expect(searchContent(items, { topic: 'angular' }).map((item) => item.slug)).toEqual([
			'testing-signals-with-angular-testing-library',
		]);
	});

	it('rewards matching distinct question terms over repeating one in every field', () => {
		const repeated = {
			...items[0],
			title: 'How do I use Angular in my app?',
			topics: ['Angular'],
			description: 'Angular',
			searchTerms: ['angular'],
		};
		const specific = { ...items[1], title: 'Components', topics: [], description: 'Angular forms' };
		expect(searchContent([repeated, specific], { query: 'How do I use Angular forms?' })).toEqual([
			specific,
			repeated,
		]);
	});

	it('finds an API by name and ranks direct description matches first', () => {
		const api = { ...items[1], searchTerms: ['searchproducts', 'signal'] };
		expect(searchContent([api], { query: 'SearchProducts' })).toEqual([api]);
		expect(searchContent([api], { query: 'SearchProducts()' })).toEqual([api]);
		expect(searchContent([api, items[0]], { query: 'signal' })).toEqual([items[0], api]);
	});
});

describe('markdownPath', () => {
	it.each([
		['https://timdeschryver.dev/blog/a-post', '/blog/a-post.md'],
		['https://timdeschryver.dev/blog/a-post.md', '/blog/a-post.md'],
		['https://timdeschryver.dev/blog/a-post/', '/blog/a-post.md'],
		['/bits/a-bit', '/bits/a-bit.md'],
		['/field-notes/xmin', '/field-notes/xmin.md'],
		['https://timdeschryver.dev/field-notes/xmin.md', '/field-notes/xmin.md'],
		['/topics/ngrx', '/topics/ngrx.md'],
		['https://timdeschryver.dev/topics/playwright.md', '/topics/playwright.md'],
	])('resolves %s to %s', (url, path) => {
		expect(markdownPath(url, siteUrl)).toBe(path);
	});

	it.each([
		'https://example.com/blog/a-post',
		'https://example.com/field-notes/xmin',
		'/field-notes/xmin/images/diagram.webp',
		'https://example.com/topics/aspire',
		'/topics/aspire/another-page',
		'https://timdeschryver.dev/blog',
		'https://timdeschryver.dev/blog/a-post/images/banner.webp',
		'/blog/../llms.txt',
		'https://[invalid',
	])('rejects %s', (url) => {
		expect(markdownPath(url, siteUrl)).toBeUndefined();
	});
});
