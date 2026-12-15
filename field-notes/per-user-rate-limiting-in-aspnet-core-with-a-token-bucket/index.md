---
title: Per-user rate limiting in ASP.NET Core with a token bucket
slug: per-user-rate-limiting-in-aspnet-core-with-a-token-bucket
description: Our gateway limits API calls by account after sign-in and by IP address before sign-in. Each token bucket holds 100 tokens and refills at 25 per second.
date: 2026-12-15
tags: ASP.NET, .NET, Rate Limiting, API Security, YARP
---

# Per-user rate limiting in ASP.NET Core with a token bucket

![Two bursts of 12 calls both pass. With whole-second refills, a script sending 60 calls a second empties its bucket after 2.5 seconds.](./images/allow-the-burst.png)

A page load fires a burst of API calls. A runaway script fires them forever.

One rate limit has to tell the two apart.

In our app, we use ASP.NET Core's built-in token bucket limiter at the [gateway](../../blog/integrating-yarp-within-dotnet-aspire/index.md).

- Before sign-in, we limit by IP address.
- After sign-in, we limit by account.

Two browser tabs share a budget, while two colleagues behind the same office IP each get their own.

It's also a security control. Even a stolen session is bound by the account's limit, helping mitigate [OWASP API4:2023 Unrestricted Resource Consumption](https://owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption/).

## How do we configure the token bucket in ASP.NET Core?

The **partition key** decides who shares a bucket. We run `UseAuthentication()` before `UseRateLimiter()` so we can use the signed-in account's ID. In our single-tenant app, `MapInboundClaims` is `false`, so we can read the original `oid` and `sub` claims.

Here's a simplified version of the policy we apply to the [YARP route](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/servers/yarp/rate-limiting) for `/api`.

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

On the route, we set `RateLimiterPolicy` to `"api"`. Behind a proxy, we [configure forwarded headers for trusted proxies](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/proxy-load-balancer#configure-forwarded-headers-middleware) before reading `RemoteIpAddress`.

With `QueueLimit = 0`, an empty bucket means an immediate `429 Too Many Requests`. Our rejection handler includes `Retry-After` when the limiter supplies a delay.

## Why did 248 requests get through in the test?

The graphic shows a simplified refill every whole second. A page load spends 12 of the 100 tokens. The next refill brings the bucket back to 100. At 60 calls a second, the script spends the initial 100 tokens plus five refills before the six-second mark. That's **225 of 360 requests**.

In two local runs with ASP.NET Core 11, **248 of 360 requests** got through. The first `429` came after about 2.8 seconds. [`GetTokenBucketLimiter` uses a shared timer](https://learn.microsoft.com/en-us/aspnet/core/performance/rate-limit#token-bucket-limiter) and [.NET calculates the refill from the elapsed time](https://github.com/dotnet/runtime/blob/v11.0.0/src/libraries/System.Threading.RateLimiting/src/System/Threading/RateLimiting/TokenBucketRateLimiter.cs#L276-L288). Tokens become available between whole seconds, so the exact count depends on timing.

Each gateway instance keeps its own buckets in memory. And a rate limit only controls how often work starts. To cap the number of requests in flight, use a [concurrency limiter](../../bits/rate-limiting-in-aspnet/index.md).

How do you rate limit your APIs, token bucket, sliding window, or nothing until it hurts?

[Join the discussion on LinkedIn](https://www.linkedin.com/posts/tim-deschryver_dotnet-aspnetcore-ratelimiting-activity-7538642451973013506-x3VQ)
