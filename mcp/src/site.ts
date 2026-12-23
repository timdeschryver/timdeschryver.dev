import { contentItems, parseContentIndex, type ContentItem } from './content';

// Keep links canonical while reading from the assets of this deployment, including PR previews.
export interface Site {
	SITE_URL: string;
	ASSETS: Pick<Fetcher, 'fetch'>;
}

// Only reuse the parsed public index if both the site and the fetched content still match.
let previousIndex: { siteUrl: string; json: string; items: ContentItem[] } | undefined;

export async function fetchContentIndex(site: Site): Promise<ContentItem[]> {
	const siteUrl = site.SITE_URL;
	const json = await fetchText(site, '/content.json', false);
	if (!json) return parseContentIndex(await fetchText(site, '/llms.txt'));

	if (previousIndex?.siteUrl === siteUrl && previousIndex.json === json) return previousIndex.items;

	const items = contentItems(JSON.parse(json), siteUrl);
	previousIndex = { siteUrl, json, items };
	return items;
}

export function formatItem(item: ContentItem) {
	const topics = item.topics.length ? `; topics: ${item.topics.join(', ')}` : '';
	return `- [${item.title}](${item.url}) (${item.type}, ${item.date}${topics}): ${item.description}`;
}

// static/_headers matches on the path, whatever the status. Without this, a missing file returns
// the cache policy and content type of the real one, and browsers keep the 404 after it appears.
export async function fetchAsset(site: Site, request: Request): Promise<Response> {
	const response = await site.ASSETS.fetch(request);
	if (response.status !== 404) return response;

	const page = await site.ASSETS.fetch(new URL('/404.html', site.SITE_URL).href);
	if (!page.ok) return response;

	const headers = new Headers(page.headers);
	headers.set('Cache-Control', 'no-store');
	return new Response(page.body, { status: 404, headers });
}

export async function fetchText(site: Site, path: string): Promise<string>;
export async function fetchText(
	site: Site,
	path: string,
	required: false,
): Promise<string | undefined>;
export async function fetchText(site: Site, path: string, required = true) {
	const url = new URL(path, site.SITE_URL).href;
	const response = await site.ASSETS.fetch(url);
	if (response.ok) return response.text();
	if (response.status === 404 && !required) return undefined;
	throw new Error(`Fetching ${url} failed with ${response.status}`);
}
