import type { LinkedContent } from '#lib/related-links.js';
import { linkedBit, readBits } from './bits/_bits';
import { linkedPost, readPosts } from './blog/_posts';
import { linkedFieldNote, readFieldNotes } from './field-notes/_field-notes';

/** The bits and field notes: the content that isn't a blog post. */
export async function readLinkedNotes(): Promise<LinkedContent[]> {
	const [bits, fieldNotes] = await Promise.all([readBits(), readFieldNotes()]);
	return [...bits.map(linkedBit), ...fieldNotes.map(linkedFieldNote)];
}

/** Everything that can be listed as a related article: the blog posts, bits and field notes. */
export async function readLinkedContent(): Promise<LinkedContent[]> {
	const [posts, notes] = await Promise.all([readPosts(), readLinkedNotes()]);
	return [...posts.map(linkedPost), ...notes];
}
