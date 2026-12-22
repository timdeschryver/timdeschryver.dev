// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { variables } from '#lib/variables.js';
import Host from './Host.svelte';

vi.mock('$app/env', () => ({ dev: false, version: '1735689600000' }));
vi.mock('#lib/variables.js', () => ({ variables: { hash: '' } }));

afterEach(cleanup);

it('shows the hosting provider and build time without an empty commit link', () => {
	variables.hash = '';
	render(Host);

	expect(screen.getAllByRole('link')).toHaveLength(1);
	expect(screen.getByRole('link', { name: 'Cloudflare' }).getAttribute('href')).toBe(
		'https://developers.cloudflare.com/workers/static-assets/',
	);
	expect(screen.getByText('2025-01-01T00:00:00.000Z').tagName).toBe('TIME');
});

it('links the short revision to the full GitHub commit on CI builds', () => {
	variables.hash = 'b9fcb76679bcbe0f77e5feb7c25ad0b0593cb1e8';
	render(Host);

	expect(screen.getByRole('link', { name: 'b9fcb7' }).getAttribute('href')).toBe(
		`https://github.com/timdeschryver/timdeschryver.dev/commit/${variables.hash}`,
	);
});
