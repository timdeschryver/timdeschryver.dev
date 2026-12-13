import { error } from '@sveltejs/kit';
import * as fs from 'node:fs';
import { absolutizeMarkdownLinks } from '#lib/markdown-links.js';
import { markdownResponse, withAttribution, withoutHeadingMarkers } from '#lib/markdown-pages.js';
import { publicUrl } from '#lib/variables.js';
import { readFieldNotes } from '../_field-notes';
import type { EntryGenerator, RequestHandler } from './$types';

// Not `true`: the build must not fail on a route without pages when there are no field notes
export const prerender = 'auto';

export const entries: EntryGenerator = async () => {
	const fieldNotes = await readFieldNotes();
	return fieldNotes.map((fieldNote) => ({ slug: fieldNote.metadata.slug }));
};

export const GET: RequestHandler = ({ params }) => {
	const filePath = `field-notes/${params.slug}/index.md`;
	if (!/^[\w-]+$/.test(params.slug) || !fs.existsSync(filePath)) {
		error(404, `Field note ${params.slug} Not found`);
	}

	const markdown = fs.readFileSync(filePath, 'utf-8');
	return markdownResponse(
		withAttribution(
			withoutHeadingMarkers(absolutizeMarkdownLinks(markdown, publicUrl(filePath))),
			publicUrl(`/field-notes/${params.slug}`),
		),
	);
};
