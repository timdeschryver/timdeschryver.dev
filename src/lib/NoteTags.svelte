<script lang="ts">
	import { resolve } from '$app/paths';
	import { topicForTag } from '#lib/topics.js';

	let { tags }: { tags: string[] } = $props();
</script>

<span class="mt-0">
	{#each tags as tag, i}
		{@const topic = topicForTag(tag)}
		{i ? ' · ' : ''}
		{#if topic}
			<a class="mark mark-hover" href={resolve('/topics/[slug]', { slug: topic.slug })}>#{tag}</a>
		{:else}
			#{tag}
		{/if}
	{/each}
</span>
