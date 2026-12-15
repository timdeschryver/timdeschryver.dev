<script lang="ts">
	import '../../code.css';
	import Support from '#lib/Support.svelte';
	import Head from '#lib/Head.svelte';
	import NoteTags from '#lib/NoteTags.svelte';
	import Share from '#lib/Share.svelte';
	import codeBlockLifeCycle from '#lib/code-block-lifecycle.svelte.js';
	import copyLifeCycle from '#lib/copy-lifecycle.svelte.js';
	import Comments from '#lib/Comments.svelte';
	import Actions from '#lib/Actions.svelte';
	import RelatedLinks from '#lib/RelatedLinks.svelte';
	import { fieldNotesSection } from '#lib/field-notes.js';
	import { humanDate } from '#lib/formatters.js';
	import { publicUrl } from '#lib/variables.js';
	import { resolve } from '$app/paths';

	let { data } = $props();

	const { fieldNote, related } = $derived(data);

	codeBlockLifeCycle();
	copyLifeCycle();
</script>

<Head
	title={fieldNote.metadata.title}
	description={fieldNote.metadata.description}
	canonical={fieldNote.metadata.canonical}
	markdown={`${fieldNote.metadata.canonical}.md`}
	type="article"
	author={fieldNote.metadata.author}
	published={fieldNote.metadata.date}
	modified={fieldNote.metadata.modified}
	tags={fieldNote.metadata.tags}
	section={{ name: fieldNotesSection.title, url: publicUrl('/field-notes') }}
/>

<article>
	<header>
		<div class="eyebrow">
			<a href={resolve('/field-notes')} class="mark-hover">{fieldNotesSection.title}</a>
		</div>
		<h1 style:--note-title="field-note-title-{fieldNote.metadata.slug}">
			{fieldNote.metadata.title}
		</h1>
		{#if fieldNote.infographic}
			{@html fieldNote.infographic}
		{:else}
			<p class="summary">{fieldNote.metadata.description}</p>
		{/if}
		<div class="byline">
			<span>By <a href={resolve('/')} class="mark">Tim Deschryver</a></span>
			<time datetime={fieldNote.metadata.date}>Published {humanDate(fieldNote.metadata.date)}</time>
			{#if fieldNote.metadata.modified}
				<time datetime={fieldNote.metadata.modified}>
					Updated {humanDate(fieldNote.metadata.modified)}
				</time>
			{/if}
			<NoteTags tags={fieldNote.metadata.tags} />
		</div>
	</header>

	{@html fieldNote.html}

	<RelatedLinks links={related} />

	<Actions editUrl={fieldNote.metadata.edit} contentType="field note" />
</article>

<Support />

<Share
	title="Share this field note"
	text={fieldNote.metadata.title}
	url={fieldNote.metadata.canonical}
/>

<Comments />

<style>
	.eyebrow {
		margin-top: clamp(1.5rem, 5vh, 3.5rem);
		font-family: var(--head-font);
		font-size: 0.72rem;
		font-weight: 650;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--text-color-light);
	}

	header :global(figure) {
		margin-top: 1.5rem;
	}

	header :global(figure > a),
	header :global(figure img) {
		display: block;
		cursor: zoom-in;
	}

	header :global(figcaption) {
		margin-top: 0.75rem;
		line-height: 1.5;
		text-wrap: balance;
	}

	.summary {
		max-width: 62ch;
		color: var(--text-color-light);
		font-size: clamp(1.08rem, 2vw, 1.25rem);
	}

	.byline {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.25rem;
		color: var(--text-color-light);
		font-size: 0.85rem;
	}

	.byline > * {
		margin-top: 0;
	}

	h1 {
		margin-top: 1rem;
		font-size: clamp(2rem, 5vw, 3.5rem);
		overflow-wrap: anywhere;
		line-height: 1.04;
		letter-spacing: -0.032em;
		text-wrap: balance;
	}

	@media (prefers-reduced-motion: no-preference) {
		h1 {
			view-transition-name: var(--note-title);
		}
	}
</style>
