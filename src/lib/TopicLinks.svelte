<script lang="ts">
	import { resolve } from '$app/paths';
	import { topics } from './topics';
</script>

<nav aria-label="Topic guides">
	{#each topics as topic (topic.slug)}
		<a class="mark mark-hover" href={resolve('/topics/[slug]', { slug: topic.slug })}
			>{topic.name}</a
		>
	{/each}
</nav>

<style>
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.25rem;
		margin-top: 0;
		font-size: var(--font-size);
		font-weight: 500;
	}

	a {
		margin-top: 0;
	}
</style>
