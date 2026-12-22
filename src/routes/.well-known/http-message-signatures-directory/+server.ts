import { publicKeys, thumbprint } from '#lib/web-bot-auth.js';

export const prerender = true;

// The Web Bot Auth key directory, served at /.well-known/http-message-signatures-directory
// The build adds the response signature to build/_headers (see scripts/sign-web-bot-auth-directory.js).
export function GET() {
	const directory = {
		keys: publicKeys.map((key) => ({ ...key, kid: thumbprint(key) })),
	};

	return new Response(JSON.stringify(directory, null, '\t'), {
		headers: {
			'Content-Type': 'application/http-message-signatures-directory+json',
		},
	});
}
