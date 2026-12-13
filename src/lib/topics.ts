import { normalizeTag } from '../../mcp/src/tags';
import topics from './topics.json' with { type: 'json' };

export { topics };

export const guideSummaries = topics.map(({ slug, name, description, modified }) => ({
	slug,
	title: `${name} guide`,
	description,
	date: modified,
	tags: [name],
}));

export function topicForTag(tag: string) {
	const name = normalizeTag(tag);
	return topics.find((topic) => normalizeTag(topic.name) === name);
}

export function hasTopic(tags: string[], topic: (typeof topics)[number]) {
	const name = normalizeTag(topic.name);
	return tags.some((tag) => normalizeTag(tag) === name);
}
