import { expect, test } from 'vitest';
import { indexNowPaths } from './indexnow.js';

const registry = 'src/lib/topics.json';
const article = 'blog/a-post/index.md';
const playwright = { name: 'Playwright', slug: 'playwright' };
const ngrx = { name: 'NgRx', slug: 'ngrx' };

function snapshot(guides: { slug: string; name: string }[], tags?: string) {
	const files = new Map([[registry, JSON.stringify(guides)]]);
	if (tags) files.set(article, `---\ntags: ${tags}\n---\n\ntags: not metadata`);
	return (path: string) => files.get(path);
}

test('includes changed, new and removed guides once, leaving unchanged guides alone', () => {
	const updated = { ...ngrx, description: 'Updated reading path' };
	const before = snapshot([ngrx, playwright, { name: 'Old', slug: 'old' }]);
	const after = snapshot([updated, playwright, { name: 'Aspire', slug: 'aspire' }]);
	expect(indexNowPaths([registry], before, after)).toEqual([
		'/topics/aspire',
		'/topics/ngrx',
		'/topics/old',
	]);
});

test('uses the tags on both sides of a post edit, including removal and addition', () => {
	const before = snapshot([playwright, ngrx], 'Angular, NGRX');
	const after = snapshot([playwright, ngrx], '\n  - Playwright\n  - Testing');
	const noPost = snapshot([playwright, ngrx]);
	expect(indexNowPaths([article], before, after)).toEqual([
		'/blog',
		'/blog/a-post',
		'/topics/ngrx',
		'/topics/playwright',
	]);
	expect(indexNowPaths([article], before, noPost)).toEqual([
		'/blog',
		'/blog/a-post',
		'/topics/ngrx',
	]);
	expect(indexNowPaths([article], noPost, after)).toEqual([
		'/blog',
		'/blog/a-post',
		'/topics/playwright',
	]);
});

test('reports template changes for all guides, and keeps bit and asset changes separate', () => {
	const read = snapshot([ngrx, playwright], 'Playwright');
	expect(indexNowPaths(['src/routes/topics/[slug]/+page.svelte'], read, read)).toEqual([
		'/topics/ngrx',
		'/topics/playwright',
	]);
	expect(indexNowPaths(['bits/a-bit/index.md', 'blog/a-post/images/a.webp'], read, read)).toEqual([
		'/bits',
		'/bits/a-bit',
		'/blog',
		'/blog/a-post',
	]);
});
