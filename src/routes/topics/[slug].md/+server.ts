import { markdownPage, markdownResponse, markdownText } from '#lib/markdown-pages.js';
import { topics } from '#lib/topics.js';
import { publicUrl } from '#lib/variables.js';
import { readGuide } from '../_guides';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;
export const entries: EntryGenerator = () => topics.map(({ slug }) => ({ slug }));

export const GET: RequestHandler = async ({ params }) => {
	const guide = await readGuide(params.slug);
	const link = ({ slug, title }: { slug: string; title: string }) =>
		`[${markdownText(title)}](${publicUrl(`/blog/${slug}`)})`;

	return markdownResponse(
		markdownPage(
			guide,
			`
# ${guide.name}

${guide.description}

## Where to start

${guide.steps.map((post, index) => `${index + 1}. ${link(post)} — ${post.tip}`).join('\n')}

## More articles

${guide.more.map((post) => `- ${link(post)} (${post.date})`).join('\n')}
`,
		),
	);
};
