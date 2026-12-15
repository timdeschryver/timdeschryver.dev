# timdeschryver.dev

## Developing

Install the dependencies and start the development server:

```bash
pnpm install --frozen-lockfile
pnpm dev

# or start the server and open the app in a new browser tab
pnpm dev -- --open
```

## Maintaining topic guides

The guide at `/topics/{slug}` lists the handpicked steps in [the guide definitions](src/lib/topics.json), followed by the remaining posts with the same tag. Matching Field Notes and Developer Bits appear under **Short reads**, newest first. Tags such as `Entity Framework` and `entity-framework` match the same guide. Update the guide's `modified` date when you change its recommendations. The same file drives the HTML, Markdown, search indexes and IndexNow notifications.

Use `search_content` with `type: "guide"` to find reading paths. MCP accepts the canonical or Markdown URL in `read_content`. In WebMCP, use `get_content` with `type: "guide"` or `navigate` with `page: "guide"` and the returned slug.

The Markdown links use `/topics/{slug}.md` directly. Cloudflare also serves Markdown on `/topics/{slug}` for requests with `Accept: text/markdown`, through the URL rewrite and `Vary: Accept` rules described in [markdown-pages.ts](src/lib/markdown-pages.ts).

For substantive corrections to a blog post, keep `date` as the publication date and set `modified` to the date of the correction (YYYY-MM-DD). The article, structured data and sitemap pick it up automatically.

## Writing a Field Note

Add `field-notes/{slug}/index.md` with a title, matching slug, description, publication date and comma-separated tags. Use an existing [Field Note](field-notes/every-postgres-row-has-a-version-xmin/index.md) as a template. Keep the original `date` and add `modified` when revising a note. Link to related posts or bits in the text to connect them in both directions. If the note started on LinkedIn, link back to its discussion.

Put the infographic immediately after the Markdown title. The site shows it there once, with the caption from the image description. For notes based on LinkedIn posts, keep the original opening and main points. Add code, implementation details and sources below them.

The overview, blog search, guides, sitemap, `llms.txt` and `content.json` pick up the file automatically. MCP and WebMCP accept `type: "field-note"`. WebMCP can also open the overview with `page: "field-notes"`.

The static site serves `/field-notes.md` and `/field-notes/{slug}.md`. Include both routes in the [Cloudflare rewrite and header rules](src/lib/markdown-pages.ts) for Markdown negotiation.

## Writing a Developer Bit

Use the `description` field to summarize the problem and solution in a sentence or two. Include the relevant command, API or version. The site uses this text in the archive, on the page and in the search index. If the field is empty, the first paragraph supplies the summary.

## Measuring search visibility

Before deploying an editorial change, record the affected URLs and the previous 28 days of data. After the updated pages have been crawled, compare an equal period for those URLs and a few unchanged articles.

- Use the [Google Search Console generative AI report](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) for impressions and clicks.
- Use [Bing Webmaster Tools AI Performance](https://blogs.bing.com/webmaster/2026/10/introducing-topics-portfolio-beta-in-ai-performance/) for cited pages and grounding queries.
- Run `pnpm ai-traffic --days 28` with a Cloudflare analytics token to check crawler requests and, where available, referral requests. Check the reported date range, as the zone's plan can limit it. Count referrals separately from citations and crawler activity.
