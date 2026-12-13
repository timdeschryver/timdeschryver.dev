// IndexNow runs without dependencies or a build in the notification job.
const topicFile = 'src/lib/topics.json';
export const indexNowSources = [
	'blog',
	'bits',
	topicFile,
	'src/lib/topics.ts',
	'src/routes/topics',
];

/**
 * @typedef {(path: string) => string | undefined} ReadFile
 * @param {string[]} files
 * @param {ReadFile} readBefore
 * @param {ReadFile} readAfter
 */
export function indexNowPaths(files, readBefore, readAfter) {
	const paths = new Set();
	const before = topicsAt(readBefore);
	const after = topicsAt(readAfter);
	const templateChanged = files.some(
		(path) => path.startsWith('src/routes/topics/') || path === 'src/lib/topics.ts',
	);
	for (const slug of new Set([...before.keys(), ...after.keys()])) {
		if (templateChanged || JSON.stringify(before.get(slug)) !== JSON.stringify(after.get(slug))) {
			paths.add(`/topics/${slug}`);
		}
	}

	for (const file of files) {
		const [, section, slug] = /^(blog|bits)\/([\w-]+)\//.exec(file) ?? [];
		if (!section) {
			continue;
		}
		// The overview lists the title and the description of its posts
		paths.add(`/${section}`);
		paths.add(`/${section}/${slug}`);

		if (file === `blog/${slug}/index.md`) {
			// A move or tag change can remove the post from one guide and add it to another.
			for (const { read, topics } of [
				{ read: readBefore, topics: before },
				{ read: readAfter, topics: after },
			]) {
				const source = read(file);
				if (!source) continue;
				const tags = postTags(source);
				for (const topic of topics.values()) {
					if (tags.includes(topic.name.toLowerCase())) paths.add(`/topics/${topic.slug}`);
				}
			}
		}
	}
	return [...paths].sort();
}

/** @param {ReadFile} read */
function topicsAt(read) {
	/** @type {{slug: string; name: string}[]} */
	const topics = JSON.parse(read(topicFile) ?? '[]');
	return new Map(topics.map((topic) => [topic.slug, topic]));
}

/** @param {string} source */
function postTags(source) {
	const frontmatter = source.split(/^---\s*$/m, 2)[1] ?? '';
	const tags = /^tags:[ \t]*(.*(?:\r?\n[ \t]*-[ \t]+.*)*)/m.exec(frontmatter)?.[1] ?? '';
	return tags
		.toLowerCase()
		.split(/,|\r?\n/)
		.map((tag) => tag.trim().replace(/^[-[\s'"]+|[\]\s'"]+$/g, ''));
}
