<script lang="ts">
	import TopicLinks from './TopicLinks.svelte';

	type Props = { articleCount: number };

	let { articleCount }: Props = $props();
</script>

<header>
	<div class="eyebrow">Writing · {articleCount} articles</div>
	<h1>Notes from building software</h1>
	<p>
		Practical ideas, experiments, and lessons learned while working with .NET, Angular, and the
		tools around them.
	</p>
	<h2 class="eyebrow">Topic guides</h2>
	<TopicLinks />
</header>

<style>
	header {
		position: relative;
		margin-top: clamp(4rem, 10vh, 7rem);
		padding: 0 0 clamp(2rem, 6vw, 4rem);
		border-bottom: 1px solid var(--line-color);
	}

	h1 {
		max-width: 11ch;
		margin-top: clamp(1.25rem, 3vw, 2.25rem);
		font-size: clamp(3rem, 8vw, 6rem);
		line-height: 0.95;
		letter-spacing: -0.06em;
		text-wrap: balance;
	}

	p {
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

	h2.eyebrow {
		margin: 2rem 0 0.5rem;
	}

	@media (max-width: 620px) {
		header {
			margin-top: 3rem;
			padding-bottom: 2.5rem;
		}
	}
</style>
