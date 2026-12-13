// Helpers to create the Markdown versions of the pages.
// Cloudflare serves these instead of the HTML page when an agent requests a page with `Accept: text/markdown`.
// This is done with URL Rewrite Rules (Rules > Transform Rules) that rewrite `/` to `/index.md`,
// and `/blog`, `/bits`, `/field-notes`, `/field-notes/{slug}`, `/blog/{slug}`, `/bits/{slug}`, `/topics/{slug}` to `{path}.md`, keep these in sync when adding Markdown pages.
// A Response Header Transform Rule adds `Vary: Accept` to the same pages.
// Two more add `Link: <{url without .md}>; rel="canonical"` to the Markdown versions:
// one for `/blog.md`, `/bits.md`, `/field-notes.md`, `/field-notes/{slug}.md`, `/blog/{slug}.md`, `/bits/{slug}.md` and `/topics/{slug}.md`, and one that points `/index.md` to `/`.

import { topics } from './topics';
import { publicUrl } from './variables';

type Page = { title: string; description: string; canonical: string };
type Content = { title: string; description: string; date: string; tags: string[] };

export function markdownResponse(markdown: string) {
	return new Response(markdown, {
		headers: {
			'Content-Type': 'text/markdown; charset=utf-8',
		},
	});
}

export function topicLinks() {
	return topics.map(({ name, slug }) => `- [${name}](${publicUrl(`/topics/${slug}`)})`).join('\n');
}

export function markdownPage({ title, description, canonical }: Page, body: string) {
	// JSON strings are valid YAML strings, this escapes quotes and colons
	return `---
title: ${JSON.stringify(title)}
description: ${JSON.stringify(description)}
canonical: ${canonical}
---

${body.trim()}
`;
}

/**
 * Adds the author and the canonical URL to the front matter of an article.
 * The Markdown version is what agents read, without the HTML page (and its metadata) around it,
 * so it has to carry its own attribution.
 */
export function withAttribution(markdown: string, canonical: string, author = 'Tim Deschryver') {
	const frontmatter = /^---\n([\s\S]*?)\n---(?=\n|$)/.exec(markdown);
	if (!frontmatter) {
		return `---\nauthor: ${author}\ncanonical: ${canonical}\n---\n\n${markdown}`;
	}

	const attributes = [frontmatter[1]];
	if (!/^author:/m.test(frontmatter[1])) attributes.push(`author: ${author}`);
	if (!/^canonical:/m.test(frontmatter[1])) attributes.push(`canonical: ${canonical}`);
	return `---\n${attributes.join('\n')}\n---${markdown.slice(frontmatter[0].length)}`;
}

const codeFence = /^\s*(```|~~~)/;
const headingMarkers = /\s*(<!-- omit in toc -->|\{#[\w-]+\})/g;

/**
 * Removes the markers from the headings that only mean something to the HTML page:
 * an explicit anchor (`{#anchor}`) and `<!-- omit in toc -->`.
 */
export function withoutHeadingMarkers(markdown: string) {
	let inCodeBlock = false;

	return markdown
		.split('\n')
		.map((line) => {
			if (codeFence.test(line)) {
				inCodeBlock = !inCodeBlock;
				return line;
			}

			return !inCodeBlock && /^#{1,6} /.test(line) ? line.replace(headingMarkers, '') : line;
		})
		.join('\n');
}

export function contentListItem({ title, description, date, tags }: Content, url: string) {
	return `- [${markdownText(title)}](${url}) (${date}; ${formatTags(tags)}): ${markdownText(description)}`;
}

export function markdownText(value: string) {
	return value
		.replaceAll('\\', '\\\\')
		.replaceAll('[', '\\[')
		.replaceAll(']', '\\]')
		.replace(/\s+/g, ' ');
}

function formatTags(tags: string[]) {
	return tags.length ? `topics: ${tags.map(markdownText).join(', ')}` : 'technical note';
}
