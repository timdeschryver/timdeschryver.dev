import { expect, it } from 'vitest';
import { searchTerms } from './search-terms';

it('indexes headings, inline APIs and calls once, ignoring ordinary prose and code values', () => {
	const terms = searchTerms(
		[
			'## Registration',
			'Use `@testing-library/angular/zoneless` or `render()` here.',
			'```cs',
			'var results = SearchProducts("keyboard");',
			'server.WithTools<CatalogTools>();',
			'SearchProducts("monitor");',
			'```',
			'```ts',
			'test.describe.configure({ retries: 5 });',
			'```',
		].join('\n'),
	);
	expect(terms).toEqual([
		'registration',
		'@testing-library/angular/zoneless',
		'render',
		'searchproducts',
		'server.withtools',
		'withtools',
		'test.describe.configure',
		'configure',
	]);
});
