---
title: Preventing lost updates with PostgreSQL xmin and EF Core
slug: every-postgres-row-has-a-version-xmin
description: We use the PostgreSQL system column xmin as an EF Core concurrency token. If someone else saves first, our API returns 409 Conflict and Angular reloads the record.
date: 2026-11-26
modified: 2026-12-13
tags: .NET, Entity Framework, PostgreSQL, Angular, Architecture
---

# Preventing lost updates with PostgreSQL xmin and EF Core

Two people open the same record. Both press Save. Whose change survives?

In our app, the first save wins. Say Ana and Ben both open customer 42 at version 1842. Ana fixes a typo in the company name and saves. Ben adds a suffix to the name in his copy of the form. If we accept his edit as is, the typo is back.

How does the API know that Ben started from an older copy? We send the version along with the customer and have the Angular form send **that same version** back when it saves.

![Ana's save changes xmin from 1842 to 1907. Ben still submits 1842. Our API returns 409 Conflict and his form reloads the record.](./images/two-saves-one-record.png)

## How do we map xmin in EF Core?

PostgreSQL already stores the [ID of the transaction that created the current row version](https://www.postgresql.org/docs/current/ddl-system-columns.html) in `xmin`. Several writes in one transaction can share that ID. We only check whether it still matches.

Our customer has a `uint Version` property. With [Npgsql's EF Core provider](https://www.npgsql.org/efcore/modeling/concurrency.html), this line maps it to `xmin` and makes it a concurrency token. There's no column to add.

```csharp
builder.Property(c => c.Version).HasColumnName("xmin").IsRowVersion();
```

## Why check the version twice?

When we load the customer to process Ben's request, we compare the version he sent with the one we just read. If Ana has already saved, we can reject the request straight away.

But what if Ana saves **after** that comparison and **before** we write Ben's changes?

When we call `SaveChangesAsync`, EF Core includes the original version of the tracked customer in the `WHERE` clause. The simplified SQL looks like this.

```sql
UPDATE customer SET name = @name
WHERE id = @id AND xmin = @version
RETURNING xmin;
```

Ben's update still asks for 1842. Ana's transaction has committed and the row now has 1907, so the update affects zero rows. [EF Core throws a `DbUpdateConcurrencyException`](https://learn.microsoft.com/en-us/ef/core/saving/concurrency).

Our exception handler turns both the early rejection and the failed update into the same HTTP `409 Conflict`. Angular tells Ben that someone else changed the record and reloads it. He has to reapply his edit.

If you use [`ExecuteUpdate`](../../blog/new-in-entity-framework-7-bulk-operations-with-executedelete-and-executeupdate/index.md), you bypass the change tracker. [Include the version in the predicate and check the affected row count yourself](https://learn.microsoft.com/en-us/ef/core/saving/execute-insert-update-delete#concurrency-control-and-rows-affected).

## What if Ana only edits an address?

That was the catch for us. An address lives in a separate table. Updating it leaves the customer's `xmin` untouched.

We make the change through the aggregate root. Saving the address also updates the customer's `updated_at` in the same transaction. If the customer's version check fails, the address change rolls back too.

That gives the form one version for the whole record. It also means Ben can get a conflict even when he and Ana edited different fields.

We could push a notification to Ben as soon as Ana saves. We'd still need the version check because he could press Save before the notification arrives. For us, simultaneous edits are rare enough that the occasional reload is worth it. Nobody has to wait for a colleague to close a form.

[Join the discussion on LinkedIn](https://lnkd.in/p/e65Q8mq4)
