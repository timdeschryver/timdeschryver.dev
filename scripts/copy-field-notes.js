// Copies the images of the field notes to the static folder.
// Not with cpy as for the blog posts and bits: cpy fails when there's nothing to copy,
// and a field note doesn't need an image.
import { cpSync, globSync } from 'node:fs';

for (const file of globSync('field-notes/**/*.*')) {
	if (!file.endsWith('.md')) {
		cpSync(file, `static/${file}`);
	}
}
