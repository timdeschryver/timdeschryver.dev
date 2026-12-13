import { error } from '@sveltejs/kit';
import { topics, hasTopic } from '#lib/topics.js';
import { publicUrl } from '#lib/variables.js';
import { readPostSummaries } from '../blog/_posts';

export async function readGuide(slug: string) {
	const topic = topics.find((topic) => topic.slug === slug);
	if (!topic) error(404, 'Topic not found');

	const articles = new Map(
		(await readPostSummaries())
			.filter(({ metadata }) => hasTopic(metadata.tags, topic))
			.map(({ metadata: { slug, title, date } }) => [slug, { slug, title, date }]),
	);

	const steps = topic.steps.map(({ slug, tip }) => {
		const article = articles.get(slug);
		if (!article) throw new Error(`Missing or duplicate article in ${topic.name} guide: ${slug}`);
		articles.delete(slug);
		return { ...article, tip };
	});

	return {
		name: topic.name,
		title: `${topic.name} guide - Tim Deschryver`,
		description: topic.description,
		canonical: publicUrl(`/topics/${topic.slug}`),
		steps,
		more: [...articles.values()],
	};
}
