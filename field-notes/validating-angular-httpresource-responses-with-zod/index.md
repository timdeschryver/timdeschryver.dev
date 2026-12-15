---
title: Validating Angular httpResource responses with Zod
slug: validating-angular-httpresource-responses-with-zod
description: We validate JSON once in the parse option of Angular's httpResource. When the API changes, the resource reports the failing field path without logging the response body.
date: 2026-12-10
modified: 2026-12-15
tags: Angular, TypeScript, Zod
---

# Validating Angular httpResource responses with Zod

![A TypeScript cast lets a missing field reach the template. With Zod, httpResource reports the error as soon as it parses the response.](./images/a-schema-is-a-check.png)

A TypeScript cast is a promise. Your API doesn't have to keep it.

- Treat every JSON response as `unknown` until it's checked.
- Check it once, at the boundary, against a schema you also use to infer the TypeScript type.
- When the shape is wrong, fail there so you catch it before the response reaches your components.

In our Angular app, every [`httpResource`](https://angular.dev/guide/http/http-resource) parses its response with one small helper, `parseWith(schema)`. It runs a Zod schema and throws on a mismatch. There's no separate interface to keep in sync.

```ts
import { httpResource } from '@angular/common/http';
import { Injectable } from '@angular/core';
import * as z from 'zod/mini';

const customer = z.object({ id: z.number(), name: z.string() });

@Injectable({ providedIn: 'root' })
export class Customers {
	readonly customers = httpResource(() => '/api/customers', {
		parse: parseWith(z.array(customer)),
	});
}
```

## What do we log when validation fails?

When the API changes but the frontend still expects the old response shape, the schema catches the mismatch. If a required field is missing, renamed, or has the wrong type, the resource goes into its error state. We log the field paths and keep the response body out of the logs.

```ts
function parseWith<T>(schema: z.ZodMiniType<T>) {
	return (input: unknown): T => {
		const result = z.safeParse(schema, input);
		if (result.success) return result.data;

		const paths = result.error.issues.map((issue) => issue.path.join('.') || '(root)');
		throw new Error(`Invalid API response at ${paths.join(', ')}`);
	};
}
```

If the third customer is missing a name, our logs show `2.name`. That's what shortens the feedback loop for me and for AI coding agents. We can trace the mismatch, make a fix, and rerun the same check without needing the full response body.

## What does it cost?

With [Zod Mini](https://zod.dev/packages/mini), the helper and our first schemas added about 15 kB to our build. The trade-off is that **one bad value makes the whole response unusable**.

You could also throw in development so you catch mismatches early, but only log them in production. That avoids rejecting a response outright, but the app can still receive data that didn't pass validation.

I wrote more about [why we validate HTTP response bodies with Zod](../../blog/why-we-should-verify-http-response-bodies-and-why-we-should-use-zod-for-this/index.md) and [how to test an Angular component that uses `httpResource`](../../blog/writing-resilient-angular-component-tests-that-use-httpresource-with-httptestingcontroller/index.md).

Do you validate API responses at runtime, or do you trust the types?

[Join the discussion on LinkedIn](https://lnkd.in/p/em53ztHy)
