import { Marked } from 'marked';

const parser = new Marked();

// Only index names from examples, keeping code, strings and comments out of the result snippets.
export function searchTerms(markdown: string) {
	const terms = new Set<string>();
	parser.walkTokens(parser.lexer(markdown), (token) => {
		if (token.type === 'heading' || token.type === 'codespan') {
			for (const word of token.text.match(/[\w@./-]+/g) ?? []) {
				if (word.length >= 3) terms.add(word.toLowerCase());
			}
		} else if (token.type === 'code') {
			// Allow both test.describe.configure() and configure(), including generic calls.
			for (const match of token.text.matchAll(
				/\b((?:[A-Za-z_]\w*\.)*[A-Za-z_]\w{2,})(?:<[^<>\n]+>)?\(/g,
			)) {
				const name = match[1].toLowerCase();
				terms.add(name);
				terms.add(name.slice(name.lastIndexOf('.') + 1));
			}
		}
	});
	return [...terms];
}
