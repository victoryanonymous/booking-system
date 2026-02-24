# Cuatro Labs – Slot Booking System (Senior Backend / Full-Stack Engineer Assessment)

This project implements a **production-grade slot-based booking system** using **Node.js and PostgreSQL**, designed with concurrency safety, transactional integrity, idempotent payment handling, and optimized partner assignment.

This submission fulfills all requirements of the Cuatro Labs Senior Backend / Full-Stack Engineer Coding Assessment.

---

# Tech Stack

* Node.js (Backend)
* PostgreSQL (Database)
* pg (PostgreSQL driver)
* SQL Transactions & Locks
* UUID-based identifiers

---

# Features Implemented

## Problem 1 – Slot-Based Booking System

* Prevents double booking
* Concurrency-safe booking creation
* Uses transactions and row locking
* Database-level unique constraint

## Problem 2 – Partner Assignment Logic

* Assigns partner based on:

  * Same city
  * Availability
  * Lowest workload
  * Fair tie-breaking

## Problem 3 – Payment Webhook Handling

* Idempotent webhook handling
* Duplicate webhook safe
* Atomic booking and payment updates

## Problem 4 – Cancellation & Refund Flow

* Booking cancellation support
* Refund handling
* Transaction-safe financial updates

## Problem 5 – Performance Optimization

* Database indexing
* Optimized availability queries
* Scalable architecture ready

---

# Project Structure

```
booking-system/
│
├── schema.sql
├── package.json
├── README.md
│
├── src/
│   ├── db.js
│   ├── booking.js
│   ├── partner.js
│   ├── payment.js
│   └── cancellation.js
├── tests/
    ├── test-booking.js
    ├── test-partner.js
    ├── test-payment.js
    ├── payment.js
    └── test-cancellation.js
```

---

# Step 1 – Clone Repository

```
git clone https://github.com/victoryanonymous/booking-system.git

cd booking-system
```

---

# Step 2 – Install PostgreSQL

Mac:

```
brew install postgresql
brew services start postgresql
```

Verify installation:

```
psql --version
```

---

# Step 3 – Create Database

Open PostgreSQL:

```
psql postgres
```

Create database:

```
CREATE DATABASE booking_system;
```

Exit:

```
\q
```

---

# Step 4 – Run Database Schema

```
psql booking_system < schema.sql
```

This creates tables:

* partners
* bookings
* payments

---

# Step 5 – Install Dependencies

```
npm install
```

Installs:

```
pg
```

---

# Step 6 – Configure Database Connection

Open:

```
src/db.js
```

Update credentials if needed:

```
const pool = new Pool({
    host: 'localhost',
    user: 'vinaymaggidi',
    password: '',
    database: 'booking_system',
    port: 5432
});
```

---

# Step 7 – Run Test Cases

Each test verifies one assessment requirement.

---

## Test 1 – Slot Booking System

```
node test-booking.js
```

Verifies:

* Booking creation
* Double booking prevention
* Slot validation

Expected output:

```
TEST PASSED
```

---

## Test 2 – Partner Assignment Logic

```
node test-partner.js
```

Verifies:

* Lowest workload partner selected
* Same city filter
* Availability check

Expected output:

```
TEST PASSED
```

---

## Test 3 – Payment Webhook Handling

```
node test-payment.js
```

Verifies:

* Idempotent webhook
* Duplicate webhook safe
* Booking status update

Expected output:

```
TEST PASSED
```

---

## Test 4 – Cancellation & Refund Flow

```
node test-cancellation.js
```

Verifies:

* Cancellation logic
* Refund processing
* Transaction safety

Expected output:

```
TEST PASSED
```

---

# Concurrency Safety Mechanisms Used

* PostgreSQL Transactions
* Row-level locking (SELECT FOR UPDATE)
* Unique constraints
* Atomic operations

---

# Database Indexes Used

```
idx_partner_city
idx_booking_partner_slot
idx_payment_booking
```

These improve performance for:

* Partner assignment
* Availability lookup
* Payment queries

---

# Production Readiness Features

* Transaction-safe operations
* Idempotent payment handling
* Concurrency-safe booking
* Scalable schema design

---

# Example Workflow

1. Create partner
2. Assign partner based on workload
3. Create booking safely
4. Handle payment webhook
5. Cancel booking and process refund

---

# Author

Vinay Maggidi
Backend Developer
Node.js | PostgreSQL | Distributed Systems

---

# Assessment Submission

This project was created as part of the Cuatro Labs Senior Backend / Full-Stack Engineer Assessment and implements all required backend logic with production-grade practices.

---
