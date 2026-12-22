import { expect, test } from '@playwright/test';

test('specific legacy redirects take precedence over the posts wildcard', async ({ request }) => {
	for (const [path, destination, status] of [
		[
			'/posts/google-maps-as-an-angular-component',
			'/blog/google-maps-as-an-angular-component',
			301,
		],
		[
			'/posts/google-maps-as-an-angular-component/',
			'/blog/google-maps-as-an-angular-component',
			301,
		],
		['/posts/missing', '/blog', 301],
		['/bits/http-file', '/bits/http-files', 301],
		['/bits/http-file/', '/bits/http-files', 301],
		['/github', 'https://github.com/timdeschryver', 302],
		['/github/', 'https://github.com/timdeschryver', 302],
	] as const) {
		const response = await request.get(path, { maxRedirects: 0 });
		expect(response.status(), path).toBe(status);
		expect(new URL(response.headers().location, response.url()).href).toBe(
			new URL(destination, response.url()).href,
		);
	}
});

test('HTML revalidates and hashed SvelteKit assets have one immutable cache policy', async ({
	request,
}) => {
	const homepage = await request.get('/');
	expect(homepage.headers().link).toContain('</blog/rss.xml>');
	expect(homepage.headers()['cache-control']).toContain('must-revalidate');
	expect(homepage.headers()['strict-transport-security']).toContain('max-age=');
	const entry = (await homepage.text()).match(/_app\/immutable\/entry\/start\.[\w-]+\.js/);
	expect(entry).toBeTruthy();
	const asset = await request.head('/' + entry![0]);
	expect(asset.status()).toBe(200);
	expect(asset.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
});

test('unknown paths serve the SvelteKit 404 page without the headers of the missing file', async ({
	request,
}) => {
	for (const path of [
		'/missing-page-for-404-test',
		'/_app/immutable/chunks/missing-for-404-test.js',
		'/images/missing-for-404-test.png',
		'/blog/missing-for-404-test.md',
	]) {
		const response = await request.get(path);
		expect(response.status(), path).toBe(404);
		expect(response.headers()['content-type'], path).toContain('text/html');
		expect(response.headers()['cache-control'], path).toBe('no-store');
		expect(await response.text(), path).toContain('_app/immutable/');
	}
});

test('MCP searches the deployed index and A2A reads the deployed Markdown', async ({ request }) => {
	const card = await request.get('/mcp/server-card');
	expect(card.headers()['content-type']).toContain('application/mcp-server-card+json');
	const url = new URL('/topics/playwright', (await card.json()).websiteUrl).href;
	const search = await request.post('/mcp', {
		headers: { Accept: 'application/json, text/event-stream' },
		data: {
			jsonrpc: '2.0',
			id: 1,
			method: 'tools/call',
			params: { name: 'search_content', arguments: { query: 'Playwright', type: 'guide' } },
		},
	});
	expect(search.status()).toBe(200);
	expect(await search.text()).toContain(url);

	const read = await request.post('/a2a', {
		headers: { 'A2A-Version': '1.0' },
		data: {
			jsonrpc: '2.0',
			id: 2,
			method: 'SendMessage',
			params: { message: { messageId: 'read', role: 'ROLE_USER', parts: [{ text: url }] } },
		},
	});
	const markdown = await request.get('/topics/playwright.md');
	expect(markdown.status()).toBe(200);
	expect((await read.json()).result.message.parts[0].text).toBe(await markdown.text());
});
