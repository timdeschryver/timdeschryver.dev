// Notifies IndexNow (https://www.indexnow.org) about blog posts, bits and topic guides
// that changed between two commits. Each search engine decides when to crawl the URLs.
// The URLs are submitted to Bing, which shares them with the other participating search engines.
//
// Usage:
//   node ./scripts/indexnow.js <before-commit> [after-commit] [--dry-run]
//
// The key proves the ownership of the site. It isn't a secret, it has to be served at /{key}.txt
// (static/{key}.txt). Run the script after a deploy, so the key file and the changed pages are live.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { indexNowPaths, indexNowSources } from '../src/lib/indexnow.js';

const siteUrl = 'https://timdeschryver.dev';
// The `api` of https://www.bing.com/indexnow/meta.json (listed in https://www.indexnow.org/searchengines.json)
const endpoint = 'https://www.bing.com/indexnow';
const key = '85f7a1f4611fe056054195a99413a5e0';
const keyFile = `static/${key}.txt`;

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const [before, after = 'HEAD'] = args.filter((arg) => !arg.startsWith('--'));

(async () => {
	if (!existsSync(keyFile) || readFileSync(keyFile, 'utf-8').trim() !== key) {
		console.error(`${keyFile} is missing or doesn't contain the IndexNow key`);
		process.exit(1);
	}

	const base = resolveBase(before, after);
	const urlList = changedUrls(base, after);
	if (!urlList.length) {
		console.log(`No content changed between ${base} and ${after}, nothing to submit`);
		return;
	}

	console.log(`${dryRun ? 'Would submit' : 'Submitting'} ${urlList.length} URL(s) to ${endpoint}`);
	for (const url of urlList) {
		console.log(`- ${url}`);
	}
	if (dryRun) {
		return;
	}

	const response = await fetch(endpoint, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json; charset=utf-8' },
		body: JSON.stringify({
			host: new URL(siteUrl).host,
			key,
			keyLocation: `${siteUrl}/${key}.txt`,
			urlList,
		}),
	});

	// 200: submitted, 202: received, the key still has to be validated (the first submission)
	if (response.status !== 200 && response.status !== 202) {
		console.error(`IndexNow rejected the submission: ${response.status} ${await response.text()}`);
		process.exit(1);
	}
	console.log(`IndexNow accepted the submission (${response.status})`);
})();

// A push that creates a branch has no previous commit, and after a force push it can be gone
function resolveBase(commit, fallbackOf) {
	if (commit && !/^0+$/.test(commit)) {
		try {
			git(['cat-file', '-e', `${commit}^{commit}`]);
			return commit;
		} catch {
			// fall through to the parent commit
		}
	}
	return `${fallbackOf}~1`;
}

function changedUrls(base, head) {
	// --no-renames lists a renamed post as a removed and an added one, both pages changed
	const files = git(['diff', '--name-only', '--no-renames', base, head, '--', ...indexNowSources])
		.split('\n')
		.filter(Boolean);
	return indexNowPaths(
		files,
		(path) => fileAt(base, path),
		(path) => fileAt(head, path),
	).map((path) => siteUrl + path);
}

function fileAt(revision, path) {
	if (!git(['ls-tree', '--name-only', revision, '--', path]).trim()) return undefined;
	return git(['show', `${revision}:${path}`]);
}

function git(gitArgs) {
	return execFileSync('git', gitArgs, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] });
}
