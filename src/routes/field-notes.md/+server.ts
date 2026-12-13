import { fieldNotesSection } from '#lib/field-notes.js';
import { contentListItem, markdownPage, markdownResponse } from '#lib/markdown-pages.js';
import { publicUrl } from '#lib/variables.js';
import { readBits } from '../bits/_bits';
import { readFieldNotes } from '../field-notes/_field-notes';

export const prerender = true;

// The Markdown version of the field notes overview (src/routes/field-notes/+page.svelte)
export async function GET() {
	const [fieldNotes, bits] = await Promise.all([readFieldNotes(), readBits()]);
	const page = {
		title: `${fieldNotesSection.title} - Tim Deschryver`,
		description: fieldNotesSection.description,
		canonical: publicUrl('/field-notes'),
	};

	return markdownResponse(
		markdownPage(
			page,
			`
# ${fieldNotesSection.title}

${fieldNotesSection.description}

## Field notes

${fieldNotes.map(({ metadata }) => contentListItem(metadata, publicUrl(`/field-notes/${metadata.slug}`))).join('\n') || 'The first field note is on its way.'}

## Earlier short posts

- [Developer Bits](${publicUrl('/bits')}): ${bits.length} short posts about developer tools and new .NET and Angular features
`,
		),
	);
}
