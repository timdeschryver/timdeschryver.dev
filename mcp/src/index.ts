import { McpServer } from '@modelcontextprotocol/server';
import { createMcpHandler } from 'agents/mcp/server';
import { z } from 'zod';
import { handleA2ARequest } from './a2a';
import { contentTypes, markdownPath, searchContent } from './content';
import { withRange } from './range';
import { searchPage } from './search-page';
import { serverCard, serverCardMediaType, serverInfo } from './server-card';
import { fetchAsset, fetchContentIndex, fetchText, formatItem, type Site } from './site';

const searchInput = z.object({
	query: z
		.string()
		.optional()
		.describe('Keywords, an API name or a question, e.g. "How do I test Angular signal inputs?"'),
	type: z
		.enum(contentTypes)
		.optional()
		.describe('Return only blog posts, field notes, developer bits or curated topic guides'),
	topic: z.string().optional().describe('Only return content with this topic, e.g. "Angular"'),
	limit: z.number().int().min(1).max(50).default(10),
});

const readInput = z.object({
	url: z
		.string()
		.describe(
			'The URL returned by search_content, e.g. "https://timdeschryver.dev/topics/playwright"',
		),
});

// Cloudflare serves matching static assets directly. Only the APIs, the search page, videos and
// unmatched URLs reach here.
export default {
	async fetch(request, env, ctx) {
		const { pathname } = new URL(request.url);
		if (pathname === '/mcp/server-card') {
			return serverCardResponse(request, env.SITE_URL);
		}
		if (pathname === '/a2a') {
			return handleA2ARequest(request, env);
		}
		if (pathname === '/mcp' || pathname.startsWith('/mcp/')) {
			return createMcpHandler(() => createServer(env))(request, env, ctx);
		}
		if (pathname === '/search') {
			return searchPage(request, env);
		}

		return withRange(request, await fetchAsset(env, request));
	},
} satisfies ExportedHandler<Site>;

function createServer(site: Site) {
	const server = new McpServer(serverInfo, {
		instructions:
			'Use search_content to find topic guides, blog posts, field notes and developer bits by Tim Deschryver about .NET, Angular, testing, and AI-assisted development, then read_content to read one as Markdown. Cite the canonical URL (without the .md suffix).',
	});

	server.registerTool(
		'search_content',
		{
			title: 'Search content',
			description:
				'Searches topic guides, blog posts, field notes and developer bits by title, topic, description, heading and API name. Without a query, returns the most recent content.',
			inputSchema: searchInput,
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		async (query) => {
			const items = await fetchContentIndex(site);
			const results = searchContent(items, query);
			const text = results.length ? results.map(formatItem).join('\n') : 'No content found.';
			return { content: [{ type: 'text', text }] };
		},
	);

	server.registerTool(
		'read_content',
		{
			title: 'Read content',
			description:
				'Returns a topic guide, blog post, field note or developer bit as Markdown, including its front matter.',
			inputSchema: readInput,
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		async ({ url }) => {
			const path = markdownPath(url, site.SITE_URL);
			const markdown = path && (await fetchText(site, path, false));
			if (!markdown) {
				return {
					content: [
						{
							type: 'text',
							text: `No article or guide found at ${url}. Use search_content to find the URL.`,
						},
					],
					isError: true,
				};
			}

			return { content: [{ type: 'text', text: markdown }] };
		},
	);

	const indexUrl = new URL('/llms.txt', site.SITE_URL).href;
	server.registerResource(
		'content-index',
		indexUrl,
		{
			title: 'Content index',
			description:
				'All topic guides, blog posts, field notes and developer bits with their date, topics and description',
			mimeType: 'text/plain',
		},
		async (uri) => ({
			contents: [
				{ uri: uri.href, mimeType: 'text/plain', text: await fetchText(site, '/llms.txt') },
			],
		}),
	);

	return server;
}

function serverCardResponse(request: Request, siteUrl: string) {
	const headers = {
		'Access-Control-Allow-Origin': '*',
		'Access-Control-Allow-Methods': 'GET',
		'Access-Control-Allow-Headers': 'Content-Type, If-None-Match',
		'Access-Control-Expose-Headers': 'ETag',
	};

	if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
	if (request.method !== 'GET' && request.method !== 'HEAD') {
		return new Response('Method Not Allowed', {
			status: 405,
			headers: { ...headers, Allow: 'GET' },
		});
	}

	return new Response(JSON.stringify(serverCard(siteUrl), null, '\t'), {
		headers: {
			...headers,
			'Content-Type': serverCardMediaType,
			'Cache-Control': 'public, max-age=3600',
		},
	});
}
