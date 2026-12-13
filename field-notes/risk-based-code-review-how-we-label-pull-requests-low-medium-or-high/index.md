---
title: 'Risk-based code review: how we label pull requests Low, Medium or High'
slug: risk-based-code-review-how-we-label-pull-requests-low-medium-or-high
description: The author rates the final diff Low, Medium or High and explains why in one sentence. The reviewer checks that claim before deciding how deep to go.
date: 2026-12-08
tags: Code Review, AI, Software Engineering
---

# Risk-based code review: how we label pull requests Low, Medium or High

A one-line pull request can be the riskiest one in the queue.

Change one line in an authorization policy and you might give someone access to another customer's data. Add a thousand lines of tests and you haven't changed what runs in production. Which branch would you check out first?

![We rate the one-line change to export permissions as High and the thousand lines of CSV import tests as Low.](./images/rate-the-risk.png)

## Who decides how risky a change is?

In our repository, whoever opens the pull request rates it. That includes [the coding agents we work with](../../blog/how-i-stay-in-control-while-building-and-delivering-software-with-ai/index.md).

The author walks through a written rubric, starting at **High**, then **Medium**, then **Low**. The first level that matches any part of the final diff wins.

That last bit matters. A UI tweak that also adds a migration gets reviewed as a migration. It's easy to miss that when the title of the pull request still says "Update the form".

The author adds the label and writes one sentence in the description. For example, I'd write this for the one-line change.

> **High** — This changes which customers a user is allowed to see.

## What changes for the reviewer?

I can filter the queue by label. When I open a pull request, the first thing I check is whether I agree with the author's assessment. That sentence tells me where to start reading.

Low and Medium changes can be auto-merged in our workflow. For a High change, I check out the branch and rerun the tests that cover the risk. In the authorization example, I'd want to see what happens when I request a customer I shouldn't have access to.

The easiest way to get the label wrong is to rate the change you set out to make. That's why we rate the **final diff**, including the migration that crept in along the way.

[Join the discussion on LinkedIn](https://lnkd.in/p/eii6YMU4)
