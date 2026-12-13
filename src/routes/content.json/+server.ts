import { readFileSync } from 'node:fs';
import type { ContentSummary } from '#mcp/content.js';
import { extractFrontmatter } from '#lib/content.js';
import { searchTerms } from '#lib/server/search-terms.js';
import { guideSummaries } from '#lib/topics.js';
import { readBits } from '../bits/_bits';
import { readPostSummaries } from '../blog/_posts';
import { readFieldNotes } from '../field-notes/_field-notes';

export const prerender = true;

// The MCP server, A2A agent and WebMCP tools share this static search index.
export async function GET() {
	const [posts, bits, fieldNotes] = await Promise.all([
		readPostSummaries(),
		readBits(),
		readFieldNotes(),
	]);
	const index = {
		guides: guideSummaries,
		posts: posts.map(({ metadata }) => summary('blog', metadata)),
		fieldNotes: fieldNotes.map(({ metadata }) => summary('field-notes', metadata)),
		bits: bits.map(({ metadata }) => summary('bits', metadata)),
	};

	return new Response(JSON.stringify(index), {
		headers: {
			'Content-Type': 'application/json',
		},
	});
}

function summary(
	section: 'blog' | 'bits' | 'field-notes',
	{ title, slug, description, date, tags }: ContentSummary,
) {
	const { content } = extractFrontmatter(readFileSync(`${section}/${slug}/index.md`, 'utf8'));
	return { title, slug, description, date, tags, searchTerms: searchTerms(content) };
}
