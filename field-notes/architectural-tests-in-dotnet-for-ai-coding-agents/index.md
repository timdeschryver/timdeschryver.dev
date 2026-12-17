---
title: Giving my AI agent feedback with architectural tests in .NET
slug: architectural-tests-in-dotnet-for-ai-coding-agents
description: An unused IEmailSender slips past the integration tests. A small architectural test in C# tells my AI agent which class broke the rule before it commits the changes.
date: 2026-12-17
tags: .NET, Testing, AI, C#, TUnit
---

# Giving my AI agent feedback with architectural tests in .NET

![Only EmailWorker may take an IEmailSender in its constructor. The architectural test flags PlaceOrderHandler even though the integration tests pass.](./images/architecture-tests.png)

I don't want to remind my AI agent about our coding conventions in every prompt or leave the same comment on every PR.

And that's assuming I even spot it during the review.

That's why I like architectural tests. Before I add another convention to [`AGENTS.md` or a skill](../../blog/keep-agentic-ai-simple-a-practical-workflow-for-software-development/index.md), I ask myself if I can write a deterministic test for it.

- Naming convention tests
- Namespace and folder structure tests
- Dependency tests

Back when we still wrote the code ourselves, we documented our conventions too. We didn't always read them either. 😉

## An unused constructor parameter

In this example, `PlaceOrderHandler` saves an order and adds a confirmation email to the outbox in the same transaction. If the transaction rolls back, there's no email to send. Once it commits, `EmailWorker` picks up the email and sends it.

We've agreed that **only `EmailWorker` can inject `IEmailSender`**.

Now imagine my agent adds this constructor to `PlaceOrderHandler`.

```csharp
public PlaceOrderHandler(IEmailSender sender) { }
```

The integration tests still pass. Why wouldn't they? The handler doesn't even use the sender.

## Testing the convention with TUnit

I use reflection to go over the [constructors](https://learn.microsoft.com/en-us/dotnet/api/system.reflection.typeinfo.declaredconstructors) of all the types in the `Orders` assembly and keep the ones that take an `IEmailSender`.

```csharp
using Orders;

public sealed class ArchitectureTests
{
    [Test]
    public async Task Only_the_email_worker_can_inject_the_email_sender()
    {
        var consumers = typeof(PlaceOrderHandler).Assembly
            .DefinedTypes
            .Where(t => t.DeclaredConstructors
                .SelectMany(c => c.GetParameters())
                .Any(p => p.ParameterType == typeof(IEmailSender)))
            .Select(t => t.AsType()).ToArray();

        var worker = typeof(EmailWorker);
        await Assert.That(consumers).Contains(worker);
        var violations = consumers.Where(t => t != worker);
        await Assert.That(violations).IsEmpty();
    }
}
```

I use two [TUnit assertions](https://tunit.dev/docs/assertions/collections/) here. The first one makes sure I found `EmailWorker`. If I accidentally scanned the wrong assembly and found no consumers, `IsEmpty()` on its own would happily pass.

Then I take `EmailWorker` out of the list and check that the list is empty. What I like about `IsEmpty()` is that when it fails, TUnit tells me exactly who's left.

```text
Expected to be empty
but collection contains items: [Orders.PlaceOrderHandler]
```

My agent can now remove the unused constructor, update the call site and rerun the tests before it commits the changes.

The next time we add a handler to the assembly, the test already covers it. That short feedback loop keeps us all aligned.

So what do I put in `AGENTS.md`? The command to run the tests.

## Try it yourself

[Download the .NET 11 example](/field-notes/architectural-tests-in-dotnet-for-ai-coding-agents/architecture-tests.zip) and run these commands from the extracted folder. The first run reproduces the failure. The second runs the same tests with the unused dependency removed.

```sh
dotnet test --project Tests/Tests.csproj -c InjectOnly
dotnet test --project Tests/Tests.csproj
```

For more examples, I've also written about [testing architectural rules with ArchUnitNET](../../bits/automatically-verify-that-team-rules-are-met-using-architectural-tests/index.md).
