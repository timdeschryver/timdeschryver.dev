---
title: Preventing lost updates with PostgreSQL xmin and EF Core
slug: every-postgres-row-has-a-version-xmin
description: We use the PostgreSQL system column xmin as an EF Core concurrency token. If someone else saves first, our API returns 409 Conflict and Angular reloads the record.
date: 2026-11-26
modified: 2026-12-15
tags: .NET, Entity Framework, PostgreSQL, Angular, Architecture
---

# Preventing lost updates with PostgreSQL xmin and EF Core

![Ana's save changes xmin from 1842 to 1907. Ben still submits 1842. Our API returns 409 Conflict and his form reloads the record.](./images/two-saves-one-record.png)

Two people open the same record. Both press Save. Whose change survives?

In our app, the first save wins. The second gets a `409 Conflict` instead of silently overwriting someone else's work.

- Send PostgreSQL's built-in `xmin` with the record as a concurrency token.
- Have the form send that same token back when it saves.
- Save only if the token still matches.

## How do we map xmin in EF Core?

PostgreSQL already stores the [ID of the transaction that created the current row version](https://www.postgresql.org/docs/current/ddl-system-columns.html) in `xmin`. Several writes in one transaction can share that ID. We only check whether it still matches.

Our customer has a `uint Version` property. With [Npgsql's EF Core provider](https://www.npgsql.org/efcore/modeling/concurrency.html), this line maps it to `xmin` and makes it a concurrency token. There's no column to add.

```csharp
builder.Property(c => c.Version).HasColumnName("xmin").IsRowVersion();
```

## Why check the version twice?

We check the version before writing to reject stale forms early. Entity Framework Core checks it again in the `UPDATE` statement when we call `SaveChangesAsync`.

```sql
UPDATE customer SET name = @name
WHERE id = @id AND xmin = @version
RETURNING xmin;
```

If another save slips in between the two checks, the `UPDATE` affects zero rows and [EF Core throws a `DbUpdateConcurrencyException`](https://learn.microsoft.com/en-us/ef/core/saving/concurrency). A shared exception handler turns both cases into the same `409` response. Angular tells the user that someone else changed the record and reloads it.

If you use [`ExecuteUpdate`](../../blog/new-in-entity-framework-7-bulk-operations-with-executedelete-and-executeupdate/index.md), you bypass the change tracker. [Include the version in the predicate and check the affected row count yourself](https://learn.microsoft.com/en-us/ef/core/saving/execute-insert-update-delete#concurrency-control-and-rows-affected).

## What happens when we edit an address?

The catch is that `xmin` only changes when its own row is updated. Editing an address doesn't change the parent row's `xmin`.

We make the change through the aggregate root, so saving the address and updating the customer's `updated_at` happen in the same transaction. If the root's version no longer matches, the whole save rolls back.

That gives us one version for the whole record, without adding a version column or holding a lock while someone edits.

How does your app handle two people saving the same record?

[Join the discussion on LinkedIn](https://lnkd.in/p/e65Q8mq4)
