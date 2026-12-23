# timdeschryver.dev

## Developing

Install the site and Worker dependencies, then start the SvelteKit development server.

```bash
pnpm install --frozen-lockfile
pnpm --dir mcp install --frozen-lockfile
pnpm dev

# or start the server and open the app in a new browser tab
pnpm dev -- --open
```

## Running the production build locally

`pnpm build` prerenders the site into `build/`. Run `pnpm preview` to serve that build, the MCP server and the A2A agent at `http://127.0.0.1:8787` with Wrangler. Rebuild after changing site content, [headers](static/_headers) or [redirects](static/_redirects). The build adds the Web Bot Auth signature to `build/_headers` when `WEB_BOT_AUTH_PRIVATE_KEY` is available. The private key stays out of the Worker.

```bash
pnpm test:unit --run
pnpm --dir mcp check
pnpm --dir mcp test
pnpm exec playwright install chromium firefox
pnpm test
```

Playwright builds and starts the local Worker unless a server is already running on port 8787. The signature test requires a signed build. Set `PLAYWRIGHT_TEST_BASE_URL` to run against an existing deployment instead.

## Deploying to Cloudflare

[GitHub Actions](.github/workflows/cloudflare-workers.yml) deploys the site with the existing `timdeschryver-dev-mcp` Worker. Cloudflare serves matching files directly. The Worker handles `/mcp`, `/mcp/*` and `/a2a`, reads the index and Markdown through its own `ASSETS` binding, adds the results to `/search` for browsers without JavaScript, answers range requests for videos and serves the 404 page for every other URL without a matching file. This keeps preview content separate while links stay canonical.

- Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_WORKERS_TOKEN` in GitHub Actions. The token needs Workers Scripts edit access for the account and Workers Routes edit access for the zone. Keep the existing build secrets and Azure Playwright Service credentials.
- Before the first PR, check [Domains → Worker URL → Preview](https://developers.cloudflare.com/workers/previews/custom-domains/#enable-workersdev-preview-urls) on the existing Worker. Enable Preview if needed. The production `workers.dev` URL stays disabled.
- Same-repository PRs get a stable `pr-<number>` preview and a URL for each deployment. Playwright tests the specific deployment. Closing the PR deletes the preview. Forks, Dependabot and manual runs only build, run unit tests and check the bundle with a Wrangler dry run.
- Pushes to `main` deploy to `https://timdeschryver.dev` and run Playwright against that address. The workflow retains recent hashed SvelteKit assets so cached pages can still load them.

### Moving production from Azure

1. Open a PR from this repository and wait for Playwright to pass on the combined site and API preview. Check that the latest Azure release still has its `sveltekit-immutable` artifact so open pages can load their JavaScript after the switch.
2. Leave the proxied Azure CNAMEs for `timdeschryver.dev` and `www`, the Azure custom domains, the redirects and the Markdown rules in place. Merging to `main` triggers the deployment that adds the [Worker route](mcp/wrangler.jsonc) `timdeschryver.dev/*`.
3. Check the production Playwright run, which verifies the commit linked from the blog footer. Also check that `https://www.timdeschryver.dev/blog` redirects to the apex and that `curl -H 'Accept: text/markdown' https://timdeschryver.dev/blog` returns Markdown. These rules only run on the production zone.

**Rollback while Azure is live.** In Cloudflare, open the zone's **Workers Routes** and remove only `timdeschryver.dev/*`. Keep the three API routes. Verify the previous blog release is back and remove the wildcard from [Wrangler](mcp/wrangler.jsonc) before the next deployment. This restores the website origin. A regression in the API code needs a separate Worker rollback.

**Retiring Azure.** Once the rollback window has passed, keep the wildcard route and change the two Azure DNS targets to [proxied records for an originless site](https://developers.cloudflare.com/dns/manage-dns-records/how-to/create-dns-records/#originless-setups). Keep both names proxied and verify each hostname before removing the Azure domain bindings and Static Web App. Retain the Azure Playwright Service and its credentials for CI.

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
