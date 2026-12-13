---
title: Validating Angular httpResource responses with Zod
slug: validating-angular-httpresource-responses-with-zod
description: We validate JSON once in the parse option of Angular's httpResource. When the API changes, the resource reports the failing field path without logging the response body.
date: 2026-12-10
tags: Angular, TypeScript, Zod
---

# Validating Angular httpResource responses with Zod

A TypeScript cast is a promise. Your API doesn't have to keep it.

Say the API renames `name` to `displayName`. The Angular app still compiles. The first sign that something changed might be an empty cell in a table, three components away from the HTTP request.

![A TypeScript cast lets a missing field reach the template. With Zod, httpResource reports the error as soon as it parses the response.](./images/a-schema-is-a-check.png)

In our app, every [`httpResource`](https://angular.dev/guide/http/http-resource) uses the same little helper, `parseWith(schema)`. Here's what that looks like for a list of customers.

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

The response comes in as `unknown`. Angular infers the type of the resource from what `parse` returns. There's no separate `Customer` interface to keep in sync with the schema.

## What do we log when validation fails?

The useful part of a Zod issue is the path to the field. Here's a simplified version of the helper.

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

If the third customer is missing a name, the resource goes into its error state. Our logs show `2.name`. The response body stays out of the logs.

That's enough for me, or a coding agent, to trace the mismatch back to the contract and rerun the same check after the fix.

## What does it cost?

With [Zod Mini](https://zod.dev/packages/mini), the helper and our first schemas added about 15 kB to our build. The bigger trade-off is that **one invalid customer makes the whole list unavailable**.

We could throw during development and only log the issue in production. That would let data through to our components even after it failed validation. For this app, we chose to show the error.

I wrote more about [why we validate HTTP response bodies with Zod](../../blog/why-we-should-verify-http-response-bodies-and-why-we-should-use-zod-for-this/index.md) and [how to test an Angular component that uses `httpResource`](../../blog/writing-resilient-angular-component-tests-that-use-httpresource-with-httptestingcontroller/index.md).

[Join the discussion on LinkedIn](https://lnkd.in/p/em53ztHy)
