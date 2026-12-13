import { error } from '@sveltejs/kit';
import * as fs from 'node:fs';
import { absolutizeMarkdownLinks } from '#lib/markdown-links.js';
import { markdownResponse, withAttribution, withoutHeadingMarkers } from '#lib/markdown-pages.js';
import { publicUrl } from '#lib/variables.js';
import { readBits } from '../_bits';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;

export const entries: EntryGenerator = async () => {
	const bits = await readBits();
	return bits.map((bit) => ({ slug: bit.metadata.slug }));
};

export const GET: RequestHandler = ({ params }) => {
	const filePath = `bits/${params.slug}/index.md`;
	if (!/^[\w-]+$/.test(params.slug) || !fs.existsSync(filePath)) {
		error(404, `Bit ${params.slug} Not found`);
	}

	const markdown = fs.readFileSync(filePath, 'utf-8');
	return markdownResponse(
		withAttribution(
			withoutHeadingMarkers(absolutizeMarkdownLinks(markdown, publicUrl(filePath))),
			publicUrl(`/bits/${params.slug}`),
		),
	);
};
