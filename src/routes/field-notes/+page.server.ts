import { readBits } from '../bits/_bits';
import { orderTags } from '../blog/_posts';
import { readFieldNotes } from './_field-notes';

export async function load() {
	const [fieldNotes, bits] = await Promise.all([readFieldNotes(), readBits()]);

	return {
		fieldNotes: fieldNotes.map(({ metadata }) => ({ metadata })),
		tags: orderTags(fieldNotes.flatMap(({ metadata }) => metadata.tags)),
		// The field notes follow the bits, the overview links to that archive
		bitsArchive: {
			count: bits.length,
		},
	};
}
