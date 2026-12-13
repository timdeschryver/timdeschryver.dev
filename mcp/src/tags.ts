// Older Bits use slugs such as "entity-framework" and "dotnet" for the same tags.
// Keep this independent of the site and Worker builds so IndexNow can use it too.
export function normalizeTag(tag: string) {
	const normalized = tag
		.trim()
		.toLowerCase()
		.replace(/[-\s]+/g, ' ');
	return normalized === 'dotnet' ? '.net' : normalized;
}
