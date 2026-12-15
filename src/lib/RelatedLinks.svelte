<script lang="ts">
	import { resolve } from '$app/paths';
	import { contentHref } from '#lib/content-href.js';
	import type { RelatedLink } from '#lib/related-links.js';

	type Props = {
		links: RelatedLink[];
		guides?: { slug: string; name: string }[];
	};

	let { links, guides = [] }: Props = $props();

	// An article is what a reader expects in this list, the other types are named
	const labels: Partial<Record<RelatedLink['type'], string>> = {
		bit: 'Bit',
		'field-note': 'Field Note',
	};
</script>

{#if links.length || guides.length}
	<h2>{guides.length ? 'Further reading' : 'Related articles'}</h2>
	<ul class="mt-0" data-sveltekit-reload>
		{#each links as link (`${link.type}/${link.slug}`)}
			<li>
				<a href={contentHref(link.type, link.slug)} class="mark">{link.title}</a>
				{#if labels[link.type]}
					<span class="content-type">{labels[link.type]}</span>
				{/if}
			</li>
		{/each}
		{#each guides as guide (guide.slug)}
			<li>
				<a href={resolve('/topics/[slug]', { slug: guide.slug })} class="mark">
					{guide.name} guide
				</a>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.content-type {
		margin-left: 0.35rem;
		color: var(--text-color-light);
		font-family: var(--head-font);
		font-size: 0.68rem;
		font-weight: 650;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
</style>
