# HTML, JavaScript, Node.js and MySQL CRUD Project

This project registers and manages users using create, retrieve, update and delete operations. `index.html` is the application start page. `server.js` starts the Express backend and serves the HTML and JavaScript files.

## Files

- `index.html`: friendly single-page interface and all CRUD screens.
- `script.js`: form parsing, frontend validation, navigation and API calls.
- `server.js`: backend, MySQL setup and CRUD APIs.
- `package.json`: project dependencies and start command.

## What to install

1. Install Node.js.
2. Install and start MySQL.
3. Run `npm install` in this project folder.

The default MySQL settings are:

| Setting | Default |
|---|---|
| Host | `localhost` |
| Port | `3306` |
| User | `root` |
| Password | empty |
| Database | `crud_task` |

You can change these with environment variables: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` and `PORT`.

PowerShell example:

```powershell
$env:DB_PASSWORD="your_mysql_password"
npm start
```

Then open `http://localhost:3000`.

## Implementation steps

### 1. Create the frontend

`index.html` contains Create, Retrieve and Update/Delete sections. Navigation JavaScript hides and shows sections on the same page. It does not redirect to another HTML page.

### 2. Create and validate forms

The register form has first name, last name, email ID and password. `script.js` uses `FormData` and `Object.fromEntries()` to parse submitted fields. It trims names and email, converts email to lowercase and checks required values and password length. HTML input constraints provide another frontend check.

Non-sensitive create fields are kept in browser `localStorage` as a draft. Password text is not stored in the draft.

### 3. Call APIs

`fetch()` sends JSON to the backend. `apiRequest()` reads JSON responses, handles network/JSON errors and throws a useful message for unsuccessful HTTP responses.

### 4. Start the backend

`server.js` uses Express to parse JSON and serve static files. `npm start` runs `node server.js`.

### 5. Connect and initialize MySQL

On startup, the server connects with `mysql2/promise`, creates `crud_task` if missing, creates a connection pool and creates `users` if missing.

The table stores:

- `id`
- `firstName`
- `lastName`
- `emailId`
- `password`
- `createdAt`
- `updatedAt`

Email is unique. Passwords are stored as salted `scrypt` hashes, not plain text.

### 6. Separate CRUD APIs

| Operation | API | Purpose |
|---|---|---|
| Create | `POST /api/users` | Register one user |
| Retrieve all | `GET /api/users` | Return all users |
| Retrieve one | `GET /api/users/:id` | Return one user |
| Update | `PUT /api/users/:id` | Update user fields/password |
| Delete | `DELETE /api/users/:id` | Delete one user |

SQL values use `?` placeholders in parameterized queries to avoid SQL injection.

### 7. Validate on the backend

The backend normalizes strings and validates names, email and password again. Updates allow a blank password to mean “keep the current password.” Duplicate email returns `409`, validation returns `400`, missing users return `404`, and database problems return `500`.

## API data example

Create:

```json
{
  "firstName": "Pooja",
  "lastName": "Chougala",
  "emailId": "pooja@example.com",
  "password": "Example123"
}
```

Update:

```json
{
  "firstName": "Pooja",
  "lastName": "Chougala",
  "emailId": "pooja@example.com",
  "password": ""
}
```

## Run

```powershell
npm install
npm start
```

Open `http://localhost:3000`.

Check JavaScript syntax:

```powershell
npm test
```

## If MySQL does not connect

- Confirm the MySQL service/process is running.
- Confirm host, port, user and password.
- Ensure the configured MySQL user can create a database.
- Set `DB_PASSWORD` in the terminal if MySQL has a password.
- If port 3000 is busy, set `PORT`, for example `$env:PORT="3001"`.
