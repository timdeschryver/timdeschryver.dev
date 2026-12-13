---
title: Testing Task.Delay in a .NET background worker with FakeTimeProvider
slug: testing-task-delay-in-a-dotnet-background-worker-with-faketimeprovider
description: Our background worker polls every two seconds. By passing the same TimeProvider to GetUtcNow and Task.Delay, a test can move straight to the next retry.
date: 2026-12-03
tags: .NET, Testing, C#, Vitest
---

# Testing Task.Delay in a .NET background worker with FakeTimeProvider

A retry due in five minutes shouldn't take five minutes to test.

In our .NET app, a background worker picks up failed runs when their `RetryAt` time arrives. Between polls it sleeps for two seconds. That gives us two places where time matters. The worker needs to know **what time it is** and **when to wake up**.

![One call to Advance moves the test clock from 12:00 to 12:05. The worker wakes up and sees that the retry is due.](./images/move-the-clock.png)

## Give both operations the same clock

Since .NET 8 we can use `TimeProvider` for both. In production we register `TimeProvider.System`. Here's the waiting part of the worker stripped down to a single run.

```csharp
static async Task WaitUntilDueAsync(TimeProvider clock, DateTimeOffset retryAt)
{
    while (clock.GetUtcNow() < retryAt)
    {
        await Task.Delay(TimeSpan.FromSeconds(2), clock);
    }
}
```

## How do we test the wait?

We use [`FakeTimeProvider`](https://learn.microsoft.com/en-us/dotnet/core/extensions/timeprovider-testing) from the `Microsoft.Extensions.TimeProvider.Testing` package (namespace `Microsoft.Extensions.Time.Testing`). Let's start at noon and schedule the retry for 12:05.

```csharp
var noon = new DateTimeOffset(2026, 12, 3, 12, 0, 0, TimeSpan.Zero);
var clock = new FakeTimeProvider(noon);
var wait = WaitUntilDueAsync(clock, noon.AddMinutes(5));

Assert.False(wait.IsCompleted);

clock.Advance(TimeSpan.FromMinutes(5));
await wait;
```

The order matters. We start the wait so the worker schedules its delay, then advance the clock. The timer is due, the worker wakes up and its next call to `GetUtcNow()` reads 12:05. It can retry immediately.

If we'd used a regular `Task.Delay`, the test would still sit there for two real seconds. If we'd used `DateTime.UtcNow`, advancing the fake clock wouldn't change the time the worker compares with `RetryAt`.

I use the same idea in frontend tests. In Vitest, [`vi.useFakeTimers()`](https://vitest.dev/api/vi#vi-usefaketimers) replaces the clock and timers, and `vi.advanceTimersByTime()` moves time forward. In a browser test, [Playwright has `page.clock`](../../bits/playwright-v145-makes-you-a-time-wizard/index.md).

[Join the discussion on LinkedIn](https://lnkd.in/p/eMnTtqrN)
