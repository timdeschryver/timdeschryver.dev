import { readBits } from './bits/_bits';
import { orderTags, readPostSummaries } from './blog/_posts';
import { readFieldNotes } from './field-notes/_field-notes';

export async function load() {
	const [posts, fieldNotes, bits] = await Promise.all([
		readPostSummaries(),
		readFieldNotes(),
		readBits(),
	]);

	return {
		tags: orderTags([...posts, ...fieldNotes, ...bits].flatMap(({ metadata }) => metadata.tags)),
	};
}
