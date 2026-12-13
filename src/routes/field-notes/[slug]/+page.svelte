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
		<p class="summary">{fieldNote.metadata.description}</p>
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
		margin-top: clamp(4rem, 10vh, 7rem);
		font-family: var(--head-font);
		font-size: 0.72rem;
		font-weight: 650;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--text-color-light);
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
		margin-top: clamp(1.25rem, 3vw, 2.25rem);
		font-size: clamp(min(10vw, 2.6rem), 7vw, 5.5rem);
		overflow-wrap: anywhere;
		line-height: 0.98;
		letter-spacing: -0.055em;
		text-wrap: balance;
	}

	@media (prefers-reduced-motion: no-preference) {
		h1 {
			view-transition-name: var(--note-title);
		}
	}
</style>
