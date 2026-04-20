require("dotenv").config();
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("../frontend"));

// ─── DB CONNECTION ────────────────────────────────────────────
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

db.connect((err) => {
  if (err) {
    console.error("❌ Database connection failed:", err.message);
    return;
  }
  console.log("✅ Connected to MariaDB!");
});

// ─── USERS ────────────────────────────────────────────────────

// Get all users
app.get("/api/users", (req, res) => {
  db.query("SELECT * FROM User ORDER BY join_date DESC", (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Add user
app.post("/api/users", (req, res) => {
  const { name, email, phone } = req.body;
  const sql =
    "INSERT INTO User (name, email, phone, join_date) VALUES (?, ?, ?, CURDATE())";
  db.query(sql, [name, email, phone], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "User added!", id: result.insertId });
  });
});

// Delete user
app.delete("/api/users/:id", (req, res) => {
  db.query("DELETE FROM User WHERE user_id = ?", [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "User deleted!" });
  });
});

// ─── PLANS ────────────────────────────────────────────────────

// Get all plans
app.get("/api/plans", (req, res) => {
  db.query("SELECT * FROM Plan", (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Add plan
app.post("/api/plans", (req, res) => {
  const { plan_name, price, duration_days, max_screens, quality } = req.body;
  const sql =
    "INSERT INTO Plan (plan_name, price, duration_days, max_screens, quality) VALUES (?, ?, ?, ?, ?)";
  db.query(
    sql,
    [plan_name, price, duration_days, max_screens, quality],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Plan added!", id: result.insertId });
    },
  );
});

// Delete plan
app.delete("/api/plans/:id", (req, res) => {
  db.query("DELETE FROM Plan WHERE plan_id = ?", [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Plan deleted!" });
  });
});

// ─── SUBSCRIPTIONS ────────────────────────────────────────────

// Get all subscriptions with user & plan name
app.get("/api/subscriptions", (req, res) => {
  const sql = `
    SELECT s.sub_id, u.name AS user_name, p.plan_name, 
           s.start_date, s.end_date, s.status
    FROM Subscription s
    JOIN User u ON s.user_id = u.user_id
    JOIN Plan p ON s.plan_id = p.plan_id
    ORDER BY s.start_date DESC
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Add subscription
app.post("/api/subscriptions", (req, res) => {
  const { user_id, plan_id } = req.body;
  const sql = `
    INSERT INTO Subscription (user_id, plan_id, start_date, end_date, status)
    SELECT ?, ?, CURDATE(), 
           DATE_ADD(CURDATE(), INTERVAL duration_days DAY), 
           'Active'
    FROM Plan WHERE plan_id = ?
  `;
  db.query(sql, [user_id, plan_id, plan_id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Subscription added!", id: result.insertId });
  });
});

// ─── CONTENT ──────────────────────────────────────────────────

// Get all content
app.get("/api/content", (req, res) => {
  db.query(
    "SELECT * FROM Content ORDER BY release_year DESC",
    (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(results);
    },
  );
});

// Add content
app.post("/api/content", (req, res) => {
  const { title, type, genre, language, release_year } = req.body;
  const sql =
    "INSERT INTO Content (title, type, genre, language, release_year) VALUES (?, ?, ?, ?, ?)";
  db.query(sql, [title, type, genre, language, release_year], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Content added!", id: result.insertId });
  });
});

// Delete content
app.delete("/api/content/:id", (req, res) => {
  db.query(
    "DELETE FROM Content WHERE content_id = ?",
    [req.params.id],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Content deleted!" });
    },
  );
});

// ─── WATCH HISTORY ────────────────────────────────────────────

// Get watch history
app.get("/api/watchhistory", (req, res) => {
  const sql = `
    SELECT w.watch_id, u.name AS user_name, c.title, 
           w.watched_on, w.watch_duration
    FROM WatchHistory w
    JOIN User u ON w.user_id = u.user_id
    JOIN Content c ON w.content_id = c.content_id
    ORDER BY w.watched_on DESC
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Add watch history
app.post("/api/watchhistory", (req, res) => {
  const { user_id, content_id, watch_duration } = req.body;
  const sql =
    "INSERT INTO WatchHistory (user_id, content_id, watched_on, watch_duration) VALUES (?, ?, CURDATE(), ?)";
  db.query(sql, [user_id, content_id, watch_duration], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Watch history added!", id: result.insertId });
  });
});

// ─── PAYMENTS ─────────────────────────────────────────────────

// Get all payments
app.get("/api/payments", (req, res) => {
  const sql = `
    SELECT pay.payment_id, u.name AS user_name, p.plan_name,
           pay.amount, pay.payment_date, pay.payment_mode
    FROM Payment pay
    JOIN Subscription s ON pay.sub_id = s.sub_id
    JOIN User u ON s.user_id = u.user_id
    JOIN Plan p ON s.plan_id = p.plan_id
    ORDER BY pay.payment_date DESC
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Add payment
app.post("/api/payments", (req, res) => {
  const { sub_id, amount, payment_mode } = req.body;
  const sql =
    "INSERT INTO Payment (sub_id, amount, payment_date, payment_mode) VALUES (?, ?, CURDATE(), ?)";
  db.query(sql, [sub_id, amount, payment_mode], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Payment recorded!", id: result.insertId });
  });
});

// ─── DASHBOARD STATS ──────────────────────────────────────────

app.get("/api/stats", (req, res) => {
  const queries = {
    totalUsers: "SELECT COUNT(*) AS count FROM User",
    activeSubscriptions:
      "SELECT COUNT(*) AS count FROM Subscription WHERE status = 'Active'",
    totalContent: "SELECT COUNT(*) AS count FROM Content",
    totalRevenue: "SELECT COALESCE(SUM(amount), 0) AS count FROM Payment",
  };

  const stats = {};
  let completed = 0;
  const keys = Object.keys(queries);

  keys.forEach((key) => {
    db.query(queries[key], (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      stats[key] = result[0].count;
      completed++;
      if (completed === keys.length) res.json(stats);
    });
  });
});

// ─── START SERVER ─────────────────────────────────────────────
app.listen(3000, () => {
  console.log("🚀 Server running at http://localhost:3000");
});
