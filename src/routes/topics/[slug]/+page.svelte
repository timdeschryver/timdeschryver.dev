<script lang="ts">
	import { resolve } from '$app/paths';
	import Head from '#lib/Head.svelte';
	import { contentHref } from '#lib/content-href.js';
	import { contentPath } from '#lib/related-links.js';
	import { publicUrl } from '#lib/variables.js';
	import { humanDate } from '#lib/formatters.js';

	let { data } = $props();
	const articles = $derived([...data.steps, ...data.more]);
</script>

<Head
	title={data.title}
	description={data.description}
	canonical={data.canonical}
	type="collection"
	markdown={`${data.canonical}.md`}
	section={{ name: 'Blog', url: publicUrl('/blog') }}
	items={[...articles, ...data.shortReads].map((article) => ({
		name: article.title,
		url: publicUrl(contentPath(article)),
	}))}
/>

<header>
	<div class="eyebrow">
		<a class="mark mark-hover" href={resolve('/blog')}>Blog</a> · Topic guide · {articles.length} articles
		{#if data.shortReads.length}
			· {data.shortReads.length} {data.shortReads.length === 1 ? 'short read' : 'short reads'}
		{/if}
	</div>
	<h1>{data.name}</h1>
	<p>{data.description}</p>
</header>

<section>
	<h2>Where to start</h2>
	<ol>
		{#each data.steps as post, index (post.slug)}
			<li>
				<span class="number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
				<div>
					<h3>
						<a class="mark-hover" href={resolve('/blog/[slug]', { slug: post.slug })}
							>{post.title}</a
						>
					</h3>
					<p>{post.tip}</p>
				</div>
			</li>
		{/each}
	</ol>
</section>

{#if data.more.length}
	<section>
		<h2>More articles</h2>
		<ul>
			{#each data.more as post (post.slug)}
				<li>
					<time datetime={post.date}>{humanDate(post.date)}</time>
					<div>
						<a class="mark mark-hover" href={resolve('/blog/[slug]', { slug: post.slug })}
							>{post.title}</a
						>
					</div>
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if data.shortReads.length}
	<section>
		<h2>Short reads</h2>
		<ul>
			{#each data.shortReads as item (contentPath(item))}
				<li>
					<time datetime={item.date}>{humanDate(item.date)}</time>
					<div>
						<a class="mark mark-hover" href={contentHref(item.type, item.slug)}>{item.title}</a>
						<span class="kind">{item.label}</span>
					</div>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	header {
		margin-top: clamp(4rem, 10vh, 7rem);
	}

	.eyebrow,
	.kind,
	h2 {
		font: 650 0.75rem/1.5 var(--head-font);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--text-color-light);
	}

	.kind {
		margin-left: 0.35rem;
		white-space: nowrap;
	}

	h1 {
		margin-top: 1.5rem;
		font-size: clamp(2.75rem, 8vw, 5.5rem);
		line-height: 0.97;
		letter-spacing: -0.045em;
		text-wrap: balance;
	}

	header p {
		max-width: 53ch;
	}

	section {
		margin-top: 3.5rem;
	}

	ul,
	ol {
		list-style: none;
	}

	li {
		display: grid;
		grid-template-columns: 2rem 1fr;
		gap: 1rem;
		padding: 1.4rem 0;
		border-top: 1px solid var(--line-color);
	}

	li,
	li > * {
		margin-top: 0;
	}

	h3 {
		font-size: clamp(1.25rem, 3vw, 1.65rem);
		line-height: 1.2;
		text-wrap: pretty;
	}

	li p {
		margin-top: 0.5rem;
		font-size: 1rem;
	}

	p,
	.number,
	time {
		color: var(--text-color-light);
	}

	.number,
	time {
		font-family: var(--head-font);
		font-size: 0.83rem;
		font-variant-numeric: tabular-nums;
		padding-top: 0.2rem;
	}

	ul li {
		grid-template-columns: 9rem 1fr;
		padding-block: 1rem;
		font-weight: 500;
		line-height: 1.45;
	}

	@media (max-width: 34rem) {
		ul li {
			grid-template-columns: 1fr;
			gap: 0.25rem;
		}

		ol li {
			grid-template-columns: 1.5rem 1fr;
			gap: 0.5rem;
		}
	}
</style>
