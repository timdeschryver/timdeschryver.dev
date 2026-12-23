import { describe, expect, it } from 'vitest';
import { withRange } from './range';

const url = 'https://timdeschryver.dev/video.mp4';

function request(headers: Record<string, string>, method = 'GET') {
	return withRange(
		new Request(url, { method, headers }),
		new Response(method === 'HEAD' ? null : '0123456789', {
			headers: { 'Content-Type': 'video/mp4', 'Content-Length': '10', ETag: '"video"' },
		}),
	);
}

describe('withRange', () => {
	it.each([
		['bytes=0-1', '01', 'bytes 0-1/10'],
		['bytes=4-', '456789', 'bytes 4-9/10'],
		['bytes=8-100', '89', 'bytes 8-9/10'],
		['bytes=-3', '789', 'bytes 7-9/10'],
		['bytes=-100', '0123456789', 'bytes 0-9/10'],
	])('returns the requested part for %s', async (range, body, contentRange) => {
		const response = await request({ Range: range });

		expect(response.status).toBe(206);
		expect(response.headers.get('Content-Range')).toBe(contentRange);
		expect(response.headers.get('Content-Length')).toBe(String(body.length));
		expect(response.headers.get('Content-Type')).toBe('video/mp4');
		expect(await response.text()).toBe(body);
	});

	it.each(['bytes=10-', 'bytes=50-60', 'bytes=-0'])(
		'rejects %s, which is outside of the file',
		async (range) => {
			const response = await request({ Range: range });

			expect(response.status).toBe(416);
			expect(response.headers.get('Content-Range')).toBe('bytes */10');
			expect(await response.text()).toBe('');
		},
	);

	it.each([
		{},
		{ Range: 'bytes=0-1,4-5' },
		{ Range: 'bytes=5-2' },
		{ Range: 'bytes=-' },
		{ Range: 'bytes=0-1', 'If-Range': '"older"' },
	])('returns the whole file for %j', async (headers) => {
		const response = await request(headers as Record<string, string>);

		expect(response.status).toBe(200);
		expect(response.headers.get('Accept-Ranges')).toBe('bytes');
		expect(response.headers.has('Content-Range')).toBe(false);
		expect(await response.text()).toBe('0123456789');
	});

	it('returns the part when the copy of the browser is current', async () => {
		expect((await request({ Range: 'bytes=0-1', 'If-Range': '"video"' })).status).toBe(206);
	});

	it('ignores the range of a HEAD request', async () => {
		const response = await request({ Range: 'bytes=0-1' }, 'HEAD');

		expect(response.status).toBe(200);
		expect(response.headers.get('Accept-Ranges')).toBe('bytes');
	});

	it.each([304, 404])('returns a %i response as it is', async (status) => {
		const response = new Response(null, { status });

		expect(await withRange(new Request(url, { headers: { Range: 'bytes=0-1' } }), response)).toBe(
			response,
		);
	});
});
