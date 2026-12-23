import { readPostSummaries } from '../blog/_posts';

// The Worker adds the results to the prerendered page, hydration would remove them again
export const csr = false;

export async function load() {
	return { articleCount: (await readPostSummaries()).length };
}
