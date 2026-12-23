import { keywords, searchContent, type ContentItem, type ContentType } from './content';
import { fetchAsset, fetchContentIndex, type Site } from './site';

const maxLength = 200;

const labels: Record<ContentType, string> = {
	blog: 'Article',
	bit: 'Bit',
	'field-note': 'Field Note',
	guide: 'Topic guide',
};

type Search = { query: string; topic: string };

// The overviews filter in the browser. Without JavaScript, their search box and tags open this
// page instead, and the results are added to the prerendered page (src/routes/search).
export async function searchPage(request: Request, site: Site): Promise<Response> {
	if (request.method !== 'GET' && request.method !== 'HEAD') return fetchAsset(site, request);

	const { searchParams } = new URL(request.url);
	const search = { query: param(searchParams, 'q'), topic: param(searchParams, 'topic') };
	// A blank search returns all the content, opening the page without a search doesn't
	const submitted = searchParams.has('q') || searchParams.has('topic');

	// Don't forward the request headers, a 304 for the page would keep outdated results
	const page = await site.ASSETS.fetch(new URL('/search', site.SITE_URL).href);
	if (!page.ok || !submitted) return page;

	const results = searchResults(await fetchContentIndex(site), search);
	const response = new HTMLRewriter()
		.on('input[name="q"]', { element: (input) => void input.setAttribute('value', search.query) })
		.on('#search-results', {
			element: (element) => void element.setInnerContent(results, { html: true }),
		})
		.transform(page);

	const headers = new Headers(response.headers);
	headers.delete('ETag');
	return new Response(response.body, { status: response.status, headers });
}

export function searchResults(items: ContentItem[], { query, topic }: Search) {
	// Without a usable keyword, searchContent returns everything. That's only expected for a blank query
	const results =
		query && !keywords(query).length
			? []
			: searchContent(items, { query, topic: topic || undefined, limit: items.length });

	const subject = escapeHtml([topic, query].filter(Boolean).join(' '));
	const count = `${results.length} ${results.length === 1 ? 'result' : 'results'}`;
	const summary = `<p role="status"><strong>${count}</strong>${subject && ` for “${subject}”`}</p>`;
	if (!results.length) return `${summary}<p>Try fewer or other keywords.</p>`;
	return `${summary}<ol>${results.map(resultItem).join('')}</ol>`;
}

function resultItem(item: ContentItem) {
	const date = new Date(item.date).toLocaleDateString('en-US', {
		year: 'numeric',
		month: 'long',
		day: '2-digit',
		timeZone: 'UTC',
	});
	// The index has canonical URLs, a path keeps the visitor on a preview
	const path = escapeHtml(new URL(item.url).pathname);
	return `<li><div><span>${labels[item.type]}</span> <time datetime="${escapeHtml(item.date)}">${date}</time></div><h2><a href="${path}" class="mark-hover">${escapeHtml(item.title)}</a></h2><p>${escapeHtml(item.description)}</p></li>`;
}

function param(searchParams: URLSearchParams, name: string) {
	return (searchParams.get(name) ?? '').trim().slice(0, maxLength);
}

function escapeHtml(value: string) {
	return value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}
