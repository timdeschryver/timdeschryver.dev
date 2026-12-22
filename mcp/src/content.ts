// Shared by the static site and the Worker. Keep this module free of external dependencies.
import { normalizeTag } from './tags';

export const contentTypes = ['blog', 'bit', 'field-note', 'guide'] as const;
export type ContentType = (typeof contentTypes)[number];

export type ContentSummary = {
	title: string;
	slug: string;
	description: string;
	date: string;
	tags: string[];
	searchTerms?: string[];
};

export type ContentIndex = {
	posts: ContentSummary[];
	bits: ContentSummary[];
	// Older cached indexes predate topic guides and field notes.
	guides?: ContentSummary[];
	fieldNotes?: ContentSummary[];
};

export type ContentItem = Omit<ContentSummary, 'tags'> & {
	type: ContentType;
	url: string;
	markdownUrl: string;
	topics: string[];
};

export type ContentQuery = {
	query?: string;
	type?: ContentType;
	topic?: string;
	limit?: number;
};

const sections: Record<string, ContentType> = {
	'Topic guides': 'guide',
	'Blog posts': 'blog',
	'Field notes': 'field-note',
	'Developer bits': 'bit',
};

const paths = { blog: 'blog', bit: 'bits', 'field-note': 'field-notes', guide: 'topics' } as const;

// Matches the list items written by contentListItem (src/lib/markdown-pages.ts)
const itemPattern =
	/^- \[(?<title>(?:\\.|[^\\\]])+)\]\((?<markdownUrl>[^)\s]+\.md)\) \((?<date>\d{4}-\d{2}-\d{2}); (?:topics: (?<topics>[^)]*)|technical note)\): (?<description>.*)$/;

const contentPathPattern =
	/^\/(?<section>blog|bits|field-notes|topics)\/(?<slug>[\w-]+?)(?:\.md)?\/?$/;

export function contentItems(
	{ posts, bits, guides = [], fieldNotes = [] }: ContentIndex,
	siteUrl: string,
): ContentItem[] {
	function item({ tags, ...summary }: ContentSummary, type: ContentType): ContentItem {
		const url = new URL(`/${paths[type]}/${summary.slug}`, siteUrl).href;
		return { ...summary, type, topics: tags, url, markdownUrl: `${url}.md` };
	}
	return [
		...guides.map((guide) => item(guide, 'guide')),
		...posts.map((post) => item(post, 'blog')),
		...fieldNotes.map((note) => item(note, 'field-note')),
		...bits.map((bit) => item(bit, 'bit')),
	];
}

export function parseContentIndex(llmsTxt: string): ContentItem[] {
	const items: ContentItem[] = [];
	let type: ContentType | undefined;

	for (const line of llmsTxt.split('\n')) {
		if (line.startsWith('## ')) {
			type = sections[line.slice(3).trim()];
			continue;
		}

		const groups = type && itemPattern.exec(line)?.groups;
		const path = groups && contentPath(groups.markdownUrl);
		if (!type || !groups || path?.section !== paths[type]) continue;

		items.push({
			type,
			slug: path.slug,
			title: unescape(groups.title),
			url: groups.markdownUrl.replace(/\.md$/, ''),
			markdownUrl: groups.markdownUrl,
			date: groups.date,
			topics: groups.topics ? groups.topics.split(', ').map(unescape) : [],
			description: unescape(groups.description),
		});
	}

	return items;
}

// Keep punctuation inside technical names such as .NET, C#, Node.js and @scope/package.
const stopWords = new Set(
	`a about all an and any are article articles be bit bits blog by can could do does explain explains find for from get give have how i in is it me my of on or post posts read search show some tell that the there this to use using what when where which who why with write written you your`.split(
		' ',
	),
);

export function keywords(query: string) {
	const terms = new Set<string>();
	for (const word of query.split(/\s+/)) {
		const token = word.replace(/^[^\p{L}\p{N}.#+@]+|[^\p{L}\p{N}#+>]+$/gu, '');
		const term = token.toLowerCase();
		if (!term || stopWords.has(term)) continue;

		// Match "components" against "component" without stemming API names like SearchProducts.
		const plural = /^[A-Za-z][a-z]{2,}s$/.test(token) && !/(ss|us|is)$/.test(term);
		terms.add(plural ? term.slice(0, -1) : term);
	}
	return [...terms];
}

export function searchContent(
	items: ContentItem[],
	{ query, type, topic, limit = 10 }: ContentQuery,
) {
	const terms = keywords(query ?? '').map((term) => ({ term, tag: normalizeTag(term) }));
	const topicName = topic && normalizeTag(topic);

	return items
		.filter((item) => !type || item.type === type)
		.filter((item) => !topicName || item.topics.some((t) => normalizeTag(t) === topicName))
		.map((item) => ({ item, score: score(item, terms) }))
		.filter(({ score }) => terms.length === 0 || score > 0)
		.sort((a, b) => {
			if (a.score !== b.score) return b.score - a.score;
			// ISO dates (YYYY-MM-DD) sort chronologically without a locale-aware comparison.
			if (a.item.date === b.item.date) return 0;
			return a.item.date > b.item.date ? -1 : 1;
		})
		.slice(0, limit)
		.map(({ item }) => item);
}

// Resolves a canonical or Markdown URL (or path) to the path of its Markdown version
// Returns undefined for other URLs, so only the site's content is fetched
export function markdownPath(urlOrPath: string, siteUrl: string) {
	let url: URL;
	try {
		url = new URL(urlOrPath, siteUrl);
	} catch {
		return undefined;
	}

	if (url.host !== new URL(siteUrl).host) return undefined;
	const path = contentPath(url.href);
	return path && `/${path.section}/${path.slug}.md`;
}

function contentPath(url: string) {
	const groups = contentPathPattern.exec(new URL(url).pathname)?.groups;
	return groups && { section: groups.section, slug: groups.slug };
}

// Count each keyword once, in its strongest field. Two distinct description matches
// outweigh one word repeated in the title, tags, description and examples.
function score(item: ContentItem, terms: { term: string; tag: string }[]) {
	const title = item.title.toLowerCase();
	const topics = item.topics.map(normalizeTag);
	const description = item.description.toLowerCase();
	let total = 0;
	for (const { term, tag } of terms) {
		if (title.includes(term)) total += 5;
		else if (topics.some((topic) => topic.includes(tag))) total += 4;
		else if (description.includes(term)) total += 3;
		else if (item.searchTerms?.includes(term) || item.searchTerms?.includes(`${term}s`)) total++;
	}
	return total;
}

// Reverts the escaping of markdownText (src/lib/markdown-pages.ts)
function unescape(value: string) {
	return value.replace(/\\(.)/g, '$1');
}
