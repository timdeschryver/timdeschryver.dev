export type RelatedContentType = 'blog' | 'bit' | 'field-note';

export interface RelatedLink {
	type: RelatedContentType;
	slug: string;
	title: string;
}

export interface LinkedContent extends RelatedLink {
	/** The paths of the internal links in the content, for example `/bits/http-files` */
	outgoingPaths: string[];
}

const sections: Record<RelatedContentType, string> = {
	blog: 'blog',
	bit: 'bits',
	'field-note': 'field-notes',
};

export function contentPath({ type, slug }: Pick<RelatedLink, 'type' | 'slug'>) {
	return `/${sections[type]}/${slug}`;
}

/**
 * The candidates that the content links to, followed by the candidates that link to the content.
 * Matches on the path instead of the slug, so content of a different type can share a slug.
 */
export function relatedLinks(content: LinkedContent, candidates: LinkedContent[]): RelatedLink[] {
	const path = contentPath(content);
	const others = candidates.filter((candidate) => contentPath(candidate) !== path);
	const outgoing = others.filter((other) => content.outgoingPaths.includes(contentPath(other)));
	const incoming = others.filter((other) => other.outgoingPaths.includes(path));

	return [...new Set([...outgoing, ...incoming])].map(({ type, slug, title }) => ({
		type,
		slug,
		title,
	}));
}
