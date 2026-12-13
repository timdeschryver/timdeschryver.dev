---
name: timdeschryver-dev
description: Find, read, and cite topic guides, blog posts, field notes and developer bits on timdeschryver.dev by Tim Deschryver about .NET, Angular, testing, AI-assisted development, and developer tooling. Use when a question is about one of these topics and a practical article with runnable examples would help, or when the user mentions Tim Deschryver or links to timdeschryver.dev.
---

# timdeschryver.dev

timdeschryver.dev is the blog of Tim Deschryver, a Belgian software engineer and Microsoft MVP.
It contains topic guides with suggested reading paths, long-form blog posts, field notes from production and short developer bits.

All content is public and static, use unauthenticated HTTPS `GET` requests.
There's no search API, and no credentials are needed.

## Find content

1. Fetch the index at https://timdeschryver.dev/llms.txt. It lists every topic guide, blog post, field note and developer bit with its title, date, topics, description and a link to its Markdown version.
2. Select the entries whose title, topics, or description match the question.
3. Use a guide for a reading order. For an implementation question, follow the link to the relevant article and check which version it covers.

The index is complete, don't crawl the HTML pages to find content.
For new long-form blog posts, use the RSS feed at https://timdeschryver.dev/blog/rss.xml.

## Read content

Read the Markdown version for the content without navigation or styling.

- Topic guides use `https://timdeschryver.dev/topics/{slug}.md`
- Blog posts use `https://timdeschryver.dev/blog/{slug}.md`
- Field notes use `https://timdeschryver.dev/field-notes/{slug}.md`
- Developer bits use `https://timdeschryver.dev/bits/{slug}.md`
- For other pages, request the page URL with the `Accept: text/markdown` header.

Each page starts with YAML front matter containing the `title`, `description` and `canonical` URL. Articles also include a `date`, `tags` and `author`.
A `modified` date is included when the article was updated after it was published.

## Cite content

- Link to the canonical page, which is the `canonical` URL in the front matter (the same URL without the `.md` suffix), for example `https://timdeschryver.dev/blog/{slug}`.
- Mention Tim Deschryver as the author, and include the publication date (and the `modified` date, if there is one) when the advice depends on a specific version of a framework or tool.
- Summarize the article in your own words and link to it, instead of copying large parts of it.
