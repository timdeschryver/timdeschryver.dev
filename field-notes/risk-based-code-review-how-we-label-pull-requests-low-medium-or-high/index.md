---
title: 'Risk-based code review: how we label pull requests Low, Medium or High'
slug: risk-based-code-review-how-we-label-pull-requests-low-medium-or-high
description: The author rates the final diff Low, Medium or High and explains why in one sentence. The reviewer checks that claim before deciding how deep to go.
date: 2026-12-08
modified: 2026-12-15
tags: Code Review, AI, Software Engineering
---

# Risk-based code review: how we label pull requests Low, Medium or High

![We rate the one-line change to export permissions as High and the thousand lines of CSV import tests as Low.](./images/rate-the-risk.png)

A one-line pull request can be the riskiest one in the queue.

Size is what a reviewer sees first, and it says little about what happens when the change is wrong. So every pull request in our repository carries a risk level, set by its author before anyone reviews it.

- The author rates the **final diff** Low, Medium or High against a written rubric.
- The level goes in the description with one sentence on why, and on the pull request as a label.
- The level tells the reviewer how deep to go.

## How do we pick the risk level?

We walk through the rubric from the top, starting at **High**, then **Medium**, then **Low**. The first level any part of the diff matches wins.

One changed line in an authorization policy is High. A thousand lines of new tests are Low. A UI tweak that also adds a migration is a migration.

## What changes for the reviewer?

Low and Medium changes can be auto-merged in our workflow. For a High change, I check out the branch and rerun the tests that cover the risk.

One label per level makes the pull request list filterable. Whoever opens the pull request rates it, [coding agents included](../../blog/how-i-stay-in-control-while-building-and-delivering-software-with-ai/index.md), so the reviewer starts with a claim to check.

How does your team decide how deep a review should go?

[Join the discussion on LinkedIn](https://lnkd.in/p/eii6YMU4)
