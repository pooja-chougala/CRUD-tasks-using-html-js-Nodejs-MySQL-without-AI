const express = require("express");
const mysql = require("mysql2/promise");
const crypto = require("crypto");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(__dirname));

const dbName = process.env.DB_NAME || "crud_task";
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || ""
};
let db;

// Node's built-in scrypt creates a salted password hash.
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function cleanUser(body) {
  return {
    firstName: String(body.firstName || "").trim(),
    lastName: String(body.lastName || "").trim(),
    emailId: String(body.emailId || "").trim().toLowerCase(),
    password: String(body.password || "")
  };
}

function validateUser(body, passwordRequired = true) {
  const user = cleanUser(body);
  const errors = {};
  if (!/^[A-Za-z][A-Za-z '-]{0,49}$/.test(user.firstName)) errors.firstName = "Enter a valid first name.";
  if (!/^[A-Za-z][A-Za-z '-]{0,49}$/.test(user.lastName)) errors.lastName = "Enter a valid last name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(user.emailId)) errors.emailId = "Enter a valid email address.";
  if (passwordRequired && (user.password.length < 8 || user.password.length > 72)) errors.password = "Password must contain 8 to 72 characters.";
  if (!passwordRequired && user.password && (user.password.length < 8 || user.password.length > 72)) errors.password = "Password must contain 8 to 72 characters.";
  return { user, errors };
}

function safeUser(row) {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    emailId: row.emailId
  };
}

function databaseError(res, error) {
  console.error(error);
  if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ message: "This email address is already registered." });
  }
  return res.status(500).json({ message: "Database operation failed." });
}

async function startDatabase() {
  const admin = await mysql.createConnection(dbConfig);
  await admin.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await admin.end();

  db = await mysql.createPool({ ...dbConfig, database: dbName, waitForConnections: true, connectionLimit: 10 });
  await db.query(`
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
    )
  `);
}

// CREATE
app.post("/api/users", async (req, res) => {
  const { user, errors } = validateUser(req.body, true);
  if (Object.keys(errors).length) return res.status(400).json({ message: "Please correct the form.", errors });

  try {
    const [result] = await db.execute(
      "INSERT INTO users (firstName, lastName, emailId, password) VALUES (?, ?, ?, ?)",
      [user.firstName, user.lastName, user.emailId, hashPassword(user.password)]
    );
    const [rows] = await db.query("SELECT id, firstName, lastName, emailId FROM users WHERE id = ?", [result.insertId]);
    res.status(201).json({ message: "User registered successfully.", user: safeUser(rows[0]) });
  } catch (error) {
    databaseError(res, error);
  }
});

// RETRIEVE ALL
app.get("/api/users", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT id, firstName, lastName, emailId FROM users ORDER BY id DESC");
    res.json({ users: rows });
  } catch (error) {
    databaseError(res, error);
  }
});

// RETRIEVE ONE
app.get("/api/users/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT id, firstName, lastName, emailId FROM users WHERE id = ?", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: "User not found." });
    res.json({ user: safeUser(rows[0]) });
  } catch (error) {
    databaseError(res, error);
  }
});

// UPDATE
app.put("/api/users/:id", async (req, res) => {
  const { user, errors } = validateUser(req.body, false);
  if (Object.keys(errors).length) return res.status(400).json({ message: "Please correct the form.", errors });

  try {
    if (user.password) {
      await db.execute(
        "UPDATE users SET firstName = ?, lastName = ?, emailId = ?, password = ? WHERE id = ?",
        [user.firstName, user.lastName, user.emailId, hashPassword(user.password), req.params.id]
      );
    } else {
      await db.execute(
        "UPDATE users SET firstName = ?, lastName = ?, emailId = ? WHERE id = ?",
        [user.firstName, user.lastName, user.emailId, req.params.id]
      );
    }
    const [rows] = await db.query("SELECT id, firstName, lastName, emailId FROM users WHERE id = ?", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: "User not found." });
    res.json({ message: "User updated successfully.", user: safeUser(rows[0]) });
  } catch (error) {
    databaseError(res, error);
  }
});

// DELETE
app.delete("/api/users/:id", async (req, res) => {
  try {
    const [result] = await db.execute("DELETE FROM users WHERE id = ?", [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: "User not found." });
    res.json({ message: "User deleted successfully." });
  } catch (error) {
    databaseError(res, error);
  }
});

app.use((req, res, next) => {
  if (req.path.startsWith("/api/")) return res.status(404).json({ message: "API route not found." });
  if (req.method === "GET") return res.sendFile(path.join(__dirname, "index.html"));
  next();
});

startDatabase()
  .then(() => {
    const port = process.env.PORT || 3000;
    app.listen(port, () => {
      console.log(`MySQL connected. Database: ${dbName}`);
      console.log(`Application running at http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error("MySQL connection failed:", error.code || error.message);
    console.error(error.message);
    process.exit(1);
  });
