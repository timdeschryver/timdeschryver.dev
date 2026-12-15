---
title: Testing Task.Delay in a .NET background worker with FakeTimeProvider
slug: testing-task-delay-in-a-dotnet-background-worker-with-faketimeprovider
description: Our background worker polls every two seconds. By passing the same TimeProvider to GetUtcNow and Task.Delay, a test can move straight to the next retry.
date: 2026-12-03
modified: 2026-12-15
tags: .NET, Testing, C#, Vitest
---

# Testing Task.Delay in a .NET background worker with FakeTimeProvider

![One call to Advance moves the test clock from 12:00 to 12:05. The worker wakes up and sees that the retry is due.](./images/move-the-clock.png)

A retry due in five minutes shouldn't take five minutes (or hours!) to test.

- Since .NET 8, `TimeProvider` gives us one abstraction for reading the time, creating delays and working with timers.
- In production, we register `TimeProvider.System` to use the real clock.
- In tests, we pass a `FakeTimeProvider` that only moves when we tell it to.

## Give both operations the same clock

In our .NET app, a background worker retries a failed run at its `RetryAt` time. It checks `clock.GetUtcNow()` to see whether a run is due, and sleeps for two seconds between polls.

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

We use [`FakeTimeProvider`](https://learn.microsoft.com/en-us/dotnet/core/extensions/timeprovider-testing) from the `Microsoft.Extensions.TimeProvider.Testing` package (namespace `Microsoft.Extensions.Time.Testing`).

Say the run is due at 12:05 and the test clock is at 12:00.

```csharp
var noon = new DateTimeOffset(2026, 12, 3, 12, 0, 0, TimeSpan.Zero);
var clock = new FakeTimeProvider(noon);
var wait = WaitUntilDueAsync(clock, noon.AddMinutes(5));

Assert.False(wait.IsCompleted);

clock.Advance(TimeSpan.FromMinutes(5));
await wait;
```

One `clock.Advance(TimeSpan.FromMinutes(5))` fires the timers that are due. The worker wakes up, sees that the run is due, and retries it. No real minutes need to pass.

The catch is that every read of the time and every sleep has to use the injected clock. Mixing it with `DateTime.UtcNow` or a regular `Task.Delay` defeats the purpose.

I use the same idea in frontend tests. In Vitest, [`vi.useFakeTimers()`](https://vitest.dev/api/vi#vi-usefaketimers) replaces the clock and timers, and `vi.advanceTimersByTime()` moves time forward. In a browser test, [Playwright has `page.clock`](../../bits/playwright-v145-makes-you-a-time-wizard/index.md).

How do your tests deal with time? Do you sleep, poll, or move the clock?

[Join the discussion on LinkedIn](https://lnkd.in/p/eMnTtqrN)
