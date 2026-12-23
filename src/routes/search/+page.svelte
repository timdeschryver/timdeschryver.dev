<script lang="ts">
	import BlogIntro from '#lib/BlogIntro.svelte';
	import SearchForm from '#lib/SearchForm.svelte';
	import { resolve } from '$app/paths';

	let { data } = $props();
</script>

<svelte:head>
	<title>Search - Tim Deschryver</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<BlogIntro articleCount={data.articleCount} />

<SearchForm />

<div id="search-results">
	<p>Search the topic guides, articles, field notes and bits.</p>
</div>

<p>
	Or go to all <a class="mark" href={resolve('/blog')}>articles</a>,
	<a class="mark" href={resolve('/field-notes')}>field notes</a>
	or <a class="mark" href={resolve('/bits')}>bits</a>.
</p>

<style>
	/* This page doesn't run the script behind this button */
	:global(.theme-switch) {
		display: none !important;
	}

	#search-results {
		color: var(--text-color-light);

		& :global(strong) {
			color: var(--text-color);
		}

		& :global(ol) {
			margin-top: var(--spacing-small);
			list-style: none;
		}

		& :global(li) {
			margin-top: 0;
			padding: 1.75rem 0;
			border-bottom: 1px solid var(--line-color);
		}

		& :global(li > div) {
			display: flex;
			gap: 0.65rem;
			align-items: baseline;
			font-size: 0.78rem;
		}

		& :global(li > div > *) {
			margin-top: 0;
			font-size: 1em;
		}

		& :global(li > div > span) {
			color: var(--text-color);
			font-family: var(--head-font);
			font-size: 0.72rem;
			font-weight: 600;
			letter-spacing: 0.08em;
			text-transform: uppercase;
		}

		& :global(li h2) {
			margin-top: var(--spacing-small);
			color: var(--text-color);
			font-size: clamp(1.45rem, 3vw, 1.9rem);
			line-height: 1.15;
			text-wrap: balance;
		}

		& :global(li p) {
			margin-top: 0.65rem;
		}
	}
</style>
