import * as fs from 'node:fs';
import { sortByDate, traverseFolder } from '#lib/content.js';
import { ISODate } from '#lib/formatters.js';
import { parseFileToHtmlAndMeta } from '#lib/markdown.js';
import type { LinkedContent } from '#lib/related-links.js';

const fieldNotesPath = 'field-notes';

export interface FieldNote {
	html: string;
	metadata: {
		title: string;
		slug: string;
		description: string;
		date: string;
		modified: string | null;
		tags: string[];
	};
	outgoingPaths: string[];
}

let fieldNotes: FieldNote[] | undefined;

export async function readFieldNotes(): Promise<FieldNote[]> {
	if (fieldNotes) {
		return fieldNotes;
	}

	// The site also builds without a field note: git doesn't keep the folder when it's empty
	if (!fs.existsSync(fieldNotesPath)) {
		fieldNotes = [];
		return fieldNotes;
	}

	console.log('\x1b[35m[field-notes] generate\x1b[0m');

	fieldNotes = [...traverseFolder(fieldNotesPath, '.md')]
		.filter(({ file }) => file === 'index.md')
		.map(({ path }) => {
			const { html, metadata } = parseFileToHtmlAndMeta(path);
			return {
				html,
				metadata: {
					title: metadata.title,
					slug: metadata.slug,
					description: metadata.description.trim(),
					date: ISODate(metadata.date),
					modified: metadata.modified ? ISODate(metadata.modified) : null,
					tags: metadata.tags,
				},
				outgoingPaths: metadata.outgoingPaths,
			};
		})
		.sort(sortByDate);

	return fieldNotes;
}

export function linkedFieldNote(fieldNote: FieldNote): LinkedContent {
	return {
		type: 'field-note',
		slug: fieldNote.metadata.slug,
		title: fieldNote.metadata.title,
		outgoingPaths: fieldNote.outgoingPaths,
	};
}
