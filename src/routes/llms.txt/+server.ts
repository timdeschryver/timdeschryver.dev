import { contentListItem } from '#lib/markdown-pages.js';
import { guideSummaries } from '#lib/topics.js';
import { publicUrl } from '#lib/variables.js';
import { readBits } from '../bits/_bits';
import { readPostSummaries } from '../blog/_posts';

export const prerender = true;

export async function GET() {
	const [posts, bits] = await Promise.all([readPostSummaries(), readBits()]);
	const content = generate(posts, bits);

	return new Response(content, {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
		},
	});
}

function generate(
	posts: Awaited<ReturnType<typeof readPostSummaries>>,
	bits: Awaited<ReturnType<typeof readBits>>,
) {
	const allGuides = guideSummaries
		.map((guide) => contentListItem(guide, publicUrl(`/topics/${guide.slug}.md`)))
		.join('\n');
	const allPosts = posts
		.map(({ metadata }) => contentListItem(metadata, publicUrl(`/blog/${metadata.slug}.md`)))
		.join('\n');
	const allBits = bits
		.map(({ metadata }) => contentListItem(metadata, publicUrl(`/bits/${metadata.slug}.md`)))
		.join('\n');

	return `# Tim Deschryver

> Technical writing by Tim Deschryver, a Belgian software engineer and Microsoft MVP specializing in .NET, Angular, testing, AI-assisted development, and developer tooling.

The articles contain practical explanations, runnable examples, and lessons learned from building software. Request an article with the \`Accept: text/markdown\` header or append \`.md\` to an article or topic guide URL to read the Markdown version. Prefer the canonical URL (without the \`.md\` suffix) when citing it.

## Main sections

- [Home](${publicUrl()}): Author profile, credentials, and areas of expertise
- [Blog](${publicUrl('/blog')}): Long-form technical articles
- [Developer Bits](${publicUrl('/bits')}): Concise technical notes and examples

## Topic guides

${allGuides}

## Blog posts

${allPosts}

## Developer bits

${allBits}

## Optional

- [RSS feed](${publicUrl('/blog/rss.xml')}): Full-content feed of long-form articles
- [XML sitemap](${publicUrl('/sitemap.xml')}): Complete index of canonical pages
- [Agent skills](${publicUrl('/.well-known/agent-skills/index.json')}): Agent Skills Discovery index with a skill to find, read, and cite the content
- [GitHub profile](https://github.com/timdeschryver): Open-source work and source repositories
`;
}
