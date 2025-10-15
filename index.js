// index.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const app = express();

// Middleware
app.use(cors());
app.use(express.urlencoded({ extended: true })); // for POST form data
app.use(express.json()); // just in case JSON is sent
app.use(express.static("public"));

// Serve frontend
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/views/index.html");
});

// ================================
// 🧠 In-memory "database"
// ================================
let users = [];
let exercises = []; // stores all exercises: { userId, description, duration, date }

// ================================
// 🧩 1. Create a new user
// ================================
app.post("/api/users", (req, res) => {
  const username = req.body.username;

  if (!username) {
    return res.status(400).json({ error: "Username is required" });
  }

  const newUser = {
    username,
    _id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
  };

  users.push(newUser);
  res.json(newUser);
});

// ================================
// 🧩 2. Get all users
// ================================
app.get("/api/users", (req, res) => {
  res.json(users);
});

// ================================
// 🧩 3. Add exercise
// ================================
app.post("/api/users/:_id/exercises", (req, res) => {
  const userId = req.params._id;
  const { description, duration, date } = req.body;

  const user = users.find((u) => u._id === userId);
  if (!user) {
    return res.json({ error: "User not found" });
  }

  if (!description || !duration) {
    return res
      .status(400)
      .json({ error: "Description and duration are required" });
  }

  // Handle date
  let exerciseDate;
  if (date && date.trim() !== "") {
    const parsed = new Date(date);
    if (isNaN(parsed.getTime())) {
      return res.json({ error: "Invalid date format" });
    }
    exerciseDate = parsed;
  } else {
    exerciseDate = new Date();
  }

  const exercise = {
    userId,
    description,
    duration: Number(duration),
    date: exerciseDate.toDateString(),
  };

  exercises.push(exercise);

  res.json({
    username: user.username,
    description: exercise.description,
    duration: exercise.duration,
    date: exercise.date,
    _id: user._id,
  });
});

// ================================
// 🧩 4. Get user logs
// ================================
app.get("/api/users/:_id/logs", (req, res) => {
  const userId = req.params._id;
  const { from, to, limit } = req.query;

  const user = users.find((u) => u._id === userId);
  if (!user) {
    return res.json({ error: "User not found" });
  }

  let userLogs = exercises.filter((ex) => ex.userId === userId);

  // Filter by date
  if (from) {
    const fromDate = new Date(from);
    if (!isNaN(fromDate)) {
      userLogs = userLogs.filter((ex) => new Date(ex.date) >= fromDate);
    }
  }

  if (to) {
    const toDate = new Date(to);
    if (!isNaN(toDate)) {
      userLogs = userLogs.filter((ex) => new Date(ex.date) <= toDate);
    }
  }

  // Apply limit
  let limitedLogs = userLogs;
  if (limit) {
    limitedLogs = userLogs.slice(0, Number(limit));
  }

  res.json({
    username: user.username,
    count: userLogs.length,
    _id: user._id,
    log: limitedLogs.map((ex) => ({
      description: ex.description,
      duration: ex.duration,
      date: ex.date,
    })),
  });
});

// ================================
// 🖥️ Start server
// ================================
const listener = app.listen(process.env.PORT || 3000, () => {
  console.log("Your app is listening on port " + listener.address().port);
});
