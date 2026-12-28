# Full-Stack User CRUD Application

A full-stack Create, Retrieve, Update and Delete (CRUD) application built with HTML, JavaScript, Node.js/Express and MySQL. The Express server serves the frontend and exposes a JSON REST API. It is also responsible for creating the database/schema at startup when permitted.

## Technology stack

| Layer | Technology | Responsibility |
|---|---|---|
| Presentation | HTML/CSS | Forms, tabs, table and responsive layout |
| Frontend logic | Vanilla JavaScript | Capture fields, validate, navigation, API calls and rendering |
| Backend | Node.js and Express | Static file serving, JSON parsing and REST routes |
| Database | MySQL | Persistent user records |
| Driver | `mysql2/promise` | Parameterized SQL and connection pooling |
| Icons/font | Lucide and Google Fonts | Optional browser-loaded presentation resources |

## Project structure

- `index.html` - application UI and CRUD panels.
- `script.js` - frontend capture, validation, state, DOM updates and REST calls.
- `server.js` - Express application, validation, password hashing and MySQL CRUD.
- `package.json` - package metadata, dependencies and npm commands.
- `package-lock.json` - exact dependency resolution for reproducible installs.
- `INTERVIEW_QA_FULL_STACK_CRUD.md` - full-stack CRUD interview questions and answers.
- `DATABASE_INTERVIEW_QA.md` - database/schema/query interview questions and answers.

## Architecture and request flow

```text
Browser (index.html/script.js)
  |  HTTP/JSON fetch()
  v
Express server (server.js)
  |  mysql2/promise, parameterized SQL
  v
MySQL database (crud_task.users)
```

The browser and API normally run on the same Express origin (for example `http://localhost:3000`). This avoids CORS configuration for normal local use. Relative URLs such as `/api/users` send requests to the server that delivered the page.

## Prerequisites

1. Node.js and npm.
2. MySQL server.
3. A MySQL account that can create/use the configured database and table.

Create a database/user when MySQL authentication requires it:

```sql
CREATE DATABASE IF NOT EXISTS crud_task
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Example only: choose a strong password and appropriate privileges.
CREATE USER IF NOT EXISTS 'crud_app'@'localhost'
  IDENTIFIED BY 'change_this_password';
GRANT ALL PRIVILEGES ON crud_task.* TO 'crud_app'@'localhost';
FLUSH PRIVILEGES;
```

The application can create `crud_task` itself using the configured account, provided that account has database-creation permission. The table is created on startup.

## Installation

```powershell
cd D:\nighan2\CRUD-tasks-using-html-js-Nodejs-MySQL-without-AI
npm install
```

`npm install` reads `package.json`, installs dependencies and creates/updates `package-lock.json`. `npm ci` is suitable for a clean, lockfile-based install.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL TCP port |
| `DB_USER` | `root` | MySQL account |
| `DB_PASSWORD` | empty | MySQL password |
| `DB_NAME` | `crud_task` | Database name |
| `PORT` | `3000` | Express listening port |

PowerShell:

```powershell
$env:DB_HOST="localhost"
$env:DB_PORT="3306"
$env:DB_USER="crud_app"
$env:DB_PASSWORD="change_this_password"
$env:DB_NAME="crud_task"
$env:PORT="3000"
npm start
```

Do not commit real credentials. In production, use the platform's secret/environment-variable mechanism.

## Run locally

```powershell
npm start
```

Open:

```text
http://localhost:3000
```

- Express default/HTTP application port: `3000` (`PORT` can override it).
- MySQL default port: `3306` (`DB_PORT` can override it).
- Local protocol: HTTP.
- API example: `http://localhost:3000/api/users`.
- Syntax check: `npm test`.

## Why `package.json` is important

`package.json` is the npm project manifest. This project uses it for:

- package name, version and metadata;
- declaring runtime dependencies (`express`, `mysql2`, and `cors`);
- `npm start` / `npm test` scripts;
- CommonJS module mode (`"type": "commonjs"`);
- reproducible dependency ranges and repository metadata.

Relevant parts:

```json
{
  "scripts": {
    "test": "node --check server.js && node --check script.js",
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^5.3.0",
    "mysql2": "^3.27.0",
    "cors": "^2.8.6"
  },
  "type": "commonjs"
}
```

- `npm start` runs `node server.js`.
- `npm test` performs Node syntax checks only; it does not run integration tests.
- `npm install` uses semantic-version ranges and updates the lock file as appropriate.
- `npm ci` uses `package-lock.json` to produce a clean lockfile-defined install.
- `cors` is declared but the current same-origin setup does not use it; Express has no CORS middleware in `server.js`.

## Frontend data capture

The create form is submitted with `preventDefault()`. `formData(form)` uses `FormData` and `Object.fromEntries()` to collect named controls:

```javascript
const data = Object.fromEntries(new FormData(form).entries());
data.firstName = String(data.firstName || "").trim();
data.lastName = String(data.lastName || "").trim();
data.emailId = String(data.emailId || "").trim().toLowerCase();
data.password = String(data.password || "");
```

For create, update and delete:

- create fields come from the register form;
- update fields come from the selected user's update form;
- delete uses the selected ID and a confirmation dialog;
- the users table and select menus are re-rendered after API changes.

Non-sensitive create draft fields are stored in `localStorage` under `userDraft`. Passwords are not stored in that draft. Invalid JSON is handled safely and the draft is removed.

## Frontend validation

Frontend validation is in `script.js` and is primarily for quick feedback; it is not a security boundary.

```javascript
function validate(data, passwordRequired) {
  if (!/^[A-Za-z][A-Za-z '-]{0,49}$/.test(data.firstName))
    throw new Error("Enter a valid first name.");
  if (!/^[A-Za-z][A-Za-z '-]{0,49}$/.test(data.lastName))
    throw new Error("Enter a valid last name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.emailId))
    throw new Error("Enter a valid email address.");
  if (passwordRequired &&
      (data.password.length < 8 || data.password.length > 72))
    throw new Error("Password must contain 8 to 72 characters.");
  if (!passwordRequired && data.password &&
      (data.password.length < 8 || data.password.length > 72))
    throw new Error("Password must contain 8 to 72 characters.");
  return data;
}
```

Create also requires password and confirm-password to match. HTML constraints (`required`, `minlength`, `maxlength`, `type="email"`) provide browser-side checks, while JavaScript supplies controlled error messages.

On update, password is optional: an empty password means “keep the existing password.”

## Backend validation

`server.js` repeats normalization and validation. Backend validation is the authoritative boundary because browser checks can be bypassed.

The server:

1. converts values to strings;
2. trims names/email;
3. lowercases email;
4. validates names, email and password;
5. returns `400` with a field-error object when invalid;
6. parameterizes SQL values.

Important status codes:

| Status | Meaning |
|---|---|
| `200` | Successful read/update/delete |
| `201` | User created |
| `400` | Frontend/backend validation failed |
| `404` | Record or route not found |
| `409` | Duplicate unique email |
| `500` | Database operation failed |

Passwords are salted using Node's built-in `crypto.scryptSync`; API responses intentionally exclude password hashes and use `safeUser()`.

## Frontend/backend API interaction

`apiRequest()` uses `fetch`, parses JSON and converts unsuccessful responses or transport failures into JavaScript errors:

```javascript
async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json();

  if (!response.ok) {
    const details = data.errors
      ? Object.values(data.errors).join(" ")
      : data.message;
    throw new Error(details || "Request failed.");
  }
  return data;
}
```

Create example:

```javascript
await apiRequest("/api/users", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload)
});
```

API routes:

| Operation | Method and route | Frontend action |
|---|---|---|
| Create | `POST /api/users` | Register form submit |
| Retrieve all | `GET /api/users` | Initial load, refresh and after CRUD changes |
| Retrieve one | `GET /api/users/:id` | Available API route |
| Update | `PUT /api/users/:id` | Update form submit |
| Delete | `DELETE /api/users/:id` | Delete button after confirmation |

Create payload:

```json
{
  "firstName": "Pooja",
  "lastName": "Chougala",
  "emailId": "pooja@example.com",
  "password": "Example123"
}
```

Update payload may send `password: ""` to preserve the existing hash.

## Conditions and loops

The application uses conditions and loops on both sides:

- `if (...)` checks validation, response success, selected IDs and found records.
- `Object.keys(errors).length` determines whether backend validation failed.
- `Array.forEach` renders each returned user and adds action handlers.
- `Array.filter` implements name/email search.
- `users.find(...)` resolves a selected user.
- `document.querySelectorAll(...).forEach(...)` applies tab and password-toggle behavior.
- `try/catch/finally` handles async failures and loading-state cleanup.
- Backend route `try/catch` maps database failures to JSON responses.
- SQL `WHERE id = ?` is a record selection, not a JavaScript loop.

Example rendering loop:

```javascript
list.forEach((user) => {
  const row = document.createElement("tr");
  // create and append ID, name, email and action cells
  tbody.appendChild(row);
});
```

## Database initialization and schema

On startup `startDatabase()`:

1. connects to MySQL using server-level settings;
2. creates `crud_task` if missing;
3. creates a pool for `crud_task`;
4. creates `users` if missing.

Schema:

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

## Important SQL snippets

Parameter placeholders `?` keep SQL values separate from SQL syntax:

```sql
-- Create
INSERT INTO users (firstName, lastName, emailId, password)
VALUES (?, ?, ?, ?);

-- Retrieve all
SELECT id, firstName, lastName, emailId
FROM users
ORDER BY id DESC;

-- Retrieve one
SELECT id, firstName, lastName, emailId
FROM users
WHERE id = ?;

-- Update fields
UPDATE users
SET firstName = ?, lastName = ?, emailId = ?
WHERE id = ?;

-- Update password too
UPDATE users
SET firstName = ?, lastName = ?, emailId = ?, password = ?
WHERE id = ?;

-- Delete
DELETE FROM users WHERE id = ?;
```

The password column stores `scrypt$<salt>$<hash>`, not plain text.

## HTTP, HTTPS and ports

- Browser to Node is HTTP on local development: `http://localhost:3000`.
- Express is not normally configured with its own TLS certificate in this project.
- In cloud hosting, the provider/load balancer commonly terminates HTTPS, then forwards an HTTP request to the Node process. Users use an HTTPS URL such as `https://app.example.com`.
- Configure the cloud process with `PORT` (many hosts set this automatically). Listen on `0.0.0.0` or the host expected by the platform; `app.listen(port)` without an explicit host commonly listens on all interfaces.
- Configure MySQL host, port and credentials as private environment variables/secrets.
- Open only required public ports. A typical cloud setup exposes `80/443` at the load balancer while Express listens on an internal platform-assigned port; MySQL usually uses `3306` privately, not publicly.
- A cloud Node host and MySQL server may be separate services. Their network, firewall and TLS settings must allow the Node service to reach MySQL.

This repository itself does not contain a cloud-provider deployment manifest or HTTPS certificate configuration.

## Deployment sketch

Conceptual cloud deployment:

```text
User HTTPS (443)
  -> cloud DNS/load balancer or platform proxy
  -> Express process (platform-provided PORT)
  -> private MySQL (typically 3306)
```

Typical steps:

1. provision/pick a managed MySQL database;
2. create a least-privilege application database account;
3. set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` and `PORT`;
4. deploy Node.js with `npm install`/`npm ci` and `npm start`;
5. configure health checks and public HTTPS;
6. restrict database access to application/network rules;
7. verify startup and `GET /api/users`.

Do not expose `DB_PASSWORD` in source or logs.

## Tests and troubleshooting

```powershell
npm test
npm start
```

Common problems:

- MySQL refused: verify service/process and `DB_HOST`/`DB_PORT`.
- access denied: verify `DB_USER`/`DB_PASSWORD` and privileges.
- unknown database: grant database access or permit database creation.
- port in use: set another `PORT`, for example `$env:PORT="3001"`.
- 409 duplicate email: the `uq_email` constraint requires unique email.
- icons/fonts missing: check internet/CDN access; core CRUD should not depend on Lucide for API behavior.
