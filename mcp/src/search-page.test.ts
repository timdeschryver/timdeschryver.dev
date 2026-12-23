import { describe, expect, it, vi } from 'vitest';
import type { ContentItem } from './content';
import { searchPage, searchResults } from './search-page';

function item(overrides: Partial<ContentItem>): ContentItem {
	return {
		type: 'blog',
		title: 'Example',
		slug: 'example',
		description: 'An example',
		date: '2026-12-01',
		topics: [],
		url: 'https://timdeschryver.dev/blog/example',
		markdownUrl: 'https://timdeschryver.dev/blog/example.md',
		...overrides,
	};
}

describe('searchResults', () => {
	it('links to the matching content on the same host', () => {
		const html = searchResults([item({ title: 'Playwright shards' }), item({ title: 'Other' })], {
			query: 'playwright',
			topic: '',
		});

		expect(html).toContain('<strong>1 result</strong> for “playwright”');
		expect(html).toContain('<a href="/blog/example" class="mark-hover">Playwright shards</a>');
		expect(html).toContain('<time datetime="2026-12-01">December 01, 2026</time>');
		expect(html).not.toContain('Other');
	});

	it('only returns content with the topic', () => {
		const html = searchResults(
			[
				item({ title: 'Test a component', topics: ['Angular Testing Library'] }),
				item({ title: 'Angular signals', topics: ['Angular'] }),
			],
			{ query: '', topic: 'Angular Testing Library' },
		);

		expect(html).toContain('Test a component');
		expect(html).not.toContain('Angular signals');
	});

	it('returns all results', () => {
		const items = Array.from({ length: 60 }, () => item({ topics: ['Angular'] }));

		expect(searchResults(items, { query: '', topic: 'Angular' })).toContain('60 results');
	});

	it('returns all content for a blank search, newest first', () => {
		const html = searchResults(
			[
				item({ title: 'Older article', date: '2025-01-01' }),
				item({ title: 'Newer bit', type: 'bit', date: '2026-01-01' }),
			],
			{ query: '', topic: '' },
		);

		expect(html).toContain('<p role="status"><strong>2 results</strong></p>');
		expect(html).toMatch(/Newer bit.*Older article/);
	});

	it.each(['missing', 'how to'])('has no results for %j', (query) => {
		const html = searchResults([item({})], { query, topic: '' });

		expect(html).toContain('0 results');
		expect(html).not.toContain('<ol>');
	});

	it('escapes the search and the content', () => {
		const html = searchResults(
			[item({ title: '<b>"Title"</b>', description: '<img src=x>', topics: ['<script>'] })],
			{ query: '<b>', topic: '<script>' },
		);

		expect(html).toContain('for “&#60;script&#62; &#60;b&#62;”');
		expect(html).toContain('&#60;b&#62;&#34;Title&#34;&#60;/b&#62;');
		expect(html).not.toMatch(/<(b|img|script)\b/);
	});
});

describe('searchPage', () => {
	const url = 'https://timdeschryver.dev/search';

	it('serves the page as it is without a search', async () => {
		const page = new Response('<!doctype html>');
		const fetch = vi.fn(async () => page);
		const site = { SITE_URL: 'https://timdeschryver.dev', ASSETS: { fetch } };

		expect(await searchPage(new Request(url), site)).toBe(page);
		expect(fetch).toHaveBeenCalledExactlyOnceWith(url);
	});
});
