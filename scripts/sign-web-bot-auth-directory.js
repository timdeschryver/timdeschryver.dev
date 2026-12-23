// Signs the Web Bot Auth key directory (see src/lib/web-bot-auth.js), runs after `pnpm build`.
//
// The signature only covers the authority and its own parameters, so we can sign once
// at build time. Only the public response headers go into the deployed assets.
// Like security.txt, the signature is valid for a year and renewed with every deploy.
//
// Requires WEB_BOT_AUTH_PRIVATE_KEY (the private key as JWK) in the environment or .env,
// without it the directory is published without a signature.
import { readFileSync, writeFileSync } from 'fs';
import { createPrivateKey, createPublicKey } from 'crypto';
import dotEnv from 'dotenv-extended';
import { directoryPath, publicKeys, signDirectory } from '../src/lib/web-bot-auth.js';

dotEnv.load({ silent: true });
dotEnv.load({ path: '.env.local', silent: true });

const privateKeyJwk = process.env.WEB_BOT_AUTH_PRIVATE_KEY;

if (!privateKeyJwk) {
	console.warn(
		`WEB_BOT_AUTH_PRIVATE_KEY is not set, ${directoryPath} is published without a signature`,
	);
	process.exit(0);
}

const privateKey = createPrivateKey({ key: JSON.parse(privateKeyJwk), format: 'jwk' });
const { x } = createPublicKey(privateKey).export({ format: 'jwk' });
if (!publicKeys.some((key) => key.x === x)) {
	throw new Error(`WEB_BOT_AUTH_PRIVATE_KEY doesn't belong to a key in src/lib/web-bot-auth.js`);
}

const created = Math.floor(Date.now() / 1000);
const expires = created + 365 * 24 * 60 * 60;
const authority = new URL(process.env.VITE_PUBLIC_BASE_PATH || 'https://timdeschryver.dev').host;
const signature = signDirectory(privateKey, { authority, created, expires });
const headers = readFileSync('static/_headers', 'utf8').split(/\r?\n/);
const route = headers.indexOf(directoryPath);
if (route === -1) throw new Error(`Missing ${directoryPath} in static/_headers`);

headers.splice(
	route + 1,
	0,
	...Object.entries(signature).map(([name, value]) => `  ${name}: ${value}`),
);
writeFileSync('build/_headers', headers.join('\n'));
console.log(`Signed ${directoryPath} for ${authority}`);
