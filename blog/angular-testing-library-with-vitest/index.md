---
title: Angular Testing Library with Vitest
slug: angular-testing-library-with-vitest
description: New Angular CLI projects already run Vitest with ng test. Add Angular Testing Library to render a component, click a button and assert what changed on screen.
date: 2024-07-30
modified: 2026-12-12
tags: Angular, Angular Testing Library, Testing
---

## How do you use Vitest in Angular? {#how-to-use-vitest-in-angular}

If you create an application with the [Angular CLI](https://angular.dev/guide/testing), you can run `ng test` straight away. New projects use Vitest by default. If your application still uses Karma, follow [Angular's migration guide](https://angular.dev/guide/testing/migrating-to-vitest) first.

Vitest runs the tests. Angular Testing Library helps you interact with the component through the DOM. I like this combination because I can change how a component works internally and keep the same test as long as a user can still interact with it in the same way.

## Bringing in Angular Testing Library

The example below was tested with Angular 22.1.6 and Angular Testing Library 19.4.2.

Install Angular Testing Library and its DOM dependency. I also use `user-event` to interact with the component and `jest-dom` for assertions such as `toHaveTextContent`.

```bash
npm install --save-dev @testing-library/angular @testing-library/dom @testing-library/user-event @testing-library/jest-dom
```

Here's a counter that displays the current count in the button's label.

```ts [file=counter.ts]
import { Component, signal } from '@angular/core';

@Component({
	template: `<button (click)="increment()">Count {{ count() }}</button>`,
})
export class Counter {
	count = signal(0);

	increment() {
		this.count.update((value) => value + 1);
	}
}
```

The test clicks the button and checks that its label changes. For a zoneless application, I use the [zoneless entry point](../introducing-angular-testing-library-zoneless/index.md).

```ts [file=counter.spec.ts]
import { expect, test } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/angular/zoneless';
import userEvent from '@testing-library/user-event';
import { Counter } from './counter';

test('clicking the button increments the count', async () => {
	const user = userEvent.setup();
	await render(Counter);
	const button = screen.getByRole('button', { name: /count 0/i });

	await user.click(button);

	expect(await screen.findByRole('button', { name: /count 1/i })).toHaveTextContent('Count 1');
});
```

### Add the jest-dom matchers

The example imports `@testing-library/jest-dom/vitest` in the spec. To share those matchers across tests, move that import to a setup file and add the file to the [test target's setupFiles option](https://angular.dev/guide/testing).

## Existing projects using AnalogJS

When I first wrote this post I used [AnalogJS](https://analogjs.org/docs/features/testing/vitest) to run Vitest. If your project already uses Analog, keep its test runner configuration. The same counter test works with that setup. In a project using Zone.js, import `render` and `screen` from `@testing-library/angular`.

To add the Analog integration to an existing Angular CLI workspace, replace `my-app` with the project name in `angular.json` and run the [Analog setup schematic](https://analogjs.org/docs/features/testing/vitest).

```bash
npm install --save-dev @analogjs/vitest-angular
ng generate @analogjs/vitest-angular:setup --project my-app
```

## How do you run Angular tests with Vitest in an Nx workspace? {#what-about-nx}

If your Nx workspace already has a Vitest target, use that target to run the spec. Otherwise, the [Analog setup generator for Nx](https://analogjs.org/docs/features/testing/vitest) can configure the test runner for an individual project.

For the original setup, see [Brandon Roberts' walkthrough](https://dev.to/brandontroberts/faster-testing-with-angular-and-vitest-274n) and my examples [with the Angular CLI](https://github.com/timdeschryver/vitest-angular-testing-library) and [with Analog](https://github.com/timdeschryver/AnalogAngularTestingLibrary).
