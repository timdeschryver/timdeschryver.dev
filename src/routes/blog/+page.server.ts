import { normalizeTag } from '#mcp/tags.js';
import { readBits } from '../bits/_bits';
import { readFieldNotes } from '../field-notes/_field-notes';
import { TAG_COLORS, orderTags, readPostSummaries } from './_posts';

export async function load() {
	const [posts, bits, fieldNotes] = await Promise.all([
		readPostSummaries(),
		readBits(),
		readFieldNotes(),
	]);
	const metadata = posts.map((p) => ({
		type: 'blog' as const,
		title: p.metadata.title,
		tldr: p.hasTldr,
		description: p.metadata.description,
		slug: p.metadata.slug,
		date: p.metadata.date,
		tags: p.metadata.tags,
		color: tagColor(p.metadata.tags),
		series: p.metadata.series
			? {
					name: p.metadata.series.name,
					order: p.metadata.seriesPosts?.find((sp) => sp.current)?.order || 1,
					total: p.metadata.seriesPosts?.length || 1,
				}
			: undefined,
	}));
	const tags = orderTags(posts.flatMap((m) => m.metadata.tags));
	// The overview lists the articles, the bits and field notes are only shown as the result of a search
	const notes = [
		...bits.map(({ metadata }) => ({ type: 'bit' as const, metadata })),
		...fieldNotes.map(({ metadata }) => ({ type: 'field-note' as const, metadata })),
	].map(({ type, metadata: note }) => ({
		type,
		title: note.title,
		tldr: false,
		description: note.description,
		slug: note.slug,
		date: note.date,
		tags: note.tags,
		color: tagColor(note.tags),
		series: undefined,
	}));
	return { posts: metadata, notes, tags };
}

function tagColor(tags: string[]) {
	return (
		tags
			.map((t) => TAG_COLORS[normalizeTag(t)])
			.find(Boolean)
			?.toLowerCase() ?? 'base-color'
	);
}
