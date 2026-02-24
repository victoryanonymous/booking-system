# Problem 5 – Performance Optimization (10 Marks)

This document explains **database indexing**, **caching strategy**, and **cache invalidation** for optimizing the **Partner Availability APIs** in the slot booking system.

---

## 1. Database Indexing

### What is Database Indexing?

**Database indexing** is a technique that speeds up data retrieval by maintaining a separate, ordered structure (the index) that the database can search instead of scanning every row in a table.

| Scenario            | Behaviour                     | Time complexity |
|---------------------|-------------------------------|-----------------|
| **Without index**   | Full table scan (sequential)  | O(n)            |
| **With index**      | Index lookup (e.g. B-tree)    | O(log n)        |

For **partner availability APIs**, we frequently:

- Filter partners by **city**
- Look up **bookings** by `partner_id`, `booking_date`, and slot (`slot_start`, `slot_end`)

Without indexes, these queries would scan entire tables as data grows; with the right indexes, the database can jump to the relevant rows quickly.

### Indexes Implemented (Schema-Aligned)

The following indexes are defined in `schema.sql` and are used by the partner availability and booking logic.

#### 1. Index on `partners(city)` – city lookup

```sql
CREATE INDEX idx_partner_city ON partners(city);
```

**Purpose:** Speeds up “find partners in this city” used when assigning a partner for a given city and date/slot.

**Example query that uses this index:**

```sql
SELECT p.id, COUNT(b.id) workload
FROM partners p
LEFT JOIN bookings b ON p.id = b.partner_id AND b.status IN ('PENDING','CONFIRMED')
WHERE p.city = $1
  AND p.id NOT IN (...)
GROUP BY p.id
ORDER BY workload ASC
LIMIT 1;
```

The `WHERE p.city = $1` is satisfied efficiently using `idx_partner_city`.

#### 2. Composite index on `bookings(partner_id, booking_date, slot_start, slot_end)`

```sql
CREATE INDEX idx_booking_partner_slot ON bookings(partner_id, booking_date, slot_start, slot_end);
```

**Purpose:** Supports:

- Checking if a **specific partner** has a **booking on a given date and slot** (availability check).
- Enforcing the **UNIQUE(partner_id, booking_date, slot_start, slot_end)** constraint without extra lookups.

**Example queries that benefit:**

- **Availability / overlap check (assignPartner):**

```sql
SELECT partner_id FROM bookings
WHERE booking_date = $2 AND slot_start = $3 AND slot_end = $4;
```

- **Booking creation (slot already taken):**

```sql
SELECT id FROM bookings
WHERE partner_id = $1 AND booking_date = $2 AND slot_start = $3 AND slot_end = $4
FOR UPDATE;
```

The composite index allows the database to find matching rows by `partner_id`, then `booking_date`, then slot, without scanning the whole `bookings` table.

### How to Test That Indexes Are Used

Use `EXPLAIN (ANALYZE, BUFFERS)` on the real queries (with sample parameters). You want to see **Index Scan** or **Index Only Scan**, not **Seq Scan** on large tables.

**Example – check index usage for partner-by-city and bookings:**

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT p.id, COUNT(b.id) workload
FROM partners p
LEFT JOIN bookings b ON p.id = b.partner_id AND b.status IN ('PENDING','CONFIRMED')
WHERE p.city = 'Hyderabad'
  AND p.id NOT IN (
      SELECT partner_id FROM bookings
      WHERE booking_date = '2026-02-26' AND slot_start = '10:00' AND slot_end = '11:00'
  )
GROUP BY p.id
ORDER BY workload ASC
LIMIT 1;
```

**Example – check index usage for booking lookup:**

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id FROM bookings
WHERE partner_id = 'some-uuid-here'
  AND booking_date = '2026-02-26'
  AND slot_start = '10:00' AND slot_end = '11:00'
FOR UPDATE;
```

**What to look for:**

- **Seq Scan on partners/bookings** → table is small or index not used; for large tables, we want index usage.
- **Index Scan using idx_partner_city** / **idx_booking_partner_slot** → indexes are being used.

A small test script that runs these EXPLAIN statements is provided in **Section 5** below.

---

## 2. Caching Strategy

### Why Cache for Partner Availability?

Partner availability is often read many times for the same **city**, **date**, and **time slot**. Repeating the same heavy query (partners in city, join with bookings, exclude busy partners, order by workload) on every request increases database load and latency. A **caching layer** stores the result of such a query in memory so that repeated requests can be served without hitting the database.

### What is Caching?

**Caching** means keeping a copy of frequently accessed data in a fast store (e.g. **Redis**) and returning that copy when the same request (or same key) is made again.

- **Without cache:** Every availability request → Database → Response.
- **With cache:** First request → Database → Store in cache → Response; later same request → Cache → Response (no DB hit).

This reduces database load and improves response time for the partner availability API.

### Recommended Caching Strategy for Partner Availability API

1. **Cache key:** Encode the inputs that define the result:
   - `availability:{city}:{date}:{slot_start}:{slot_end}`
   - Example: `availability:Hyderabad:2026-02-26:10:00:11:00`

2. **Cache value:** Store the **assignPartner** result (e.g. partner id and any metadata you return), serialized (e.g. JSON).

3. **TTL (Time-To-Live):** Set a short TTL (e.g. **60–300 seconds**) so that even without explicit invalidation, stale data does not persist too long.

4. **When to read:** On an availability/assign-partner request, compute the cache key and try the cache first; on **cache miss**, run the database query, then **set** the key in cache with the chosen TTL.

**Example (conceptual – requires Redis client):**

```javascript
const redis = require('./redis');  // your Redis client
const { assignPartner } = require('./partner');

async function getPartnerAvailability(city, date, slotStart, slotEnd) {
    const cacheKey = `availability:${city}:${date}:${slotStart}:${slotEnd}`;

    const cached = await redis.get(cacheKey);
    if (cached) {
        return JSON.parse(cached);  // cache hit
    }

    const result = await assignPartner(city, date, slotStart, slotEnd);
    if (result) {
        await redis.setEx(cacheKey, 300, JSON.stringify(result));  // 5 min TTL
    }
    return result;
}
```

### How to Test Caching

1. Call the availability API twice with the same parameters.
2. First call: **cache miss** (log or metric), response from DB.
3. Second call: **cache hit** (log or metric), response from cache (faster, no DB query).
4. Optionally inspect Redis: `redis-cli KEYS availability:*` to see keys, and `GET availability:Hyderabad:2026-02-26:10:00:11:00` to see stored value.

---

## 3. Cache Invalidation

### What is Cache Invalidation?

**Cache invalidation** is the process of removing or updating cached data when the underlying data changes, so that the next request does not get **stale** (outdated) results.

For partner availability, the cached result depends on:

- Which partners exist and are active.
- Which **bookings** exist for that city/date/slot.

So whenever a **booking is created**, **cancelled**, or **updated** for a given city/date/slot, the corresponding availability cache entry must be invalidated.

### When to Invalidate

| Event                 | Action |
|-----------------------|--------|
| **New booking**       | Invalidate availability for that `(city, date, slot_start, slot_end)`. |
| **Booking cancelled** | Same – partner becomes available again for that slot. |
| **Booking status change** (e.g. CONFIRMED → CANCELLED) | Invalidate that slot’s availability. |

If the cache key is `availability:{city}:{date}:{slot_start}:{slot_end}`, then **delete** that key when any booking is created or cancelled for that same (city, date, slot).

### Example: Invalidation on Create and Cancel

**After creating a booking** (in `createBooking` or the route that calls it):

```javascript
// After successful INSERT into bookings
const cacheKey = `availability:${city}:${date}:${slotStart}:${slotEnd}`;
await redis.del(cacheKey);
```

**After cancelling a booking** (in cancellation flow, once you know city, date, slot):

```javascript
// After updating booking status to CANCELLED
const cacheKey = `availability:${city}:${date}:${slotStart}:${slotEnd}`;
await redis.del(cacheKey);
```

You need to pass `(city, date, slot_start, slot_end)` into these flows (e.g. from the booking record or request) so the correct key is invalidated.

### How to Test Cache Invalidation

1. Call availability for `(city, date, slot)` → **cache miss** → result A.
2. Call again → **cache hit** → same result A.
3. **Create a booking** for that city/date/slot (or cancel an existing one).
4. Call availability again for the same `(city, date, slot)` → should be **cache miss** (key was deleted), and the result should reflect the new booking (e.g. different partner or no partner).

This confirms that cache invalidation keeps availability in sync with the database.

---

## 4. Summary

| Optimization        | Benefit |
|---------------------|--------|
| **Database indexing** | Faster partner-by-city and booking-by-partner-date-slot queries; supports UNIQUE and FOR UPDATE efficiently. |
| **Caching strategy**  | Fewer DB hits for repeated availability requests; lower latency and load. |
| **Cache invalidation** | Ensures availability responses stay correct after bookings are created or cancelled. |

Together, these make the Partner Availability API faster, more scalable, and safe to use in production.

---
