<script>
	import { dev, version } from '$app/env';
	import { variables } from '#lib/variables.js';
</script>

<div>
	{#if dev}
		Local development
	{:else}
		{@const builtAt = new Date(Number(version)).toISOString()}
		{#if variables.hash}
			<a
				href="https://github.com/timdeschryver/timdeschryver.dev/commit/{variables.hash}"
				rel="noreferrer"
				target="_blank">{variables.hash.slice(0, 6)}</a
			>
			hosted on
		{:else}
			Hosted on
		{/if}
		<a
			href="https://developers.cloudflare.com/workers/static-assets/"
			rel="noreferrer"
			target="_blank">Cloudflare</a
		>
		(<time datetime={builtAt}>{builtAt}</time>)
	{/if}
</div>

<style>
	a {
		text-decoration: underline;
	}
</style>
