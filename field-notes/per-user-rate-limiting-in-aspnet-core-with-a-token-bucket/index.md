---
title: Per-user rate limiting in ASP.NET Core with a token bucket
slug: per-user-rate-limiting-in-aspnet-core-with-a-token-bucket
description: Our gateway limits API calls by account after sign-in and by IP address before sign-in. Each token bucket holds 100 tokens and refills at 25 per second.
date: 2026-12-15
tags: ASP.NET, .NET, Rate Limiting, API Security, YARP
---

# Per-user rate limiting in ASP.NET Core with a token bucket

If a colleague runs a script against our API, should I start getting `429 Too Many Requests` when I open the dashboard?

That's what can happen if we rate limit by IP address. At the office, our requests can arrive at the gateway with the same public IP.

## Who shares a token bucket?

In ASP.NET Core, the **partition key** decides which requests share a rate limit. We use the signed-in account's ID. My two browser tabs share a bucket. So does my phone if I sign in with the same account. My colleague gets a separate bucket.

Before sign-in, we fall back to the client IP address. We [configure forwarded headers for trusted proxies](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/proxy-load-balancer#configure-forwarded-headers-middleware) before reading `RemoteIpAddress`.

## How do we configure the limiter in ASP.NET Core?

We register a named policy for the `/api` route on our [YARP gateway](../../blog/integrating-yarp-within-dotnet-aspire/index.md). Here's a simplified version. In our single-tenant app we set `MapInboundClaims` to `false`, so we can read the original `oid` and `sub` claims.

```csharp
using System.Threading.RateLimiting;

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy("api", context =>
    {
        var account = context.User.FindFirst("oid")?.Value
            ?? context.User.FindFirst("sub")?.Value;
        var key = account
            ?? context.Connection.RemoteIpAddress?.ToString()
            ?? "unknown";

        return RateLimitPartition.GetTokenBucketLimiter(
            key,
            _ => new TokenBucketRateLimiterOptions
            {
                TokenLimit = 100,
                TokensPerPeriod = 25,
                ReplenishmentPeriod = TimeSpan.FromSeconds(1),
                QueueLimit = 0
            });
    });
});
```

The order matters. We run `UseAuthentication()` before `UseRateLimiter()` so the account ID is available when the policy picks a bucket. On the [YARP route](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/servers/yarp/rate-limiting), we set `RateLimiterPolicy` to `"api"`.

## How many requests get through?

Say the dashboard makes 12 calls in parallel. Each costs one token, so a full bucket drops from 100 tokens to 88. When the bucket is empty, `QueueLimit = 0` means we reject the request immediately with a `429`. Our rejection handler also sends `Retry-After` when the limiter supplies a delay.

My colleague's script makes 60 calls a second. To illustrate the refill rate, the chart adds 25 tokens at each whole second. Before the six-second mark there are five refills, so **100 + 5 × 25 = 225** of the 360 calls get through. The remaining 135 get a `429`.

![Two bursts of 12 calls both pass. With whole-second refills, a script sending 60 calls a second empties its bucket after 2.5 seconds.](./images/allow-the-burst.png)

## Why did ASP.NET Core let 248 requests through instead?

In two local runs of the policy above, **248 of 360 requests got through**. Both runs sent 60 evenly spaced requests per second through the ASP.NET Core 11 middleware in memory. The first `429` came after about 2.8 seconds.

[`GetTokenBucketLimiter` uses a shared timer](https://learn.microsoft.com/en-us/aspnet/core/performance/rate-limit#token-bucket-limiter). On each tick, [.NET calculates the refill from the elapsed time](https://github.com/dotnet/runtime/blob/v11.0.0/src/libraries/System.Threading.RateLimiting/src/System/Threading/RateLimiting/TokenBucketRateLimiter.cs#L276-L288). Tokens become available between whole seconds. The exact count depends on when requests and timer ticks arrive.

For a quick estimate, subtract the refill rate from the request rate. At 60 calls a second, the bucket loses about 35 tokens a second. That gives us **100 ÷ 35 ≈ 2.86 seconds** before it runs dry.

## What does the limit protect?

Someone using a stolen session still spends the account's tokens. OWASP recommends rate limiting as one way to reduce the risk of [unrestricted resource consumption (API4:2023)](https://owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption/).

But what if each call takes ten seconds? All 248 requests could still be running. That's when I'd look at a [concurrency limiter](../../bits/rate-limiting-in-aspnet/index.md).

Each gateway instance keeps its own buckets in memory. If we scale out to two instances, the same account can get two budgets.

[Join the discussion on LinkedIn](https://www.linkedin.com/posts/tim-deschryver_dotnet-aspnetcore-ratelimiting-activity-7538642451973013506-x3VQ)
