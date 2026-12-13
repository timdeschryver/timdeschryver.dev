---
title: Introducing Angular Testing Library Zoneless
slug: introducing-angular-testing-library-zoneless
description: Test Angular components without Zone.js using @testing-library/angular/zoneless. Set an input with inputBinding() and let Angular handle change detection.
date: 2026-03-19
modified: 2026-12-12
tags: Angular Testing Library, Angular, Testing
---

[Angular Testing Library](https://testing-library.com/angular) introduced the `zoneless` entry point in version 19.2.1. You can try it by changing the import in one test at a time.

## Why does Angular Testing Library have a zoneless subpackage? {#why}

The reason for the new `@testing-library/angular/zoneless` subpackage is that, over time, Angular's testing capabilities have improved, and some of the features provided by the original Angular Testing Library have become less necessary. It focuses on a more streamlined API that leverages Angular's built-in testing features.

## Disabled Automatic Change Detection

The biggest change is that Testing Library's API is no longer monkey patched, such as for user events and the `waitFor` and `findBy` methods, to invoke Angular's change detection using `detectChanges`. This is something you won't notice by looking at the API, but it's a major internal change. This change is necessary to more closely reflect how the component behaves under real circumstances. It shouldn't have a big impact on existing test cases.

## Compact API Surface

If you're passing `componentInputs`, `componentOutputs`, `componentProperties` or `inputs` to `render`, use [Angular's input, output and two-way bindings](../using-the-new-bindings-api-to-test-angular-components-with-angular-testing-library/index.md) when you switch to the zoneless package.

Let's take a component that greets a customer by name.

```ts [file=customer-details.ts]
import { Component, input } from '@angular/core';

@Component({ template: `<p>Hello {{ customerName() }}</p>` })
export class CustomerDetails {
	customerName = input.required<string>();
}
```

With the original entry point, I can pass the customer's name directly to `inputs`.

```ts [file=customer-details.spec.ts]
import { render, screen } from '@testing-library/angular';
import { expect, test } from 'vitest';
import { CustomerDetails } from './customer-details';

test('greets the customer', async () => {
	await render(CustomerDetails, { inputs: { customerName: 'Alice' } });

	expect(screen.getByText('Hello Alice')).toBeTruthy();
});
```

With the zoneless entry point, I use [inputBinding](https://angular.dev/api/core/inputBinding) to pass a getter or a signal. The assertion stays the same.

```ts [file=customer-details.spec.ts]
import { inputBinding } from '@angular/core';
import { render, screen } from '@testing-library/angular/zoneless';
import { expect, test } from 'vitest';
import { CustomerDetails } from './customer-details';

test('greets the customer', async () => {
	await render(CustomerDetails, {
		bindings: [inputBinding('customerName', () => 'Alice')],
	});

	expect(screen.getByText('Hello Alice')).toBeTruthy();
});
```

### `configureTestBed` for more control

To make the library less dependent on Angular's APIs, some configuration options that were rarely used have been removed.
Instead, it's now possible to manually configure the testing environment using Angular's `TestBed` API, which provides more flexibility and control over your specific testing setup.

To configure the `TestBed`, use the `configureTestBed` method. For example, you can configure the router or defer behavior.

```ts [file=example.spec.ts]
import { DeferBlockBehavior } from '@angular/core/testing';
import { render } from '@testing-library/angular/zoneless';

await render(ComponentWithDeferredContent, {
	configureTestBed: (testBed) => {
		testBed.configureTestingModule({
			deferBlockBehavior: DeferBlockBehavior.Manual,
		});
	},
});
```

See [how to test deferrable views](../testing-deferrable-views-with-angular-testing-library/index.md) for examples of checking the loading and complete states.

### Vitest Compatibility

For a complete example using `userEvent` and a button, see [Angular Testing Library with Vitest](../angular-testing-library-with-vitest/index.md).

### Future Improvements

Of course, we will re-evaluate the API in the future and add more features if needed. For now, the `zoneless` package provides the bare minimum needed to test components, while offering a more focused and efficient testing experience for Angular developers.

## Call to Action

The `zoneless` subpackage is available as a separate package, so you can choose to use it without affecting your existing tests. We encourage you to try it out and share your feedback. Feel free to [open issues](https://github.com/testing-library/angular-testing-library/issues/new) or contribute to the project if you have suggestions for improvements or new features. Your feedback helps shape the future of Angular Testing Library.
