import { parseContentIndex } from '#mcp/content.js';
import { describe, expect, it } from 'vitest';
import { contentListItem, withAttribution, withoutHeadingMarkers } from './markdown-pages';

describe('contentListItem', () => {
	it('writes llms.txt items the MCP server can read', () => {
		const llmsTxt = [
			'## Blog posts',
			'',
			contentListItem(
				{
					title: 'Escaped [brackets] and \\ slashes',
					description: 'A description\nover multiple lines',
					date: '2026-01-01',
					tags: ['Angular', '.NET'],
				},
				'https://timdeschryver.dev/blog/a-post.md',
			),
			'',
			'## Developer bits',
			'',
			contentListItem(
				{ title: 'A bit', description: 'Short', date: '2025-01-01', tags: [] },
				'https://timdeschryver.dev/bits/a-bit.md',
			),
		].join('\n');

		expect(parseContentIndex(llmsTxt)).toEqual([
			{
				type: 'blog',
				slug: 'a-post',
				title: 'Escaped [brackets] and \\ slashes',
				url: 'https://timdeschryver.dev/blog/a-post',
				markdownUrl: 'https://timdeschryver.dev/blog/a-post.md',
				date: '2026-01-01',
				topics: ['Angular', '.NET'],
				description: 'A description over multiple lines',
			},
			{
				type: 'bit',
				slug: 'a-bit',
				title: 'A bit',
				url: 'https://timdeschryver.dev/bits/a-bit',
				markdownUrl: 'https://timdeschryver.dev/bits/a-bit.md',
				date: '2025-01-01',
				topics: [],
				description: 'Short',
			},
		]);
	});
});

describe('withAttribution', () => {
	const canonical = 'https://timdeschryver.dev/blog/a-post';

	it('adds the author and the canonical URL to the front matter', () => {
		const markdown = ['---', 'title: A post', 'date: 2026-01-01', '---', '', 'The content'];

		expect(withAttribution(markdown.join('\n'), canonical)).toBe(
			[
				'---',
				'title: A post',
				'date: 2026-01-01',
				'author: Tim Deschryver',
				`canonical: ${canonical}`,
				'---',
				'',
				'The content',
			].join('\n'),
		);
	});

	it('keeps the attribution that is already in the front matter', () => {
		const markdown = ['---', 'title: A post', 'author: Someone else', '---', '', '---', 'Content'];

		expect(withAttribution(markdown.join('\n'), canonical)).toBe(
			[
				'---',
				'title: A post',
				'author: Someone else',
				`canonical: ${canonical}`,
				'---',
				'',
				'---',
				'Content',
			].join('\n'),
		);
	});

	it('creates the front matter when the Markdown has none', () => {
		expect(withAttribution('# A post', canonical)).toBe(
			['---', 'author: Tim Deschryver', `canonical: ${canonical}`, '---', '', '# A post'].join(
				'\n',
			),
		);
	});
});

describe('withoutHeadingMarkers', () => {
	it('removes the anchor and the table of contents marker from headings', () => {
		const markdown = [
			'## A question? {#the-old-anchor}',
			'',
			'### A detail <!-- omit in toc -->',
			'',
			'#### Both {#both} <!-- omit in toc -->',
		];

		expect(withoutHeadingMarkers(markdown.join('\n'))).toBe(
			['## A question?', '', '### A detail', '', '#### Both'].join('\n'),
		);
	});

	it('leaves paragraphs and code blocks untouched', () => {
		const markdown = [
			'Use `{#anchor}` to keep the anchor of a heading.',
			'',
			'```md',
			'## A heading {#anchor} <!-- omit in toc -->',
			'```',
		].join('\n');

		expect(withoutHeadingMarkers(markdown)).toBe(markdown);
	});
});
