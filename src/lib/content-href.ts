import { resolve } from '$app/paths';
import type { RelatedContentType } from './related-links';

export function contentHref(type: RelatedContentType, slug: string) {
	switch (type) {
		case 'bit':
			return resolve('/bits/[slug]', { slug });
		case 'field-note':
			return resolve('/field-notes/[slug]', { slug });
		default:
			return resolve('/blog/[slug]', { slug });
	}
}
