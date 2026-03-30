const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = 3001;
const JWT_SECRET = "discipline_tracker_secret_key";

app.use(cors());
app.use(express.json());

// ─── In-memory storage ────────────────────────────────────────────────────────
let users = []; // { id, username, passwordHash }

// dailyData[userId]["YYYY-MM-DD"] = { gym, protein, sleep }
let dailyData = {};

// ─── Helpers ──────────────────────────────────────────────────────────────────
// Returns "YYYY-MM-DD" in local time (not UTC)
function localDateKey(daysOffset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function todayKey() {
  return localDateKey(0);
}

function getUserDays(userId) {
  return dailyData[userId] || {};
}

function calcStreak(userId) {
  const days = getUserDays(userId);
  const sortedDates = Object.keys(days).sort().reverse(); // newest first

  let streak = 0;
  let offset = 0; // 0 = today, 1 = yesterday, etc.

  for (const dateStr of sortedDates) {
    const expected = localDateKey(-offset);
    if (dateStr !== expected) break; // gap in consecutive days

    const entry = days[dateStr];
    if (!(entry.gym === true && entry.protein > 0 && entry.sleep > 0)) break;

    streak++;
    offset++;
  }

  return streak;
}

// ─── Auth Middleware ──────────────────────────────────────────────────────────
function authenticate(req, res, next) {
  const token = (req.headers["authorization"] || "").split(" ")[1];
  if (!token) return res.status(401).json({ error: "No token provided." });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(403).json({ error: "Invalid or expired token." });
  }
}

// ─── Public Routes ────────────────────────────────────────────────────────────
app.get("/", (_, res) => res.send("Backend running"));

app.post("/register", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: "Username and password required." });
  if (users.find((u) => u.username === username))
    return res.status(409).json({ error: "Username already taken." });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = { id: Date.now(), username, passwordHash };
  users.push(user);
  res.status(201).json({ message: "Account created! You can now log in." });
});

app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: "Username and password required." });

  const user = users.find((u) => u.username === username);
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ error: "Invalid username or password." });

  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, {
    expiresIn: "24h",
  });
  res.json({ message: "Login successful!", token });
});

// ─── Protected Routes ─────────────────────────────────────────────────────────
app.get("/me", authenticate, (req, res) => {
  res.json({ id: req.user.id, username: req.user.username });
});

// POST /save — upsert today's entry for the logged-in user
app.post("/save", authenticate, (req, res) => {
  const { id: userId } = req.user;
  const today = todayKey();

  if (!dailyData[userId]) dailyData[userId] = {};

  dailyData[userId][today] = {
    gym: req.body.gym ?? false,
    protein: Number(req.body.protein) || 0,
    sleep: Number(req.body.sleep) || 0,
  };

  res.json({
    message: "Today's progress saved!",
    date: today,
    entry: dailyData[userId][today],
  });
});

// GET /data — return all daily entries for the user as an array (newest first)
app.get("/data", authenticate, (req, res) => {
  const days = getUserDays(req.user.id);
  const entries = Object.entries(days)
    .sort(([a], [b]) => b.localeCompare(a)) // newest first
    .map(([date, entry]) => ({ date, ...entry }));
  res.json(entries);
});

// GET /today — return today's entry (or null)
app.get("/today", authenticate, (req, res) => {
  const days = getUserDays(req.user.id);
  const entry = days[todayKey()] || null;
  res.json({ date: todayKey(), entry });
});

// GET /streak — consecutive days where gym + protein + sleep all satisfied
app.get("/streak", authenticate, (req, res) => {
  res.json({ streak: calcStreak(req.user.id) });
});

// ─── Challenges ───────────────────────────────────────────────────────────────
// challenges = [{ id, name, code, members: [userId] }]
let challenges = [];

function makeCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join("");
}

function findChallengeByUser(userId) {
  return challenges.find((c) => c.members.includes(userId)) || null;
}

// POST /challenge/create
app.post("/challenge/create", authenticate, (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim())
    return res.status(400).json({ error: "Challenge name is required." });

  const userId = req.user.id;
  if (findChallengeByUser(userId))
    return res.status(409).json({ error: "You are already in a challenge." });

  // Ensure unique code
  let code;
  do { code = makeCode(); } while (challenges.find((c) => c.code === code));

  const challenge = { id: Date.now(), name: name.trim(), code, members: [userId] };
  challenges.push(challenge);
  res.status(201).json({ message: "Challenge created!", challenge: { id: challenge.id, name: challenge.name, code: challenge.code } });
});

// POST /challenge/join
app.post("/challenge/join", authenticate, (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: "Code is required." });

  const userId = req.user.id;
  if (findChallengeByUser(userId))
    return res.status(409).json({ error: "You are already in a challenge." });

  const challenge = challenges.find((c) => c.code === code.toUpperCase().trim());
  if (!challenge) return res.status(404).json({ error: "No challenge found with that code." });

  challenge.members.push(userId);
  res.json({ message: "Joined!", challenge: { id: challenge.id, name: challenge.name, code: challenge.code } });
});

// GET /challenge/my — return the user's current challenge (or null)
app.get("/challenge/my", authenticate, (req, res) => {
  const challenge = findChallengeByUser(req.user.id);
  if (!challenge) return res.json({ challenge: null });
  res.json({ challenge: { id: challenge.id, name: challenge.name, code: challenge.code } });
});

// GET /challenge/leaderboard — members sorted by streak desc
app.get("/challenge/leaderboard", authenticate, (req, res) => {
  const challenge = findChallengeByUser(req.user.id);
  if (!challenge) return res.status(404).json({ error: "Not in a challenge." });

  const board = challenge.members
    .map((uid) => {
      const user = users.find((u) => u.id === uid);
      return { username: user ? user.username : "Unknown", streak: calcStreak(uid) };
    })
    .sort((a, b) => b.streak - a.streak);

  res.json(board);
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
