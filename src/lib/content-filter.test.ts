import { expect, test } from 'vitest';
import { contentFilter } from './content-filter';

test.each(['Entity Framework', 'entity-framework', 'ENTITY   framework'])(
	'matches and removes a compound tag written as %s',
	(query) => {
		const search = contentFilter(`C# ${query}`);
		expect(search.matches({ title: '', tags: ['c#', 'entity-framework'] })).toBe(true);
		expect(search.matches({ title: '', tags: ['C#', 'Entity Framework'] })).toBe(true);
		expect(search.matches({ title: '', tags: ['Entity Framework'] })).toBe(false);
		expect(search.hasTag('entity-framework')).toBe(true);
		expect(search.toggleTag('Entity Framework')).toBe('C#');
	},
);

test('toggles .NET and dotnet without removing ASP.NET or changing API punctuation', () => {
	const search = contentFilter('ASP.NET dotnet @testing-library/angular');
	expect(search.matches({ title: '@testing-library/angular', tags: ['.NET', 'ASP.NET'] })).toBe(
		true,
	);
	expect(search.toggleTag('.NET')).toBe('ASP.NET @testing-library/angular');
	expect(contentFilter('ASP.NET').hasTag('.NET')).toBe(false);
	expect(contentFilter('.NET').toggleTag('dotnet')).toBe('');
});
