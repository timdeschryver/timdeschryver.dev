import { relatedLinks } from '#lib/related-links.js';
import { publicUrl } from '#lib/variables.js';
import { error } from '@sveltejs/kit';
import { readLinkedContent } from '../../_related';
import { linkedFieldNote, readFieldNotes } from '../_field-notes';
import type { PageServerLoad } from './$types';

// Not `true`: the build must not fail on a route without pages when there are no field notes
export const prerender = 'auto';

export const load: PageServerLoad = async ({ params }) => {
	const fieldNotes = await readFieldNotes();
	const fieldNote = fieldNotes.find((note) => note.metadata.slug === params.slug);
	if (!fieldNote) {
		error(404, `Field note ${params.slug} not found`);
	}

	return {
		related: relatedLinks(linkedFieldNote(fieldNote), await readLinkedContent()),
		fieldNote: {
			html: fieldNote.html.replace(/<h1.*?>.*?<\/h1>/s, ''),
			metadata: {
				...fieldNote.metadata,
				author: 'Tim Deschryver',
				canonical: publicUrl(`/field-notes/${fieldNote.metadata.slug}`),
				edit: `https://github.com/timdeschryver/timdeschryver.dev/tree/main/field-notes/${fieldNote.metadata.slug}/index.md`,
			},
		},
	};
};
