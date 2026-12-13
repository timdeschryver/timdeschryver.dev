import { error } from '@sveltejs/kit';
import { topics, hasTopic } from '#lib/topics.js';
import { publicUrl } from '#lib/variables.js';
import { readBits } from '../bits/_bits';
import { readPostSummaries } from '../blog/_posts';
import { readFieldNotes } from '../field-notes/_field-notes';

export async function readGuide(slug: string) {
	const topic = topics.find((topic) => topic.slug === slug);
	if (!topic) error(404, 'Topic not found');

	const [posts, bits, fieldNotes] = await Promise.all([
		readPostSummaries(),
		readBits(),
		readFieldNotes(),
	]);
	const articles = new Map(
		posts
			.filter(({ metadata }) => hasTopic(metadata.tags, topic))
			.map(({ metadata: { slug, title, date } }) => [
				slug,
				{ type: 'blog' as const, slug, title, date },
			]),
	);
	const shortReads = [
		...fieldNotes.map(({ metadata }) => ({ type: 'field-note' as const, metadata })),
		...bits.map(({ metadata }) => ({ type: 'bit' as const, metadata })),
	]
		.filter(({ metadata }) => hasTopic(metadata.tags, topic))
		.map(({ type, metadata: { slug, title, date } }) => ({
			type,
			slug,
			title,
			date,
			label: type === 'bit' ? 'Bit' : 'Field Note',
		}))
		.sort((a, b) => b.date.localeCompare(a.date));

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
		shortReads,
	};
}
