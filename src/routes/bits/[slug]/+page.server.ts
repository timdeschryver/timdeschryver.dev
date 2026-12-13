import { publicUrl } from '#lib/variables.js';
import { error } from '@sveltejs/kit';
import { existsSync } from 'node:fs';
import sharp from 'sharp';
import { relatedLinks } from '#lib/related-links.js';
import { readLinkedContent } from '../../_related';
import { linkedBit, readBits } from '../_bits';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const bits = await readBits();
	const bit = bits.find((p) => p.metadata.slug === params.slug);
	if (!bit) {
		error(404, `Bit ${params.slug} not found`);
	}

	const bannerPath = `bits/${bit.metadata.slug}/images/banner.webp`;
	const banner = existsSync(bannerPath)
		? {
				url: publicUrl(`/bits/${bit.metadata.slug}/images/banner.webp`),
				...(await sharp(bannerPath).metadata()),
			}
		: null;
	return {
		related: relatedLinks(linkedBit(bit), await readLinkedContent()),
		bit: {
			html: bit.html.replace(/<h1.*?>.*?<\/h1>/s, ''),
			metadata: {
				...bit.metadata,
				author: 'Tim Deschryver',
				canonical: publicUrl(`/bits/${bit.metadata.slug}`),
				description: bit.metadata.description,
				banner: banner?.url,
				bannerWidth: banner?.width,
				bannerHeight: banner?.height,
				edit: `https://github.com/timdeschryver/timdeschryver.dev/tree/main/bits/${bit.metadata.slug}/index.md`,
			},
		},
	};
};
