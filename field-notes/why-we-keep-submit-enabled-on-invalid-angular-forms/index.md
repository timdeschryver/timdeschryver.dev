---
title: Why we keep Submit enabled on invalid Angular forms
slug: why-we-keep-submit-enabled-on-invalid-angular-forms
description: An invalid submit focuses the first field with an error and shows a message beside each invalid field. Angular Signal Forms gives us an onInvalid callback for this.
date: 2026-12-01
modified: 2026-12-15
tags: Angular, Signal Forms, Accessibility, Forms
---

# Why we keep Submit enabled on invalid Angular forms

![Pressing Add person moves focus to Last name. The form flags the missing last name and the incomplete email address.](./images/keep-submit-enabled.png)

A disabled Submit button tells people something is wrong, but it doesn't tell them what to fix.

- Keep Submit clickable while the form is invalid.
- On an invalid submit, focus the first field with an error.
- Show an error message next to every invalid field.

That's the rule for every form in our Angular app. We only disable Submit while a save is in flight, so nobody saves twice.

```html
<button type="submit" [disabled]="customerForm().submitting()">Submit</button>
```

## What happens when you press Submit?

With [Angular Signal Forms](https://angular.dev/guide/forms/signals/form-submission), the `onInvalid` handler makes this easy. It takes one line to focus the first field in the error summary.

```ts
readonly customerForm = form(
	this.customer,
	(path) => {
		required(path.name, { message: 'Enter a name' });
	},
	{
		submission: {
			action: async (form) => {
				await this.save(form().value());
			},
			onInvalid: (form) => {
				form().errorSummary()[0]?.fieldTree().focusBoundControl();
			},
		},
	},
);
```

A directive sets `aria-invalid` and `aria-describedby` on every control, so screen readers announce the same message people see. We map API validation errors back to their respective fields and show them alongside client-side errors.

Tab skips a disabled button. Keeping Submit enabled means keyboard and screen reader users can reach it and land on the field that needs fixing.

## The catch with custom controls

Custom controls, like a date picker, have to support focus and bind their own ARIA state. A control that misses this looks right but stays silent to assistive technology.

I've covered [how to wire up `formRoot`, submission and `focusBoundControl`](../../blog/angular-signal-forms-keeps-improving/index.md) in more detail.

Do you keep Submit enabled when your Angular form is invalid?

[Join the discussion on LinkedIn](https://lnkd.in/p/et2Eq9cg)
