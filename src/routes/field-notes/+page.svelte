<script lang="ts">
	import Head from '#lib/Head.svelte';
	import { fieldNotesSection } from '#lib/field-notes.js';
	import { humanDate } from '#lib/formatters.js';
	import { publicUrl } from '#lib/variables.js';
	import { resolve } from '$app/paths';

	let { data } = $props();

	// svelte-ignore state_referenced_locally
	const { fieldNotes, bitsArchive } = data;

	const eyebrow = fieldNotes.length
		? `Short-form notes · ${fieldNotes.length} ${fieldNotes.length === 1 ? 'note' : 'notes'}`
		: 'Short-form notes';
</script>

<Head
	title="{fieldNotesSection.title} - Tim Deschryver"
	description={fieldNotesSection.description}
	canonical={publicUrl('/field-notes')}
	type="collection"
	tags={data.tags}
	markdown={publicUrl('/field-notes.md')}
	items={fieldNotes.slice(0, 20).map((fieldNote) => ({
		name: fieldNote.metadata.title,
		url: publicUrl(`/field-notes/${fieldNote.metadata.slug}`),
	}))}
/>

<header>
	<div class="eyebrow">{eyebrow}</div>
	<h1>{fieldNotesSection.title}</h1>
	<p>{fieldNotesSection.description}</p>
</header>

<ol class="notes-list">
	{#each fieldNotes as fieldNote, i (fieldNote.metadata.slug)}
		<li>
			<article class="note">
				<span class="note-order" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
				<div class="note-meta">
					<time datetime={fieldNote.metadata.date}>{humanDate(fieldNote.metadata.date)}</time>
					<span>{fieldNote.metadata.tags.map((tag) => `#${tag}`).join(' · ')}</span>
				</div>
				<h2>
					<a
						href={resolve('/field-notes/[slug]', { slug: fieldNote.metadata.slug })}
						class="mark-hover"
						style:--note-title="field-note-title-{fieldNote.metadata.slug}"
						>{fieldNote.metadata.title}</a
					>
				</h2>
				<p>{fieldNote.metadata.description}</p>
				<a
					href={resolve('/field-notes/[slug]', { slug: fieldNote.metadata.slug })}
					class="read-more mark-hover"
					aria-label="Read field note: {fieldNote.metadata.title}">Read field note</a
				>
			</article>
		</li>
	{:else}
		<li class="empty">The first field note is on its way.</li>
	{/each}
</ol>

<section class="archive" aria-labelledby="bits-archive">
	<h2 id="bits-archive" class="eyebrow">Earlier short posts</h2>
	<p>
		Before the field notes there were the Developer Bits: {bitsArchive.count} short posts about developer
		tools and new .NET and Angular features.
	</p>
	<a href={resolve('/bits')} class="read-more mark-hover">Browse the Developer Bits archive</a>
</section>

<style>
	header {
		position: relative;
		margin-top: clamp(4rem, 10vh, 7rem);
		padding-bottom: 3rem;
		border-bottom: 1px solid var(--line-color);
	}

	header h1 {
		max-width: 14ch;
		margin-top: clamp(1.25rem, 3vw, 2.25rem);
		font-size: clamp(3rem, 8vw, 6rem);
		line-height: 0.95;
		letter-spacing: -0.06em;
		text-wrap: balance;
	}

	header p {
		max-width: 48ch;
		color: var(--text-color-light);
	}

	.eyebrow {
		margin: 0 0 1rem;
		font-family: var(--head-font);
		font-size: 0.72rem;
		font-weight: 650;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--text-color-light);
	}

	.notes-list {
		margin-top: 0;
		list-style: none;
	}

	.notes-list > li {
		margin-top: 0;
		border-bottom: 1px solid var(--line-color);
	}

	.note {
		position: relative;
		padding: clamp(1.5rem, 3.5vw, 2.25rem) 0;
	}

	.note-order {
		position: absolute;
		right: 0;
		top: clamp(1.5rem, 3.5vw, 2.25rem);
		color: var(--text-color-light);
		font-family: var(--head-font);
		font-size: 0.75rem;
		letter-spacing: 0.1em;
	}

	.note-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.5rem 1rem;
		padding-right: 3rem;
		color: var(--text-color-light);
		font-size: 0.78rem;
	}

	.note-meta time {
		font-size: 1em;
	}

	.note-meta > * {
		margin-top: 0;
	}

	.note h2 {
		margin-top: 1rem;
		font-size: clamp(1.6rem, 4vw, 2.35rem);
		text-wrap: balance;
	}

	.note p,
	.archive p {
		max-width: 62ch;
		color: var(--text-color-light);
	}

	.empty {
		padding: clamp(1.5rem, 3.5vw, 2.25rem) 0;
		color: var(--text-color-light);
	}

	.archive {
		padding: clamp(2rem, 5vw, 3rem) 0;
	}

	.archive h2 {
		margin-top: 0;
	}

	.archive p {
		margin-top: 0;
	}

	.read-more {
		display: inline-block;
		font-family: var(--head-font);
		font-size: 0.85rem;
		font-weight: 650;
	}

	@media (prefers-reduced-motion: no-preference) {
		.note h2 a {
			view-transition-name: var(--note-title);
		}
	}
</style>
