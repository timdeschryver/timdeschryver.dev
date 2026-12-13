// Reports how AI assistants use the site, based on the requests Cloudflare sees at the edge:
// - crawlers: requests by AI crawlers and agents (the User-Agent header),
//   which a client-side analytics script never sees
// - referrals: visits that arrive from an AI assistant (the Referer header),
//   Cloudflare only allows to filter on the referrer on a paid plan
//
// Usage:
//   node ./scripts/ai-traffic.js [--days 7]
//
// Requires in the environment or .env:
// - CLOUDFLARE_API_TOKEN, an API token that can read the analytics of the zone
// - CLOUDFLARE_ZONE_ID (optional when the token can also read the zone, to look it up by name)
//
// Uses the httpRequestsAdaptiveGroups dataset of the GraphQL Analytics API, with the queries of
// https://developers.cloudflare.com/ai-crawl-control/reference/graphql-api/ as a starting point.
// The time range that can be queried depends on the plan of the zone, so it's read from the API first.
import dotEnv from 'dotenv-extended';

dotEnv.load({ silent: true });
dotEnv.load({ path: '.env.local', silent: true });

const zoneName = 'timdeschryver.dev';
const api = 'https://api.cloudflare.com/client/v4';
const dataset = 'httpRequestsAdaptiveGroups';
const token = process.env.CLOUDFLARE_API_TOKEN;

// The hosts AI assistants send as the referrer when a visitor follows a cited link
const referrers = {
	ChatGPT: ['chatgpt.com', 'chat.openai.com'],
	Perplexity: ['perplexity.ai', 'www.perplexity.ai'],
	Claude: ['claude.ai'],
	Copilot: ['copilot.microsoft.com'],
	Gemini: ['gemini.google.com'],
	'Le Chat': ['chat.mistral.ai'],
	DeepSeek: ['chat.deepseek.com'],
	Grok: ['grok.com'],
	'Meta AI': ['meta.ai', 'www.meta.ai'],
	'You.com': ['you.com'],
	Phind: ['phind.com', 'www.phind.com'],
};

// The tokens AI crawlers and agents include in their user agent, grouped by why they fetch a page
const crawlers = {
	'OAI-SearchBot': 'search index',
	'Claude-SearchBot': 'search index',
	PerplexityBot: 'search index',
	DuckAssistBot: 'search index',
	'ChatGPT-User': 'on behalf of a user',
	'Claude-User': 'on behalf of a user',
	'Perplexity-User': 'on behalf of a user',
	'MistralAI-User': 'on behalf of a user',
	GPTBot: 'training',
	ClaudeBot: 'training',
	'meta-externalagent': 'training',
	Amazonbot: 'training',
	Bytespider: 'training',
	CCBot: 'training',
};

const args = process.argv.slice(2);
const days = Number(args[args.indexOf('--days') + 1]) || 7;

(async () => {
	if (!token) {
		throw new Error('CLOUDFLARE_API_TOKEN is not set');
	}

	const zoneTag = process.env.CLOUDFLARE_ZONE_ID || (await findZoneId());
	const settings = await readSettings(zoneTag);
	const windows = createWindows(settings);
	const limit = Math.min(settings.maxPageSize || 5000, 5000);
	const count = (filter, dimension) =>
		countRequests({ zoneTag, windows, limit, filter, dimension });

	// Pages that were served, not the redirects of old URLs or the probes for pages that don't exist
	const served = { edgeResponseStatus_geq: 200, edgeResponseStatus_lt: 400 };
	const isCrawler = {
		OR: Object.keys(crawlers).map((name) => ({ userAgent_like: `%${name}%` })),
	};
	const isReferral = {
		OR: Object.values(referrers)
			.flat()
			.map((host) => ({ clientRefererHost: host })),
	};

	const from = windows[0].start.slice(0, 10);
	const to = windows.at(-1).end.slice(0, 10);
	console.log(`AI traffic of ${zoneName} from ${from} to ${to}\n`);

	const crawlersByAgent = await count(isCrawler, 'userAgent');
	print(
		'Crawler requests by agent',
		sum(crawlersByAgent, (userAgent) => {
			const name = crawlerOf(userAgent);
			return `${name} (${crawlers[name] ?? 'unknown'})`;
		}),
	);
	print(
		'Crawler requests by page',
		sum(
			(await count({ ...isCrawler, ...served }, 'clientRequestPath')).filter(([path]) =>
				isPage(path),
			),
		).slice(0, 15),
	);

	try {
		const referralsBySource = await count(isReferral, 'clientRefererHost');
		print('Referrals by assistant', sum(referralsBySource, sourceOf));
		print(
			'Referrals by page',
			sum(await count({ ...isReferral, ...served }, 'clientRequestPath')).slice(0, 15),
		);
	} catch (error) {
		console.log(`Referrals\n  not available, the referrer needs a paid plan (${error.message})\n`);
	}
})().catch((error) => {
	console.error(error.message);
	process.exit(1);
});

async function findZoneId() {
	const response = await fetch(`${api}/zones?name=${zoneName}`, {
		headers: { Authorization: `Bearer ${token}` },
	});
	const body = await response.json().catch(() => null);
	const zoneId = body?.result?.[0]?.id;
	if (!zoneId) {
		throw new Error(
			`Could not look up the zone of ${zoneName} (${response.status}${describeErrors(body?.errors)}), set CLOUDFLARE_ZONE_ID or let the token read the zone`,
		);
	}
	return zoneId;
}

// What the plan of the zone allows for the dataset: how far back and how wide a query can go
async function readSettings(zoneTag) {
	const data = await graphql(`{
		viewer {
			zones(filter: { zoneTag: ${JSON.stringify(zoneTag)} }) {
				settings {
					${dataset} {
						enabled
						maxDuration
						maxPageSize
						notOlderThan
					}
				}
			}
		}
	}`);

	const settings = data.viewer.zones[0]?.settings?.[dataset];
	if (!settings?.enabled) {
		throw new Error(`The token can't query ${dataset} for this zone`);
	}
	return settings;
}

// Splits the requested period into time ranges the API accepts
function createWindows({ maxDuration, notOlderThan }) {
	const end = Date.now();
	const start = Math.max(end - days * 86_400_000, end - (notOlderThan - 3600) * 1000);
	const size = Math.min(maxDuration, 86_400) * 1000;

	const windows = [];
	for (let from = start; from < end; from += size) {
		windows.push({
			start: new Date(from).toISOString(),
			end: new Date(Math.min(from + size, end)).toISOString(),
		});
	}
	return windows;
}

// The number of requests that match the filter, as [value of the dimension, requests]
async function countRequests({ zoneTag, windows, limit, filter, dimension }) {
	const groups = [];
	for (const { start, end } of windows) {
		const where = { datetime_geq: start, datetime_lt: end, requestSource: 'eyeball', ...filter };
		const data = await graphql(`{
			viewer {
				zones(filter: { zoneTag: ${JSON.stringify(zoneTag)} }) {
					${dataset}(limit: ${limit}, filter: ${toGraphql(where)}, orderBy: [count_DESC]) {
						count
						dimensions {
							${dimension}
						}
					}
				}
			}
		}`);
		for (const group of data.viewer.zones[0][dataset]) {
			groups.push([group.dimensions[dimension], group.count]);
		}
	}
	return groups;
}

async function graphql(query) {
	const response = await fetch(`${api}/graphql`, {
		method: 'POST',
		headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({ query }),
	});
	const body = await response.json().catch(() => null);
	if (!response.ok || body?.errors?.length || !body?.data) {
		throw new Error(
			`the GraphQL Analytics API returned ${response.status}${describeErrors(body?.errors)}`,
		);
	}
	return body.data;
}

// JSON with unquoted keys is a valid GraphQL input object
function toGraphql(value) {
	if (Array.isArray(value)) return `[${value.map(toGraphql).join(', ')}]`;
	if (value && typeof value === 'object') {
		return `{ ${Object.entries(value)
			.map(([key, entry]) => `${key}: ${toGraphql(entry)}`)
			.join(', ')} }`;
	}
	return JSON.stringify(value);
}

// A page or its Markdown version, not robots.txt, the sitemap, a feed, an image or another asset
function isPage(path) {
	return path === '/llms.txt' || path.endsWith('.md') || !/\.[a-z0-9]+$/i.test(path);
}

function sourceOf(host) {
	return Object.keys(referrers).find((name) => referrers[name].includes(host)) ?? host;
}

function crawlerOf(userAgent) {
	const lowerCased = userAgent.toLowerCase();
	return Object.keys(crawlers).find((name) => lowerCased.includes(name.toLowerCase())) ?? userAgent;
}

// Adds up the requests of the time ranges (and of the values that share a label), most requests first
function sum(groups, label = (value) => value) {
	const totals = new Map();
	for (const [value, requests] of groups) {
		const key = label(value);
		totals.set(key, (totals.get(key) ?? 0) + requests);
	}
	return [...totals].sort(([, a], [, b]) => b - a);
}

function print(title, rows) {
	console.log(`${title}`);
	if (!rows.length) {
		console.log('  none');
	}
	for (const [label, requests] of rows) {
		console.log(`  ${String(requests).padStart(6)}  ${label}`);
	}
	console.log('');
}

function describeErrors(errors) {
	return errors?.length ? `: ${errors.map((error) => error.message).join('; ')}` : '';
}
