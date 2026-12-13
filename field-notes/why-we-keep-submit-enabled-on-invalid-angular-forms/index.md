---
title: Why we keep Submit enabled on invalid Angular forms
slug: why-we-keep-submit-enabled-on-invalid-angular-forms
description: An invalid submit focuses the first field with an error and shows a message beside each invalid field. Angular Signal Forms gives us an onInvalid callback for this.
date: 2026-12-01
tags: Angular, Signal Forms, Accessibility, Forms
---

# Why we keep Submit enabled on invalid Angular forms

A disabled Submit button tells you something is wrong. It doesn't tell you what to fix.

Try filling out a long form with the keyboard. You miss a required field near the top, reach the bottom and press Tab. The browser skips the disabled button. Now what?

![Pressing Add person moves focus to Last name. The form flags the missing last name and the incomplete email address.](./images/keep-submit-enabled.png)

In our Angular app, **Submit stays clickable while the form is invalid**. We only disable it while a save is in flight.

```html
<button type="submit" [disabled]="customerForm().submitting()">Submit</button>
```

## What happens when you press Submit?

With [Angular Signal Forms](https://angular.dev/guide/forms/signals/form-submission), a failed validation calls `onInvalid` and skips the save action. We show a message next to every invalid field and use the first entry in the error summary to move focus.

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

We use a directive to set `aria-invalid` on the control and connect it to the message with `aria-describedby`. That way a screen reader can announce the same message you see when focus lands on the field. We map validation errors from the API back to their fields, so they appear in the same place.

## The catch with custom controls

Take a date picker. The error can be right there, in red, while the keyboard focus stays on Submit. The control has to forward focus to the actual input and put the ARIA attributes on the element that receives focus.

That's the part I'd check with a keyboard and a screen reader. Can I press Submit, land in the date input and hear what's wrong with the date?

I've covered [how to wire up `formRoot`, submission and `focusBoundControl`](../../blog/angular-signal-forms-keeps-improving/index.md) in more detail.

[Join the discussion on LinkedIn](https://lnkd.in/p/et2Eq9cg)
