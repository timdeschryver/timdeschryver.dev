import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';

test.describe('page metadata without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	for (const [path, keyword] of Object.entries({
		'/': 'Playwright',
		'/blog': '.NET',
		'/bits': 'devtools',
		'/field-notes': 'C#',
		'/blog/testing-ai-prompts-and-comparing-models-with-promptfoo': 'Prompt Engineering',
		'/bits/http-files': 'devtools',
		'/field-notes/every-postgres-row-has-a-version-xmin': 'PostgreSQL',
	})) {
		test(path, async ({ page }) => {
			await page.goto(path, { waitUntil: 'domcontentloaded' });
			const head = page.locator('head');
			const keywords = await head.locator('meta[name="keywords"]').getAttribute('content');
			expect(keywords?.split(', ')).toContain(keyword);
			if (/^\/(blog|bits|field-notes)\//.test(path)) {
				const tags = await head
					.locator('meta[property="article:tag"]')
					.evaluateAll((elements) => elements.map((tag) => tag.getAttribute('content')));
				expect(keywords).toBe(tags.join(', '));
			} else {
				expect(keywords?.split(', ')).toHaveLength(15);
			}
			await expect(head.locator('meta[name="author"]')).toHaveAttribute(
				'content',
				'Tim Deschryver',
			);
			for (const name of ['twitter:site', 'twitter:creator']) {
				await expect(head.locator(`meta[name="${name}"]`)).toHaveAttribute(
					'content',
					'@tim_deschryver',
				);
			}
			await expect(head.locator('meta[name="format-detection"]')).toHaveAttribute(
				'content',
				'telephone=no',
			);
			await expect(head.locator('link[rel="describedby"]')).toHaveAttribute('href', '/llms.txt');

			const canonical = await head.locator('link[rel="canonical"]').getAttribute('href');
			expect(new URL(canonical!).pathname).toBe(path);
			await expect(head.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
				'href',
				canonical!,
			);
		});
	}
});

test('sitemap works and can navigate to random pages', async ({ page, request }) => {
	const sitemapUrls = await test.step('get sitemap and parse urls', async () => {
		const sitemap = await request.get(`/sitemap.xml`);
		expect(sitemap.ok()).toBeTruthy();

		const sitemapXml = await sitemap.text();
		const urls = [...sitemapXml.matchAll(/<loc>(.+?)<\/loc>/g)];
		expect(urls.length).toBeGreaterThan(50);
		expect(sitemapXml).not.toContain('<changefreq>');
		expect(sitemapXml).not.toContain('<priority>');
		const paths = urls.map(([_, url]) => new URL(url).pathname);
		expect(paths.some((path) => path.startsWith('/resources/'))).toBeFalsy();
		return paths.filter((url) => url.startsWith('/blog/'));
	});

	const randomPosts = sitemapUrls.sort(() => 0.5 - Math.random()).slice(0, 10);
	expect(randomPosts).toHaveLength(10);
	for (const post of randomPosts) {
		await test.step(`${post} loads`, async () => {
			const response = await page.goto(post);
			expect(response?.ok()).toBeTruthy();

			// A browser may already have the article's banner cached and return a 304.
			const banner = await request.get(`${post}/images/banner.webp`);
			expect(banner.ok()).toBeTruthy();
			expect(banner.headers()['content-type']).toContain('image/webp');

			// await injectAxe(page);
			// await checkA11y(page);
		});
	}
});

test('llms index exposes curated content', async ({ request }) => {
	const response = await request.get('/llms.txt');
	expect(response.ok()).toBeTruthy();
	expect(response.headers()['content-type']).toContain('text/plain');

	const llms = await response.text();
	expect(llms).toContain('# Tim Deschryver');
	expect(llms).toContain('## Blog posts');
	expect(llms).toContain('## Developer bits');
	expect(llms).not.toContain('/resources/');
	expect(llms).toContain('/blog/testing-ai-prompts-and-comparing-models-with-promptfoo.md');
	// the index is complete, not a recent-only window
	expect(llms).toContain('/blog/a-cheat-sheet-to-migrate-from-moq-to-nsubstitute.md');
});

test('articles are available as plain markdown', async ({ request }) => {
	const response = await request.get(
		'/blog/testing-ai-prompts-and-comparing-models-with-promptfoo.md',
	);
	expect(response.ok()).toBeTruthy();
	expect(response.headers()['content-type']).toContain('text/markdown');

	const markdown = await response.text();
	expect(markdown).toContain('title: ');
	expect(markdown).toContain('author: Tim Deschryver');
	expect(markdown).toMatch(
		/^canonical: https?:\/\/.+\/blog\/testing-ai-prompts-and-comparing-models-with-promptfoo$/m,
	);
	expect(markdown).toContain('## ');

	const bitResponse = await request.get('/bits/http-files.md');
	expect(bitResponse.ok()).toBeTruthy();
	expect(bitResponse.headers()['content-type']).toContain('text/markdown');
	expect(await bitResponse.text()).toMatch(/^canonical: https?:\/\/.+\/bits\/http-files$/m);
});

test('api catalog links to the openapi description', async ({ request }) => {
	const response = await request.get('/.well-known/api-catalog');
	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toContain('application/linkset+json');

	const { linkset } = await response.json();
	expect(linkset).toHaveLength(1);
	const [api] = linkset;
	expect(api.anchor).toMatch(/^https?:\/\//);
	expect(api['service-doc'][0].href).toMatch(/\/llms\.txt$/);

	const openapi = await request.get(new URL(api['service-desc'][0].href).pathname);
	expect(openapi.ok()).toBeTruthy();
	const description = await openapi.json();
	expect(description.openapi).toBe('3.1.0');
	expect(Object.keys(description.paths)).toContain('/blog/{slug}.md');

	const head = await request.head('/.well-known/api-catalog');
	expect(head.ok()).toBeTruthy();
	expect(head.headers()['link']).toContain('rel="api-catalog"');
});

test('web bot auth key directory is signed', async ({ request }) => {
	const response = await request.get('/.well-known/http-message-signatures-directory');
	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toBe(
		'application/http-message-signatures-directory+json',
	);

	const { keys } = await response.json();
	expect(keys.length).toBeGreaterThan(0);
	for (const key of keys) {
		expect(key).toEqual({
			kty: 'OKP',
			crv: 'Ed25519',
			x: expect.any(String),
			kid: expect.any(String),
		});
	}

	const signatureInput = response.headers()['signature-input'];
	expect(signatureInput).toContain('("@authority";req)');
	expect(signatureInput).toContain('tag="http-message-signatures-directory"');
	expect(signatureInput).toContain(`keyid="${keys[0].kid}"`);
	expect(response.headers()['signature']).toMatch(/^sig1=:.+:$/);
});

test('a2a agent card describes the agent and its skills', async ({ request }) => {
	const response = await request.get('/.well-known/agent-card.json');
	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toContain('application/json');

	const card = await response.json();
	expect(card.name).toBeTruthy();
	expect(card.description).toBeTruthy();
	expect(card.version).toBeTruthy();
	expect(card.capabilities).toBeDefined();
	expect(card.supportedInterfaces.length).toBeGreaterThan(0);
	for (const agentInterface of card.supportedInterfaces) {
		expect(agentInterface.url).toMatch(/^https?:\/\//);
		expect(agentInterface.protocolBinding).toBeTruthy();
		expect(agentInterface.protocolVersion).toBeTruthy();
	}
	expect(card.skills.length).toBeGreaterThan(0);
	for (const skill of card.skills) {
		expect(skill).toEqual(
			expect.objectContaining({
				id: expect.any(String),
				name: expect.any(String),
				description: expect.any(String),
				tags: expect.any(Array),
			}),
		);
	}
});

test('agent skills index links to skills that match their digest', async ({ request }) => {
	const response = await request.get('/.well-known/agent-skills/index.json');
	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toContain('application/json');

	const index = await response.json();
	expect(index.$schema).toBe('https://schemas.agentskills.io/discovery/0.2.0/schema.json');
	expect(index.skills).not.toHaveLength(0);

	for (const skill of index.skills) {
		expect(skill.name).toMatch(/^(?!.*--)[a-z0-9][a-z0-9-]{0,63}(?<!-)$/);
		expect(skill.type).toBe('skill-md');
		expect(skill.description.length).toBeGreaterThan(0);
		expect(skill.digest).toMatch(/^sha256:[0-9a-f]{64}$/);

		const artifact = await request.get(skill.url);
		expect(artifact.ok()).toBeTruthy();
		expect(artifact.headers()['content-type']).toContain('text/markdown');
		const digest = createHash('sha256')
			.update(await artifact.body())
			.digest('hex');
		expect(skill.digest).toBe(`sha256:${digest}`);
		expect(await artifact.text()).toContain(`name: ${skill.name}`);
	}
});

test('mcp server card points to the mcp endpoint', async ({ request }) => {
	const response = await request.get('/.well-known/mcp/server-card.json');
	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toContain('application/json');
	expect(response.headers()['access-control-allow-origin']).toBe('*');

	const card = await response.json();
	expect(card.$schema).toBe(
		'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
	);
	expect(card.name).toBe('dev.timdeschryver/content');
	expect(card.version).toMatch(/^\d+\.\d+\.\d+$/);
	expect(card.description).toBeTruthy();
	expect(card.remotes).toHaveLength(1);
	expect(card.remotes[0].type).toBe('streamable-http');
	expect(card.remotes[0].url).toMatch(/^https?:\/\/.+\/mcp$/);
});

test('rss feed is served as rss', async ({ request }) => {
	const response = await request.get('/blog/rss.xml');
	expect(response.ok()).toBeTruthy();
	expect(response.headers()['content-type']).toContain('application/rss+xml');
	expect(await response.text()).toContain('<rss ');
});

test('security.txt points to github and has not expired', async ({ request }) => {
	const response = await request.get('/.well-known/security.txt');
	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toContain('text/plain');

	const security = await response.text();
	expect(security).toContain(
		'Contact: https://github.com/timdeschryver/timdeschryver.dev/security/advisories/new',
	);
	expect(security).toMatch(/^Canonical: https?:\/\/.+\/\.well-known\/security\.txt$/m);

	const expires = new Date(security.match(/^Expires: (.+)$/m)?.[1] ?? '');
	const oneYearFromNow = new Date();
	oneYearFromNow.setUTCFullYear(oneYearFromNow.getUTCFullYear() + 1);
	expect(expires.getTime()).toBeGreaterThan(Date.now());
	expect(expires.getTime()).toBeLessThan(oneYearFromNow.getTime());
});

test('ai.txt describes the AI usage preferences and links to the content index', async ({
	request,
}) => {
	const response = await request.get('/.well-known/ai.txt');
	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toContain('text/plain');

	const policy = await response.text();
	expect(policy).toContain('Site-URL: https://timdeschryver.dev');
	expect(policy).toContain('Training: allow');
	expect(policy).toContain('Indexing: allow');
	expect(policy).toContain('https://timdeschryver.dev/llms.txt');
});

test('robots explicitly permits AI search crawlers', async ({ request }) => {
	const response = await request.get('/robots.txt');
	expect(response.ok()).toBeTruthy();

	const robots = await response.text();
	expect(robots).toContain('Sitemap: https://timdeschryver.dev/sitemap.xml');
	expect(robots).toContain('https://timdeschryver.dev/.well-known/ai.txt');
	for (const crawler of [
		'OAI-SearchBot',
		'ChatGPT-User',
		'GPTBot',
		'Claude-SearchBot',
		'Claude-User',
		'ClaudeBot',
		'PerplexityBot',
		'Perplexity-User',
		'Google-Extended',
		'Applebot-Extended',
		'Meta-ExternalAgent',
	]) {
		// An optional Content-Signal line may sit between the User-agent and Allow directives.
		expect(robots).toMatch(
			new RegExp(`^User-agent: ${crawler}\\n(?:Content-Signal: [^\\n]+\\n)?Allow: /$`, 'm'),
		);
	}
});

test('articles connect author and website structured data', async ({ page }) => {
	await page.goto('/blog/testing-ai-prompts-and-comparing-models-with-promptfoo');
	const headerMargin = await page
		.locator('main > article > header')
		.evaluate((header) => Number.parseFloat(getComputedStyle(header).marginBottom));
	expect(headerMargin).toBeGreaterThanOrEqual(32);
	const json = await page.locator('script[type="application/ld+json"]').textContent();
	const structuredData = JSON.parse(json || '{}');
	const graph = structuredData['@graph'] as Record<string, unknown>[];
	const person = graph.find((entity) => entity['@id'] === 'https://timdeschryver.dev/#person');
	const website = graph.find((entity) => entity['@id'] === 'https://timdeschryver.dev/#website');
	const article = graph.find((entity) => entity['@type'] === 'BlogPosting');
	const breadcrumb = graph.find((entity) => entity['@type'] === 'BreadcrumbList');

	expect(person?.sameAs).toContain('https://github.com/timdeschryver');
	expect(person?.sameAs).toContain('https://twitter.com/tim_deschryver');
	expect(person?.award).toContain('Microsoft Most Valuable Professional');
	expect(person?.knowsAbout).toEqual(
		expect.arrayContaining(['Agentic AI', 'Angular Testing Library']),
	);
	expect(person?.worksFor).toEqual(expect.objectContaining({ name: 'dotNET lab' }));
	expect(person?.memberOf).toEqual(
		expect.arrayContaining([
			expect.objectContaining({ name: 'NgRx' }),
			expect.objectContaining({ name: 'Angular Testing Library' }),
		]),
	);
	expect(website?.publisher).toEqual({ '@id': person?.['@id'] });
	expect(article?.author).toEqual({ '@id': person?.['@id'] });
	expect(article?.isPartOf).toEqual({ '@id': website?.['@id'] });
	expect(article?.articleSection).toEqual(expect.arrayContaining(['AI']));
	expect(breadcrumb?.itemListElement).toHaveLength(3);
	await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute(
		'href',
		/\/blog\/testing-ai-prompts-and-comparing-models-with-promptfoo\.md$/,
	);
	await expect(page.locator('.article-summary')).toContainText('promptfoo');
});

test('homepage works ', async ({ page }) => {
	const response = await page.goto('/');
	expect(response?.ok()).toBeTruthy();
	await expect(page.getByRole('heading', { name: 'Currently exploring' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Agentic AI' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Sociocracy 3.0' })).toBeVisible();
	const socialProfiles = page.getByRole('navigation', { name: 'Social profiles' });
	await expect(socialProfiles.getByRole('link')).toHaveCount(4);
});

test('the blog serves the deployed build', async ({ page }) => {
	const response = await page.goto('/blog');
	expect(response?.ok()).toBeTruthy();

	const footer = page.getByRole('contentinfo');
	await expect(footer.getByRole('link', { name: 'Cloudflare' })).toBeVisible();
	const sha = process.env.GITHUB_SHA;
	if (sha && process.env.PLAYWRIGHT_TEST_BASE_URL) {
		await expect(footer.getByRole('link', { name: sha.slice(0, 6), exact: true })).toHaveAttribute(
			'href',
			`https://github.com/timdeschryver/timdeschryver.dev/commit/${sha}`,
		);
	}
});

test('bits index exposes summaries instead of duplicate full articles', async ({ page }) => {
	await page.goto('/bits');
	await expect(page.locator('main article')).not.toHaveCount(0);
	await expect(page.locator('main pre')).toHaveCount(0);
	const json = await page.locator('script[type="application/ld+json"]').textContent();
	const graph = JSON.parse(json || '{}')['@graph'] as Record<string, unknown>[];
	expect(graph.some((entity) => entity['@type'] === 'CollectionPage')).toBeTruthy();
	expect(graph.some((entity) => entity['@type'] === 'ItemList')).toBeTruthy();
});

test('blog list shows subtle sequential post numbers', async ({ page }) => {
	await page.goto('/blog');
	const postNumbers = page.locator('.post-order');
	await expect(postNumbers.nth(0)).toHaveText('01');
	await expect(postNumbers.nth(1)).toHaveText('02');
});

test('translations works ', async ({ page }) => {
	await page.goto('/blog/single-component-angular-modules-and-component-tests-go-hand-in-hand');
	await expect(
		page.getByText('Thanks to the ❤️ community you can also read this post in:'),
	).toBeVisible();
	await expect(page.getByRole('link', { name: 'Español' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Dany Paredes' })).toBeVisible();
});
