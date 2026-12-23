// Static assets ignore the Range header and always return the whole file, but Safari only plays
// a video when the server answers a range with 206 (Partial Content).
export async function withRange(request: Request, response: Response): Promise<Response> {
	if (response.status !== 200) return response;

	const headers = new Headers(response.headers);
	headers.set('Accept-Ranges', 'bytes');

	const range = request.method === 'GET' && requestedRange(request, response);
	if (!range) return new Response(response.body, { status: 200, headers });

	// An asset is at most 25 MiB, so it fits in the memory of the Worker
	const file = await response.arrayBuffer();
	const size = file.byteLength;
	const start = range.start ?? Math.max(size - range.end, 0);
	const end = range.start === undefined ? size - 1 : Math.min(range.end, size - 1);

	if (start > end) {
		headers.set('Content-Range', `bytes */${size}`);
		headers.delete('Content-Length');
		return new Response(null, { status: 416, headers });
	}

	headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
	headers.set('Content-Length', String(end - start + 1));
	return new Response(file.slice(start, end + 1), { status: 206, headers });
}

// Without a start, the end is the number of bytes to return from the end of the file.
// The whole file is a valid answer to everything else, e.g. multiple ranges or an outdated copy.
function requestedRange(request: Request, response: Response) {
	const match = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('Range')?.trim() ?? '');
	if (!match || (!match[1] && !match[2])) return undefined;

	const ifRange = request.headers.get('If-Range');
	if (ifRange && ifRange !== response.headers.get('ETag')) return undefined;

	const start = match[1] ? Number(match[1]) : undefined;
	const end = match[2] ? Number(match[2]) : Infinity;
	if (start !== undefined && start > end) return undefined;
	return { start, end };
}
