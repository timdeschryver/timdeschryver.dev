import { describe, expect, it } from 'vitest';
import { relatedLinks, type LinkedContent } from './related-links';

function content(
	type: LinkedContent['type'],
	slug: string,
	outgoingPaths: string[] = [],
): LinkedContent {
	return { type, slug, title: `${type} ${slug}`, outgoingPaths };
}

describe('relatedLinks', () => {
	it('links a blog post to the bit it refers to, and the bit back to the blog post', () => {
		const post = content('blog', 'typed-http-clients', ['/bits/http-files']);
		const bit = content('bit', 'http-files');

		expect(relatedLinks(post, [post, bit])).toEqual([
			{ type: 'bit', slug: 'http-files', title: 'bit http-files' },
		]);
		expect(relatedLinks(bit, [post, bit])).toEqual([
			{ type: 'blog', slug: 'typed-http-clients', title: 'blog typed-http-clients' },
		]);
	});

	it('links a bit to another bit', () => {
		const loadTesting = content('bit', 'load-testing', ['/bits/rate-limiting']);
		const rateLimiting = content('bit', 'rate-limiting');

		expect(relatedLinks(loadTesting, [loadTesting, rateLimiting])).toEqual([
			{ type: 'bit', slug: 'rate-limiting', title: 'bit rate-limiting' },
		]);
		expect(relatedLinks(rateLimiting, [loadTesting, rateLimiting])).toEqual([
			{ type: 'bit', slug: 'load-testing', title: 'bit load-testing' },
		]);
	});

	it('lists the outgoing links first and each related item once', () => {
		const post = content('blog', 'post', ['/bits/both-ways', '/bits/both-ways', '/bits/outgoing']);
		const incoming = content('bit', 'incoming', ['/blog/post']);
		const outgoing = content('bit', 'outgoing');
		const bothWays = content('bit', 'both-ways', ['/blog/post']);

		expect(
			relatedLinks(post, [incoming, outgoing, bothWays, post]).map(({ slug }) => slug),
		).toEqual(['outgoing', 'both-ways', 'incoming']);
	});

	it('tells a blog post and a bit with the same slug apart', () => {
		const post = content('blog', 'signals', ['/bits/signals']);
		const bit = content('bit', 'signals');
		const other = content('blog', 'other', ['/blog/signals']);

		expect(relatedLinks(post, [post, bit, other])).toEqual([
			{ type: 'bit', slug: 'signals', title: 'bit signals' },
			{ type: 'blog', slug: 'other', title: 'blog other' },
		]);
		expect(relatedLinks(bit, [post, bit, other])).toEqual([
			{ type: 'blog', slug: 'signals', title: 'blog signals' },
		]);
	});

	it('links a field note to the blog post and the bit it refers to', () => {
		const fieldNote = content('field-note', 'row-versions', ['/blog/concurrency', '/bits/xmin']);
		const post = content('blog', 'concurrency');
		const bit = content('bit', 'xmin');

		expect(relatedLinks(fieldNote, [post, bit, fieldNote])).toEqual([
			{ type: 'blog', slug: 'concurrency', title: 'blog concurrency' },
			{ type: 'bit', slug: 'xmin', title: 'bit xmin' },
		]);
		expect(relatedLinks(post, [post, bit, fieldNote])).toEqual([
			{ type: 'field-note', slug: 'row-versions', title: 'field-note row-versions' },
		]);
	});

	it('ignores links to other pages and to the content itself', () => {
		const post = content('blog', 'playwright', ['/topics/playwright', '/blog', '/blog/playwright']);
		const bit = content('bit', 'playwright');

		expect(relatedLinks(post, [post, bit])).toEqual([]);
		expect(relatedLinks(bit, [post, bit])).toEqual([]);
	});
});
