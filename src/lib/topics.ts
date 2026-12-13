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
	return topics.find((topic) => topic.name.toLowerCase() === tag.toLowerCase());
}

export function hasTopic(tags: string[], topic: (typeof topics)[number]) {
	return tags.some((tag) => topicForTag(tag)?.slug === topic.slug);
}
