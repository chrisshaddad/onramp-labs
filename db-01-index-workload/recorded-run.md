# db-01-index-workload: recorded run

Recorded 2026-12-24 05:45 UTC on PostgreSQL 18.6.

## Reset

`05:45:52 UTC`  `/labs/db-01-index-workload/scripts/reset.sh`

```
psql:/labs/db-01-index-workload/scripts/drop-lab-indexes.sql:12: NOTICE:  dropped idx_orders_org_customer_created
Running 20 s of app traffic...
number of transactions actually processed: 2582
tps = 128.552585 (without initial connection time)
db-01 ready: indexes on orders are orders_pkey and idx_orders_org_created.
```

## 1. Top statements

`05:46:12 UTC`  `/labs/db-01-index-workload/steps/01-top-statements.sql`

```
SELECT coalesce(substring(query from '/\* page: ([^*]*) \*/'), '') AS page,
       calls, round(total_exec_time) AS total_ms,
       round(mean_exec_time::numeric, 1) AS avg_ms,
       regexp_replace(query, ' /\*[^*]*\*/', '') AS query
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;
      page      | calls | total_ms | avg_ms |                                   query                                   
----------------+-------+----------+--------+---------------------------------------------------------------------------
 customer       |   821 |    57789 |   70.4 | SELECT order_id, created_at, total FROM orders                           +
                |       |          |        | WHERE org_id = $1 AND customer_id = $2                                   +
                |       |          |        | ORDER BY created_at DESC LIMIT $3
 dashboard      |   218 |    18092 |   83.0 | SELECT count(*) FROM orders WHERE org_id = $1 AND status = $2
 finance export |     5 |     2859 |  571.9 | SELECT org_id, date_trunc($1, created_at) AS month, sum(total) AS revenue+
                |       |          |        | FROM orders                                                              +
                |       |          |        | WHERE created_at >= now() - interval $2                                  +
                |       |          |        | GROUP BY org_id, month                                                   +
                |       |          |        | ORDER BY org_id, month
 every page     |  2577 |      311 |    0.1 | SELECT org_id AS org FROM users WHERE id = $1
 login          |   485 |      109 |    0.2 | SELECT id, org_id FROM users WHERE lower(email) = lower($1)
 orders         |  1053 |       42 |    0.0 | SELECT order_id, total FROM orders                                       +
                |       |          |        | WHERE org_id = $1                                                        +
                |       |          |        | ORDER BY created_at DESC LIMIT $2
                |     1 |        0 |    0.0 | SELECT pg_stat_statements_reset()
(7 rows)
```

## 2. EXPLAIN the top statement

`05:46:12 UTC`  `/labs/db-01-index-workload/steps/02-explain-top.sql`

```
EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, created_at, total FROM orders
WHERE org_id = 'acme' AND customer_id = 4242
ORDER BY created_at DESC LIMIT 10;
                                                      QUERY PLAN                                                      
----------------------------------------------------------------------------------------------------------------------
 Limit  (cost=48802.04..48802.05 rows=4 width=22) (actual time=129.429..129.432 rows=8.00 loops=1)
   Buffers: shared hit=16016 read=2789
   ->  Sort  (cost=48802.04..48802.05 rows=4 width=22) (actual time=129.427..129.429 rows=8.00 loops=1)
         Sort Key: created_at DESC
         Sort Method: quicksort  Memory: 25kB
         Buffers: shared hit=16016 read=2789
         ->  Seq Scan on orders  (cost=0.00..48802.00 rows=4 width=22) (actual time=8.685..129.394 rows=8.00 loops=1)
               Filter: ((org_id = 'acme'::text) AND (customer_id = 4242))
               Rows Removed by Filter: 1999992
               Buffers: shared hit=16013 read=2789
 Planning:
   Buffers: shared hit=121 read=14
 Planning Time: 0.334 ms
 Execution Time: 129.455 ms
(14 rows)
```

## 2b. Same SQL, small tenant (optional)

`05:46:13 UTC`  `/labs/db-01-index-workload/steps/02b-explain-small-tenant.sql`

```
EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, created_at, total FROM orders
WHERE org_id = 'org-045' AND customer_id = 80641
ORDER BY created_at DESC LIMIT 10;
                                                                      QUERY PLAN                                                                      
------------------------------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=12807.25..12807.26 rows=1 width=22) (actual time=20.988..20.990 rows=6.00 loops=1)
   Buffers: shared hit=4205 read=919
   ->  Sort  (cost=12807.25..12807.26 rows=1 width=22) (actual time=20.987..20.988 rows=6.00 loops=1)
         Sort Key: created_at DESC
         Sort Method: quicksort  Memory: 25kB
         Buffers: shared hit=4205 read=919
         ->  Bitmap Heap Scan on orders  (cost=145.53..12807.24 rows=1 width=22) (actual time=8.477..20.952 rows=6.00 loops=1)
               Recheck Cond: (org_id = 'org-045'::text)
               Filter: (customer_id = 80641)
               Rows Removed by Filter: 5938
               Heap Blocks: exact=5093
               Buffers: shared hit=4202 read=919
               ->  Bitmap Index Scan on idx_orders_org_created  (cost=0.00..145.53 rows=6014 width=0) (actual time=1.041..1.041 rows=5944.00 loops=1)
                     Index Cond: (org_id = 'org-045'::text)
                     Index Searches: 1
                     Buffers: shared hit=2 read=26
 Planning:
   Buffers: shared hit=135
 Planning Time: 0.390 ms
 Execution Time: 21.051 ms
(20 rows)
```

## 3. Insert batch, baseline

`05:46:13 UTC`  `/labs/db-01-index-workload/steps/03-insert-batch.sql`

```
Timing is on.
BEGIN;
BEGIN
Time: 0.201 ms
INSERT INTO orders (org_id, customer_id, status, created_at, total)
SELECT u.org_id, u.id, 'open', now(), 42.00
FROM generate_series(1, 100000) g
JOIN users u ON u.id = (g * 7919) % 200000 + 1;
INSERT 0 100000
Time: 366.885 ms
ROLLBACK;
ROLLBACK
Time: 0.171 ms
Timing is off.
VACUUM orders;
VACUUM
```

## 4. Pick one index: A, B, C or D

`05:46:13 UTC`  `/labs/db-01-index-workload/steps/04-choose-index.sql`

```

Which ONE index would you add for the top statement? Pick A, B, C or D before you go on.

  A  CREATE INDEX ... ON orders (customer_id);
  B  CREATE INDEX ... ON orders (org_id, customer_id, created_at);
  C  CREATE INDEX ... ON orders (status);
  D  CREATE INDEX ... ON orders (org_id, status);
```

## 5. Create option B

`05:46:13 UTC`  `/labs/db-01-index-workload/steps/05b-index-org-customer-created.sql`

```
Timing is on.
CREATE INDEX CONCURRENTLY idx_orders_org_customer_created ON orders (org_id, customer_id, created_at);
CREATE INDEX
Time: 2262.336 ms (00:02.262)
Timing is off.
                                                     List of indexes
 Schema |              Name               | Type  |  Owner   | Table  | Persistence | Access method | Size  | Description 
--------+---------------------------------+-------+----------+--------+-------------+---------------+-------+-------------
 public | idx_orders_org_customer_created | index | postgres | orders | permanent   | btree         | 77 MB | 
(1 row)
```

## 6. EXPLAIN again

`05:46:15 UTC`  `/labs/db-01-index-workload/steps/02-explain-top.sql`

```
EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, created_at, total FROM orders
WHERE org_id = 'acme' AND customer_id = 4242
ORDER BY created_at DESC LIMIT 10;
                                                                         QUERY PLAN                                                                         
------------------------------------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=0.43..20.34 rows=4 width=22) (actual time=0.041..0.075 rows=8.00 loops=1)
   Buffers: shared hit=8 read=6
   ->  Index Scan Backward using idx_orders_org_customer_created on orders  (cost=0.43..20.34 rows=4 width=22) (actual time=0.040..0.074 rows=8.00 loops=1)
         Index Cond: ((org_id = 'acme'::text) AND (customer_id = 4242))
         Index Searches: 1
         Buffers: shared hit=8 read=6
 Planning:
   Buffers: shared hit=151 read=2
 Planning Time: 0.338 ms
 Execution Time: 0.096 ms
(10 rows)
```

## 7. Insert batch, with index B

`05:46:15 UTC`  `/labs/db-01-index-workload/steps/03-insert-batch.sql`

```
Timing is on.
BEGIN;
BEGIN
Time: 0.124 ms
INSERT INTO orders (org_id, customer_id, status, created_at, total)
SELECT u.org_id, u.id, 'open', now(), 42.00
FROM generate_series(1, 100000) g
JOIN users u ON u.id = (g * 7919) % 200000 + 1;
INSERT 0 100000
Time: 668.393 ms
ROLLBACK;
ROLLBACK
Time: 0.155 ms
Timing is off.
VACUUM orders;
VACUUM
```

## 8. Re-run the workload (optional)

`05:46:16 UTC`  `/labs/db-01-index-workload/scripts/workload.sh`

```
number of transactions actually processed: 8709
tps = 428.836357 (without initial connection time)
```

## 8. Top statements again

`05:46:37 UTC`  `/labs/db-01-index-workload/steps/01-top-statements.sql`

```
SELECT coalesce(substring(query from '/\* page: ([^*]*) \*/'), '') AS page,
       calls, round(total_exec_time) AS total_ms,
       round(mean_exec_time::numeric, 1) AS avg_ms,
       regexp_replace(query, ' /\*[^*]*\*/', '') AS query
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;
      page      | calls | total_ms | avg_ms |                                   query                                   
----------------+-------+----------+--------+---------------------------------------------------------------------------
 dashboard      |   720 |    60196 |   83.6 | SELECT count(*) FROM orders WHERE org_id = $1 AND status = $2
 finance export |    24 |    17262 |  719.3 | SELECT org_id, date_trunc($1, created_at) AS month, sum(total) AS revenue+
                |       |          |        | FROM orders                                                              +
                |       |          |        | WHERE created_at >= now() - interval $2                                  +
                |       |          |        | GROUP BY org_id, month                                                   +
                |       |          |        | ORDER BY org_id, month
 login          |  1750 |      185 |    0.1 | SELECT id, org_id FROM users WHERE lower(email) = lower($1)
 every page     |  8685 |      171 |    0.0 | SELECT org_id AS org FROM users WHERE id = $1
 orders         |  3596 |      122 |    0.0 | SELECT order_id, total FROM orders                                       +
                |       |          |        | WHERE org_id = $1                                                        +
                |       |          |        | ORDER BY created_at DESC LIMIT $2
 customer       |  2619 |      120 |    0.0 | SELECT order_id, created_at, total FROM orders                           +
                |       |          |        | WHERE org_id = $1 AND customer_id = $2                                   +
                |       |          |        | ORDER BY created_at DESC LIMIT $3
                |     1 |        0 |    0.1 | SELECT pg_stat_statements_reset()
(7 rows)
```

