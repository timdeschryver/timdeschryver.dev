---
title: Using Playwright test shards in combination with a job matrix to improve your CI speed
slug: using-playwright-test-shards-in-combination-with-a-job-matrix-to-improve-your-ci-speed
description: Run Playwright shards in parallel with a GitHub Actions matrix. In this example, sharding and caching reduced the estimated time for the longest sequence of jobs from 122 to 52 seconds.
author: Tim Deschryver
date: 2022-05-23
modified: 2026-12-12
tags: DevOps, CI/CD, Playwright, GitHub Actions, testing
---

To run a [Playwright](https://playwright.dev/) suite faster on GitHub Actions, split it into groups of tests called shards and run each shard in a separate job. A job matrix lets you write the steps once and vary the shard number.

In my demo, running two jobs in parallel cut the longest job from 122 to 86 seconds. I'll also show when sharing an installation between jobs is worth the extra setup.

## Shards in Playwright

Use [Playwright's `--shard` option](https://playwright.dev/docs/test-sharding) to split the test suite. For example, `--shard=1/2` runs the first of two groups of tests. Start the second group on another runner with `--shard=2/2`.

By default, Playwright distributes test files across shards. With `fullyParallel: true`, it can distribute individual tests. To select a specific browser, use the corresponding Playwright project.

```bash
# run the first shard
npx playwright test --shard=1/2
  Running 25 tests using 1 worker, shard 1 of 2
  25 passed (17s)

# run the second shard
npx playwright test --shard=2/2
  Running 25 tests using 1 worker, shard 2 of 2
  25 passed (19s)
```

When the above commands are translated into a GitHub Workflow, we get the following result.

```yml{14-18}
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright Browsers
        run: npx playwright install --with-deps

      - name: Run Playwright tests (1/2)
        run: npx playwright test --shard=1/2

      - name: Run Playwright tests (2/2)
        run: npx playwright test --shard=2/2
```

![The single test job takes 2m 02s.](./images/init.jpg)

## GitHub Workflow Jobs

Both commands above run on the same runner, so the second shard waits for the first one to finish. Move each command into its own job and GitHub Actions can run them in parallel when two runners are available.

```yml{15-16,31-32}
jobs:
  test-one:
    name: 🧪 Test (1/2)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright Browsers
        run: npx playwright install --with-deps

      - name: Run Playwright tests
        run: npx playwright test --shard=1/2

  test-two:
    name: 🧪 Test (2/2)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright Browsers
        run: npx playwright install --with-deps

      - name: Run Playwright tests
        run: npx playwright test --shard=2/2
```

![The workflow is divided into two test jobs](./images/shards.jpg)

### GitHub Workflow Matrix

The only difference between the two jobs is the shard number. I put those numbers in a matrix and use `matrix.shard` for the current shard. With a single matrix dimension, `strategy.job-total` gives me the number of shards.

```yml{5-7,18-19}
jobs:
  test:
    name: 🧪 Test (${{ matrix.shard }}/${{ strategy.job-total }})
    runs-on: ubuntu-latest
    strategy:
      matrix:
        shard: [1, 2]
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright Browsers
        run: npx playwright install --with-deps

      - name: Run Playwright tests
        run: npx playwright test --shard=${{ matrix.shard }}/${{ strategy.job-total }}
```

![Two parallel shards take 1m 15s and 1m 26s.](./images/shards.jpg)

### GitHub Workflow Caching

Each runner still installs the same dependencies. In my demo I tried moving that work into an `install` job and caching `node_modules` and the browser binaries. Both shards wait for that job to finish and restore the same files.

I'd time the matrix first. [Playwright's CI guide](https://playwright.dev/docs/ci#caching-browsers) points out that restoring the browsers can take about as long as downloading them. On Linux, each test runner also needs its own system dependencies, so I run `playwright install-deps` on each runner below.

```yml:playwright.yml
name: Playwright Tests

on:
  push:
    branches: [main, master]
  pull_request:
    branches: [main, master]

jobs:
  install:
    timeout-minutes: 60
    name: 🔍 Install
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6

      - name: Cache node_modules
        uses: actions/cache@v5
        id: cache-node-modules
        with:
          path: |
            node_modules
          key: modules-${{ hashFiles('package-lock.json') }}

      - name: Cache Playwright binaries
        uses: actions/cache@v5
        id: cache-playwright
        with:
          path: |
            ~/.cache/ms-playwright
          key: playwright-${{ hashFiles('package-lock.json') }}

      - name: Install dependencies
        if: steps.cache-node-modules.outputs.cache-hit != 'true'
        run: npm ci

      - name: Install Playwright Browsers
        if: steps.cache-playwright.outputs.cache-hit != 'true'
        run: npx playwright install

  test:
    name: 🧪 Test (${{ matrix.shard }}/${{ strategy.job-total }})
    needs: install
    timeout-minutes: 60
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        shard: [1, 2]
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6

      - name: Cache node_modules
        uses: actions/cache@v5
        with:
          path: |
            node_modules
          key: modules-${{ hashFiles('package-lock.json') }}

      - name: Cache Playwright
        uses: actions/cache@v5
        with:
          path: |
            ~/.cache/ms-playwright
          key: playwright-${{ hashFiles('package-lock.json') }}

      - name: Install system dependencies
        run: npx playwright install-deps

      - name: Run Playwright tests
        run: npx playwright test --shard=${{ matrix.shard }}/${{ strategy.job-total }}

      - uses: actions/upload-artifact@v5
        if: always()
        with:
          name: playwright-report-${{ matrix.shard }}_${{ strategy.job-total }}
          path: playwright-report
          retention-days: 30
```

![The install job takes 12s, followed by two parallel shards of 27s and 40s.](./images/jobs.jpg)

The install job now runs once. Each test job still needs to restore the cache, so it pays to time both approaches on your own project.

## Result

In my [demo workflow](https://github.com/timdeschryver/playwright-sharding), the single job took 2m 02s. Running the two shards in parallel brought the longest job down to 1m 26s. With a separate install job and caching, the longest sequence of jobs took about **52 seconds**, a **57% reduction** compared with the original workflow.

| Workflow                                        | Job durations         | Estimated elapsed time |
| ----------------------------------------------- | --------------------- | ---------------------- |
| Single job                                      | 122s                  | 122s                   |
| Two parallel shards                             | 75s and 86s           | 86s                    |
| Install and cache, then run two parallel shards | 12s, then 27s and 40s | 52s                    |

I calculated these estimates from the job durations in the screenshots. Assuming the shards start together, we only need to wait for the slower one. In the last run that's 12s for the install plus 40s for the slower shard. This excludes queueing and the delay between jobs. The improvement includes both parallelism and caching, and your results will depend on the cache and how evenly the tests are split.

Once the shards finish, you can [merge their results into one Playwright HTML report](../merging-your-playwright-sharded-reports-into-a-single-html-report/index.md).

The timings come from the original commits below. I've since updated the GitHub Actions versions in the examples and moved the Linux dependency installation to the test jobs.

- [init](https://github.com/timdeschryver/playwright-sharding/commit/25eea0418fe43d9b872ebc4f09e0ced8c7c51e41)
- [add shards](https://github.com/timdeschryver/playwright-sharding/commit/0b2e2b6bf3dafd1b036b74928be6740972c37eb8)
- [cache node_modules and binaries](https://github.com/timdeschryver/playwright-sharding/commit/a27cc50bd8cb34d5ecc41c5627da4fb73f60b8c3)

### Before

![The single test job takes 2m 02s.](./images/init.jpg)

### After

![The install job takes 12s, followed by two parallel shards of 27s and 40s.](./images/jobs.jpg)

This post is inspired by the following tweet, showcasing the new [`shard` option](https://jestjs.io/docs/next/cli#--shard) in [Jest 28](https://jestjs.io/blog/2022/04/25/jest-28).

https://twitter.com/diegohaz/status/1526184439830781952
