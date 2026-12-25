---
id: transaction-isolation
title: PostgreSQL Transaction Isolation
description: Follow two sessions as they read and update the same account balance.
language: en
category: engineering
level: Advanced
tags: [PostgreSQL, transactions, SQL]
createdAt: 2026-12-25
updatedAt: 2026-12-25
---

## Two queries, one report

Imagine a report that prints a total on its first page and a breakdown on its second. Both queries run in the same transaction. While the report is being generated, a payment arrives. Can the numbers disagree?

In PostgreSQL, the default **Read Committed** isolation level gives each statement its own snapshot. A transaction that commits between the two queries can change the second result.

## Set up a small example

Use an empty scratch database. Create one account with a balance of 100 and open two sessions connected to that database.

```sql
CREATE TABLE accounts (
    id integer PRIMARY KEY,
    balance integer NOT NULL
);
INSERT INTO accounts VALUES (1, 100);
```

In session A, begin a transaction and read the balance. Leave the transaction open.

```sql
BEGIN ISOLATION LEVEL READ COMMITTED;
SELECT balance FROM accounts WHERE id = 1;
```

In session B, record a payment and commit it.

```sql
BEGIN;
UPDATE accounts SET balance = balance + 20 WHERE id = 1;
COMMIT;
```

Back in A, read the balance again.

```sql
SELECT balance FROM accounts WHERE id = 1;
COMMIT;
```

## Change the snapshot

Run the same sequence again, this time starting A with `BEGIN ISOLATION LEVEL REPEATABLE READ;`. Leave the first payment in place. The second payment brings the actual balance to 140.

| Run             | First read in A | Second read in A | After both commits |
| --------------- | --------------: | ---------------: | -----------------: |
| Read Committed  |             100 |              120 |                120 |
| Repeatable Read |             120 |              120 |                140 |

A’s first query establishes the snapshot for the second run. The report remains consistent even while the balance changes elsewhere.

## A practical choice

For a read-only report, first see whether one query can return both the total and the details. A window function can often do both. If the report requires multiple queries, a short read-only Repeatable Read transaction can keep them consistent.

> Keep the transaction on the same connection. Sending the second query to another pooled connection loses the snapshot.

## Check your understanding

What happens if session B commits after A runs `BEGIN`, but before A issues its first query? Try moving that one step. In this example the first query sees the payment under both isolation levels.
