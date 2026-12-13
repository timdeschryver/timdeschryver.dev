import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { publicUrl } from '#lib/variables.js';
import { contentHref } from '#lib/content-href.js';
import {
	contentItems,
	contentTypes,
	searchContent as searchIndex,
	type ContentIndex,
	type ContentType,
} from '#mcp/content.js';

// Exposes the site's actions as tools to AI agents in the browser, see https://webmachinelearning.github.io/webmcp/
// The API moved from navigator.modelContext to document.modelContext, browsers can expose either one

interface ModelContextTool {
	name: string;
	title?: string;
	description: string;
	inputSchema?: object;
	annotations?: { readOnlyHint?: boolean };
	execute: (input: ToolInput, options?: { signal?: AbortSignal }) => Promise<unknown>;
}

interface ModelContext {
	registerTool(tool: ModelContextTool, options?: { signal?: AbortSignal }): Promise<void> | void;
}

type ToolInput = Record<string, unknown> | undefined;

const slugPattern = /^[\w-]+$/;
let contentIndex: Promise<ContentIndex> | undefined;

const tools: ModelContextTool[] = [
	{
		name: 'search_content',
		title: 'Search articles and guides',
		description:
			"Search Tim Deschryver's topic guides, blog posts, field notes and developer bits by relevance. Without a query, returns the most recent content.",
		inputSchema: {
			type: 'object',
			properties: {
				query: {
					type: 'string',
					description:
						'Keywords, an API name or a question, e.g. "How do I test Angular signal inputs?"',
				},
				type: {
					type: 'string',
					enum: ['all', ...contentTypes],
					description: 'The kind of content to search, defaults to all',
				},
				from: {
					type: 'string',
					format: 'date',
					description: 'Only include content published on or after this date (YYYY-MM-DD)',
				},
				to: {
					type: 'string',
					format: 'date',
					description: 'Only include content published on or before this date (YYYY-MM-DD)',
				},
				limit: {
					type: 'integer',
					minimum: 1,
					maximum: 100,
					description: 'The maximum number of results, defaults to 10',
				},
			},
			additionalProperties: false,
		},
		annotations: { readOnlyHint: true },
		execute: async (input) => searchContent(input ?? {}),
	},
	{
		name: 'get_content',
		title: 'Read an article or guide',
		description:
			'Get a topic guide, blog post, field note or developer bit as Markdown with front matter. Omit both type and slug to read the current page.',
		inputSchema: {
			type: 'object',
			properties: {
				type: {
					type: 'string',
					enum: contentTypes,
					description: 'The kind of content',
				},
				slug: {
					type: 'string',
					pattern: slugPattern.source,
					description: 'The slug returned by search_content',
				},
			},
			additionalProperties: false,
		},
		annotations: { readOnlyHint: true },
		execute: async (input, options) => getContent(input ?? {}, options?.signal),
	},
	{
		name: 'navigate',
		title: 'Open a page',
		description:
			'Open the home page, an overview (blog, field notes or developer bits), or a specific topic guide, blog post, field note or developer bit.',
		inputSchema: {
			type: 'object',
			properties: {
				page: {
					type: 'string',
					enum: ['home', 'blog', 'bits', 'field-notes', 'blog-post', 'bit', 'field-note', 'guide'],
					description: 'The page to open',
				},
				slug: {
					type: 'string',
					pattern: slugPattern.source,
					description:
						'The slug returned by search_content, required for "blog-post", "bit", "field-note" and "guide" pages',
				},
				query: {
					type: 'string',
					description: 'Keywords to filter the blog overview with, only used for the "blog" page',
				},
			},
			required: ['page'],
			additionalProperties: false,
		},
		execute: async (input) => navigate(input ?? {}),
	},
];

export function registerWebMcpTools(signal: AbortSignal) {
	const modelContext =
		(document as Document & { modelContext?: ModelContext }).modelContext ??
		(navigator as Navigator & { modelContext?: ModelContext }).modelContext;
	if (!modelContext) return;

	for (const tool of tools) {
		void registerTool(modelContext, tool, signal);
	}
}

async function registerTool(
	modelContext: ModelContext,
	tool: ModelContextTool,
	signal: AbortSignal,
) {
	try {
		await modelContext.registerTool(tool, { signal });
	} catch (error) {
		console.error(`Failed to register the WebMCP tool "${tool.name}".`, error);
	}
}

async function searchContent(input: Record<string, unknown>) {
	const index = await loadContentIndex();
	const type = isContentType(input.type) ? input.type : undefined;
	const from = Date.parse(text(input.from));
	const to = Date.parse(text(input.to));
	const limit =
		typeof input.limit === 'number' ? Math.min(Math.max(Math.trunc(input.limit), 1), 100) : 10;

	const content = contentItems(index, publicUrl()).filter((item) => {
		const date = Date.parse(item.date);
		return (Number.isNaN(from) || date >= from) && (Number.isNaN(to) || date <= to);
	});
	const matches = searchIndex(content, { query: text(input.query), type, limit: content.length });

	return {
		total: matches.length,
		results: matches.slice(0, limit).map((item) => ({
			type: item.type,
			slug: item.slug,
			title: item.title,
			description: item.description,
			date: item.date,
			tags: item.topics,
			url: item.url,
			markdownUrl: item.markdownUrl,
		})),
	};
}

async function getContent(input: Record<string, unknown>, signal?: AbortSignal) {
	const { type, slug } = input.type || input.slug ? contentInput(input) : currentContent();
	const response = await fetch(markdownPath(type, slug), { signal });
	if (!response.ok) {
		throw new Error(
			response.status === 404
				? `There is no ${type === 'blog' ? 'blog post' : type} with the slug "${slug}".`
				: `Failed to load "${slug}" (${response.status}).`,
		);
	}

	return {
		type,
		slug,
		url: publicUrl(contentPath(type, slug)),
		markdown: await response.text(),
	};
}

async function navigate(input: Record<string, unknown>) {
	const query = text(input.query);
	switch (input.page) {
		case 'home':
			await goto(resolve('/'));
			break;
		case 'blog':
			await goto(resolve(query ? `/blog?q=${encodeURIComponent(query)}` : '/blog'));
			break;
		case 'bits':
			await goto(resolve('/bits'));
			break;
		case 'field-notes':
			await goto(resolve('/field-notes'));
			break;
		case 'blog-post':
		case 'bit':
		case 'field-note':
		case 'guide':
			await goto(
				contentPath(input.page === 'blog-post' ? 'blog' : input.page, slugInput(input.slug)),
			);
			break;
		default:
			throw new Error(
				'The page must be one of "home", "blog", "bits", "field-notes", "blog-post", "bit", "field-note" or "guide".',
			);
	}

	return { url: location.href, title: document.title };
}

function loadContentIndex() {
	contentIndex ??= fetch(resolve('/content.json'))
		.then((response) => {
			if (!response.ok) {
				throw new Error(`Failed to load the content index (${response.status}).`);
			}
			return response.json();
		})
		.catch((error) => {
			// retry on the next call
			contentIndex = undefined;
			throw error;
		});
	return contentIndex;
}

function isContentType(type: unknown): type is ContentType {
	return contentTypes.some((candidate) => candidate === type);
}

function contentInput(input: Record<string, unknown>): { type: ContentType; slug: string } {
	if (!isContentType(input.type)) {
		throw new Error('The type must be "blog", "bit", "field-note" or "guide".');
	}
	return { type: input.type, slug: slugInput(input.slug) };
}

function slugInput(value: unknown) {
	const slug = text(value);
	if (!slugPattern.test(slug)) {
		throw new Error('A valid slug is required, use search_content to find it.');
	}
	return slug;
}

function currentContent(): { type: ContentType; slug: string } {
	const [, section, slug] =
		location.pathname.match(/^\/(blog|bits|field-notes|topics)\/([\w-]+)\/?$/) ?? [];
	if (!section || !slug) {
		throw new Error('No article or guide is open. Pass the type and slug of the content to read.');
	}
	if (section === 'topics') return { type: 'guide', slug };
	if (section === 'field-notes') return { type: 'field-note', slug };
	return { type: section === 'blog' ? 'blog' : 'bit', slug };
}

function contentPath(type: ContentType, slug: string) {
	if (type === 'guide') return resolve('/topics/[slug]', { slug });
	return contentHref(type, slug);
}

function markdownPath(type: ContentType, slug: string) {
	if (type === 'guide') return resolve('/topics/[slug].md', { slug });
	if (type === 'field-note') return resolve('/field-notes/[slug].md', { slug });
	return type === 'blog'
		? resolve('/blog/[slug].md', { slug })
		: resolve('/bits/[slug].md', { slug });
}

function text(value: unknown) {
	return typeof value === 'string' ? value.trim() : '';
}
