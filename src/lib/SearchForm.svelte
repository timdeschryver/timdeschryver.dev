<script lang="ts">
	import { resolve } from '$app/paths';

	type Props = {
		value?: string | null;
		/** The page filters while typing, only submit the form when JavaScript isn't available */
		live?: boolean;
	};

	let { value = $bindable(null), live = false }: Props = $props();
</script>

{#snippet submit()}
	<button type="submit">Search</button>
{/snippet}

<!-- The Worker answers this search, see mcp/src/search-page.ts -->
<form action={resolve('/search')} onsubmit={(event) => live && event.preventDefault()}>
	<label for="blog-search">Search articles and notes</label>
	<div>
		<input
			id="blog-search"
			type="search"
			name="q"
			bind:value
			placeholder="Title, topic, or keyword"
			autocomplete="off"
		/>
		{#if live}
			<noscript>{@render submit()}</noscript>
		{:else}
			{@render submit()}
		{/if}
	</div>
</form>

<style>
	label {
		display: block;
		margin-bottom: 0.4rem;
		color: var(--text-color-light);
		font-family: var(--head-font);
		font-size: 0.72rem;
		font-weight: 650;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	div {
		position: relative;
		margin: 0 0 0.5rem;
	}

	input {
		margin: 0;
		border: 1px solid var(--line-color);
		border-radius: 2px;
		background: var(--background-color-subtle);
		padding: 0.5rem 1rem;
		color: var(--text-color);
		font-family: var(--head-font);
		font-size: clamp(1.1rem, 3vw, 1.2rem);
		transition:
			border-color 0.2s ease,
			background-color 0.2s ease;
	}

	input::placeholder {
		color: var(--text-color-light);
	}

	input:hover {
		border-color: var(--text-color-light);
	}

	input:focus-visible {
		border-color: currentColor;
		background: var(--background-color);
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}

	/* The button is placed over the end of the input */
	div:has(button) input {
		padding-right: 6.5rem;
	}

	button {
		position: absolute;
		inset: 1px 1px 1px auto;
		width: 5.5rem;
		margin: 0;
		padding: 0;
		border: 0;
		border-left: 1px solid var(--line-color);
		border-radius: 0;
		font-family: var(--head-font);
		font-size: 0.85rem;
		font-weight: 650;
	}

	button:hover {
		background: var(--line-color);
	}

	button:focus-visible {
		outline-offset: -4px !important;
	}
</style>
