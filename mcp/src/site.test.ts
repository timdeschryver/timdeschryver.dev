import { describe, expect, it, vi } from 'vitest';
import { fetchAsset, fetchContentIndex } from './site';

const siteUrl = 'https://timdeschryver.dev';

function index(title: string) {
	return Response.json({
		posts: [{ title, tags: [], date: '2026-12-01', description: 'Example', slug: 'example' }],
		bits: [],
	});
}

describe('fetchAsset', () => {
	it('serves the 404 page without the cache policy of the missing file', async () => {
		const fetch = vi.fn(async (input: Request | string) =>
			typeof input === 'string'
				? new Response('<!doctype html>', {
						headers: {
							'Content-Type': 'text/html; charset=utf-8',
							'Cache-Control': 'public, max-age=0, must-revalidate',
						},
					})
				: new Response(null, {
						status: 404,
						headers: {
							'Content-Type': 'text/markdown; charset=utf-8',
							'Cache-Control': 'public, max-age=31536000, immutable',
						},
					}),
		);

		const response = await fetchAsset(
			{ SITE_URL: siteUrl, ASSETS: { fetch } },
			new Request(`${siteUrl}/_app/immutable/chunks/missing.md`),
		);

		expect(response.status).toBe(404);
		expect(response.headers.get('Cache-Control')).toBe('no-store');
		expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
		expect(await response.text()).toBe('<!doctype html>');
		expect(fetch).toHaveBeenLastCalledWith(`${siteUrl}/404.html`);
	});

	it('returns redirects and found assets as they are', async () => {
		const redirect = new Response(null, { status: 301, headers: { Location: '/blog' } });
		const fetch = vi.fn(async () => redirect);

		const response = await fetchAsset(
			{ SITE_URL: siteUrl, ASSETS: { fetch } },
			new Request(`${siteUrl}/posts/missing`),
		);

		expect(response).toBe(redirect);
		expect(fetch).toHaveBeenCalledTimes(1);
	});

	it('keeps the original response when the 404 page is missing', async () => {
		const fetch = vi.fn(async () => new Response(null, { status: 404 }));

		const response = await fetchAsset(
			{ SITE_URL: siteUrl, ASSETS: { fetch } },
			new Request(`${siteUrl}/missing`),
		);

		expect(response.status).toBe(404);
		expect(fetch).toHaveBeenCalledTimes(2);
	});
});

describe('fetchContentIndex', () => {
	it('reuses an unchanged index and picks up new content on the next fetch', async () => {
		const fetch = vi
			.fn()
			.mockResolvedValueOnce(index('Original'))
			.mockResolvedValueOnce(index('Original'))
			.mockResolvedValueOnce(index('Updated'));
		const site = { SITE_URL: siteUrl, ASSETS: { fetch } };

		const first = await fetchContentIndex(site);
		expect(await fetchContentIndex(site)).toBe(first);
		expect(await fetchContentIndex(site)).toMatchObject([{ title: 'Updated' }]);
		expect(fetch).toHaveBeenCalledWith(`${siteUrl}/content.json`);
	});

	it('keeps canonical URLs specific to the site for identical content', async () => {
		const assets = { fetch: async () => index('Example') };
		await fetchContentIndex({ SITE_URL: siteUrl, ASSETS: assets });
		const preview = 'https://preview.example.com';
		expect(await fetchContentIndex({ SITE_URL: preview, ASSETS: assets })).toMatchObject([
			{ url: preview + '/blog/example' },
		]);
	});
});
