# Database Interview Questions and Answers

This guide separates database/schema/query topics for the MySQL portion of the project.

## 1. What database and table does the project use?

The default database is `crud_task`, configured with `DB_NAME`. The `users` table stores application records.

## 2. What is the schema?

```sql
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  firstName VARCHAR(50) NOT NULL,
  lastName VARCHAR(50) NOT NULL,
  emailId VARCHAR(254) NOT NULL,
  password VARCHAR(255) NOT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_email (emailId)
);
```

Use the DDL in `server.js` as source truth. `NOT NULL`, not a duplicated keyword, is the intended constraint.

## 3. What are primary and unique keys?

`PRIMARY KEY (id)` uniquely identifies rows and `id` is auto-incremented. `UNIQUE KEY uq_email (emailId)` prevents duplicate emails. A primary key is also used for efficient row identity; unique constraints enforce data integrity.

## 4. What do `createdAt` and `updatedAt` mean?

`createdAt` defaults to the current timestamp on insert. `updatedAt` defaults at insert and MySQL updates it on row modification where the table default behavior applies.

## 5. Why `utf8mb4`?

The database creation statement requests `utf8mb4` and `utf8mb4_unicode_ci`, supporting a wider Unicode character set than older 3-byte encodings.

## 6. What SQL creates the database?

```sql
CREATE DATABASE IF NOT EXISTS crud_task
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

The actual name can differ through `DB_NAME`.

## 7. What is a parameterized query?

Application values are sent separately from SQL using `?` placeholders:

```javascript
await db.execute(
  "UPDATE users SET firstName = ? WHERE id = ?",
  [firstName, id]
);
```

The driver safely binds values. Parameterization prevents values from becoming executable SQL.

## 8. Insert query

```sql
INSERT INTO users (firstName, lastName, emailId, password)
VALUES (?, ?, ?, ?);
```

The server uses `result.insertId` to retrieve the generated ID.

## 9. Select-all query

```sql
SELECT id, firstName, lastName, emailId
FROM users
ORDER BY id DESC;
```

Passwords/hashes are deliberately omitted. Newest ID appears first.

## 10. Select-one query

```sql
SELECT id, firstName, lastName, emailId
FROM users
WHERE id = ?;
```

The API returns `404` if no row is found.

## 11. Update query

Non-password update:

```sql
UPDATE users
SET firstName = ?, lastName = ?, emailId = ?
WHERE id = ?;
```

Password update:

```sql
UPDATE users
SET firstName = ?, lastName = ?, emailId = ?, password = ?
WHERE id = ?;
```

The server checks for a subsequent select result to identify missing records.

## 12. Delete query

```sql
DELETE FROM users WHERE id = ?;
```

The server checks `affectedRows`; zero means no row was deleted.

## 13. How does the server detect duplicate email?

MySQL returns duplicate-key error code `ER_DUP_ENTRY` for the unique constraint. `databaseError()` maps it to HTTP `409` with an application message.

## 14. What is a transaction and should CRUD use it?

A transaction groups statements atomically. A basic one-row insert/update/delete may not need an explicit transaction. Multi-table or multi-step operations should use transactions and appropriate isolation rules.

## 15. What is a connection pool?

The server creates a pool (`connectionLimit: 10`) and reuses connections instead of creating and closing one for every request. This reduces overhead and bounds concurrent connections.

## 16. What is indexing?

An index speeds lookups at storage cost. `id`'s primary key and `uq_email` are indexes. Over-indexing increases write/storage cost, so indexes should match query patterns.

## 17. What does `EXPLAIN` do?

`EXPLAIN` displays MySQL's planned execution for a statement. For example:

```sql
EXPLAIN
SELECT id, firstName, lastName, emailId
FROM users
WHERE emailId = 'pooja@example.com';
```

It can help identify scans, indexes and estimated row work.

## 18. Why should passwords not be plain text?

Plain-text password storage exposes credentials in a database breach and often enables reuse attacks. The project stores a salted `scrypt` string. Database encryption-at-rest, TLS and application secret handling are additional protections.

## 19. What is the difference between `execute()` and `query()`?

This project uses `execute()` for parameterized writes and `query()` for pool queries and reads. MySQL driver APIs differ by prepared/emulated preparation behavior and SQL. Both should receive placeholders/bounds appropriately where values are involved.

## 20. How should schema changes be managed?

This project uses startup `CREATE TABLE IF NOT EXISTS`, which is convenient for a small demo but not ideal for robust production evolution. Use versioned migrations/forward and rollback scripts for added columns, constraints and data transformations.

## 21. What is database normalization?

Normalization organizes tables to reduce duplicate and anomalous data. This single `users` table is appropriate for this demo. Multi-entity relationships would need more tables and keys.

## 22. What is the difference between `DELETE`, `TRUNCATE` and `DROP`?

- `DELETE FROM users WHERE id = ?` removes matching rows and can use a where clause.
- `TRUNCATE TABLE users` removes all rows (typically reset semantics and provider-specific constraints).
- `DROP TABLE users` removes the table definition and data.

## 23. What are aggregate queries?

Examples:

```sql
SELECT COUNT(*) AS totalUsers FROM users;
SELECT COUNT(*) AS matchingUsers
FROM users
WHERE emailId LIKE '%@example.com';
```

The project does not currently expose count through SQL; it derives count from the returned array.

## 24. How does the application prevent SQL injection?

The server passes values separately using `?` placeholders and parameter arrays, rather than concatenating user input into SQL text.

## 25. What is MySQL collation?

A collation defines string comparison and sort rules. `utf8mb4_unicode_ci` is Unicode-aware and case-insensitive. Unique-email behavior may depend on column collation and should be tested for intended casing.
