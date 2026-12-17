import { orderTags } from '../blog/_posts';
import { readBits } from './_bits';

/** @type {import('./$types').PageLoad} */
export async function load() {
	const bits = await readBits();
	const tags = bits.flatMap(({ metadata }) => metadata.tags);
	return {
		bits: bits.map(({ metadata }) => ({ metadata })),
		tags: orderTags(tags),
		filterTags: [...new Set(tags)],
	};
}
