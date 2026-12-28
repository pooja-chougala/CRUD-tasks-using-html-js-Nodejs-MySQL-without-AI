# Full-Stack CRUD Interview Questions and Answers

## 1. Explain this project's architecture.

The browser loads `index.html` and `script.js`. Express serves static frontend files and JSON REST endpoints from `server.js`. `script.js` uses `fetch` to call APIs. Express validates requests and uses `mysql2/promise` with parameterized SQL to manage MySQL. The browser and Express use the same origin in normal deployment.

## 2. What is CRUD?

Create adds a record, Read retrieves it, Update changes it and Delete removes it. In this application create is `POST /api/users`, retrieve is `GET /api/users` or `GET /api/users/:id`, update is `PUT /api/users/:id`, and delete is `DELETE /api/users/:id`.

## 3. How is user data captured in the frontend?

Named form controls are collected using `FormData` and `Object.fromEntries`. Names and email are trimmed and email is lowercased. The submitted object is converted to JSON for the API. The create form's non-sensitive draft fields can be stored in `localStorage`; passwords are not included.

## 4. Why validate both frontend and backend?

Frontend validation improves feedback and avoids unnecessary requests. Backend validation is mandatory because callers can bypass HTML/JavaScript or call the API directly. Both validate similar rules, but the backend is the trust boundary.

## 5. How does frontend-to-backend communication work?

`fetch()` sends relative URLs, methods and JSON headers/body. Express `express.json()` parses JSON. Route handlers validate and query MySQL, then send JSON and an HTTP status.

## 6. What does REST mean in this project?

Resources use HTTP routes and standard methods. `/api/users` represents the collection and `/api/users/:id` represents one record. Status codes communicate success and failure.

## 7. How are conditions and loops handled?

JavaScript `if` statements handle validation and states. `forEach` renders records and creates handlers. `filter` implements search, `find` resolves selected users and `try/catch/finally` handles asynchronous work. Express route handlers use conditions to return 400, 404, 409 or 500 responses.

## 8. Why are SQL `?` placeholders important?

They separate data from SQL syntax and prevent application values from being parsed as SQL. The driver supplies bound values. This should be used instead of string concatenation.

## 9. How are passwords handled?

The create/update backend uses Node's built-in `crypto.scryptSync` with a random salt and stores `scrypt$<salt>$<hash>`. Plain text passwords and hashes are not returned in API user objects. This implementation stores a derived credential but is not a full authentication system: login/session/token and timing-safe verification are additional concerns.

## 10. What is the role of `package.json`?

It is npm's project manifest. It identifies the project, declares dependencies and scripts, and specifies CommonJS module mode. `npm start` uses the `start` script and `npm test` performs syntax checks in this project.

## 11. What does `package-lock.json` do?

It records the resolved dependency graph and versions. `npm ci` uses it for lockfile-defined clean installs, which improves reproducibility.

## 12. Is Express static middleware or an API route serving the frontend?

`app.use(express.static(__dirname))` serves static files. There is also a fallback for non-API GET requests that sends `index.html`.

## 13. What is CORS and is it needed?

CORS controls browser access to resources under a different origin. The normal project frontend/API are same-origin, so browser CORS is not required. If a separate frontend origin is used, configure CORS intentionally; `cors` is declared but not currently mounted.

## 14. What happens on startup?

`startDatabase()` connects to MySQL, creates the configured database if permitted, creates a pool for it and creates `users` if missing. Only after success does Express begin listening.

## 15. Why use a MySQL connection pool?

A pool reuses connections and limits concurrent demand. The application configures `connectionLimit: 10`, rather than opening a separate connection for every request.

## 16. What does `async/await` provide?

It expresses asynchronous database and fetch operations sequentially and makes errors catchable. Route handlers remain non-blocking while waiting.

## 17. Which HTTP statuses are used?

`201` for create, `200` for successful reads/updates/deletes, `400` for validation, `404` for missing records/routes, `409` for duplicate email and `500` for database failures.

## 18. What is idempotency?

An idempotent operation has the same intended state when repeated. PUT-style updates are generally designed for this, but the application's update result may differ due to missing or duplicate records. DELETE repeating after success should normally lead to not-found rather than repeated deletion.

## 19. How should this be deployed?

Use a cloud Node process, managed MySQL or private database, platform environment variables/secrets and HTTPS at a load balancer/proxy. The app's HTTP port is configurable with `PORT`; database values are separate. Database creation permissions may be omitted from the runtime account if schema provisioning is done separately.

## 20. What would you improve?

Examples: authentication/authorization, automatic tests, migrations rather than startup DDL, structured logging, schema versioning, rate limiting, CSRF protections appropriate to the auth design, request schemas, HTTPS/TLS documentation, pagination and least-privilege database accounts.

