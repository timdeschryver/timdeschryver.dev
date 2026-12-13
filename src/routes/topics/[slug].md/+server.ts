import { markdownPage, markdownResponse, markdownText } from '#lib/markdown-pages.js';
import { contentPath, type RelatedLink } from '#lib/related-links.js';
import { topics } from '#lib/topics.js';
import { publicUrl } from '#lib/variables.js';
import { readGuide } from '../_guides';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;
export const entries: EntryGenerator = () => topics.map(({ slug }) => ({ slug }));

export const GET: RequestHandler = async ({ params }) => {
	const guide = await readGuide(params.slug);
	const link = (item: RelatedLink) =>
		`[${markdownText(item.title)}](${publicUrl(contentPath(item))})`;
	const more = guide.more.map((post) => `- ${link(post)} (${post.date})`);
	const shortReads = guide.shortReads.map(
		(item) => `- ${link(item)} (${item.label}, ${item.date})`,
	);

	return markdownResponse(
		markdownPage(
			guide,
			`
# ${guide.name}

${guide.description}

## Where to start

${guide.steps.map((post, index) => `${index + 1}. ${link(post)} — ${post.tip}`).join('\n')}

${more.length ? `## More articles\n\n${more.join('\n')}` : ''}

${shortReads.length ? `## Short reads\n\n${shortReads.join('\n')}` : ''}
`,
		),
	);
};
