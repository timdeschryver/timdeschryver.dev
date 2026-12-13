import { normalizeTag } from '#mcp/tags.js';

type Searchable = { title: string; description?: string; tags: string[] };

export function contentFilter(query: string | null) {
	const input = query?.trim() ?? '';
	const terms = input
		.toLowerCase()
		.split(/\s+/)
		.filter(Boolean)
		.map((text) => ({
			text,
			tag: ' ' + normalizeTag(text) + ' ',
		}));

	function matches(item: Searchable) {
		const title = item.title.toLowerCase();
		const description = item.description?.toLowerCase() ?? '';
		// Match whole words within compound tags, preserving punctuation in the free-text query.
		const tags = item.tags.map((tag) => ' ' + normalizeTag(tag) + ' ');
		return terms.every(
			({ text, tag }) =>
				tags.some((value) => value.includes(tag)) ||
				title.includes(text) ||
				description.includes(text),
		);
	}

	function hasTag(tag: string) {
		return tagPattern(tag).test(input);
	}

	function toggleTag(tag: string) {
		return hasTag(tag)
			? input.replace(tagPattern(tag), ' ').replace(/\s+/g, ' ').trim()
			: [input, tag].filter(Boolean).join(' ');
	}

	return { matches, hasTag, toggleTag };
}

// Use the same boundaries when highlighting a filter and removing it from the search box.
// In particular, selecting .NET must leave ASP.NET intact.
function tagPattern(tag: string) {
	const name = normalizeTag(tag);
	const pattern =
		name === '.net'
			? '(?:\\.net|dotnet)'
			: name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[-\\s]+');
	return new RegExp('(?:^|\\s)' + pattern + '(?=\\s|$)', 'gi');
}
