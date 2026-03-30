import { useState, useEffect } from "react";
import "./App.css";
import LoginPage from "./LoginPage";
import RegisterPage from "./RegisterPage";
import ChallengeCard from "./ChallengeCard";

const API = "http://localhost:3001";

function getInitialPage() {
  return localStorage.getItem("dt_token") ? "app" : "login";
}

function authHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("dt_token")}`,
  };
}

export default function App() {
  const [page, setPage] = useState(getInitialPage);
  const [username, setUsername] = useState(localStorage.getItem("dt_username") || "");

  // Form state
  const [gym, setGym] = useState(false);
  const [protein, setProtein] = useState("");
  const [sleep, setSleep] = useState("");

  // App data
  const [entries, setEntries] = useState([]);
  const [streak, setStreak] = useState(0);
  const [todaySaved, setTodaySaved] = useState(false); // was today already saved?
  const [status, setStatus] = useState("");

  // ─── Load data when app mounts / user logs in ──────────────────────────────
  useEffect(() => {
    if (page === "app") {
      fetchToday();
      fetchData();
      fetchStreak();
    }
  }, [page]);

  // ─── Auth helpers ──────────────────────────────────────────────────────────
  function handleAuthSwitch(target, newToken, newUsername) {
    if (target === "logged-in") {
      localStorage.setItem("dt_token", newToken);
      localStorage.setItem("dt_username", newUsername);
      setUsername(newUsername);
      setPage("app");
    } else {
      setPage(target);
    }
  }

  function handleLogout() {
    localStorage.removeItem("dt_token");
    localStorage.removeItem("dt_username");
    setUsername("");
    setEntries([]);
    setStreak(0);
    setPage("login");
  }

  function autoLogout(res) {
    if (res.status === 401 || res.status === 403) {
      handleLogout();
      return true;
    }
    return false;
  }

  // ─── Fetch helpers ─────────────────────────────────────────────────────────
  async function fetchToday() {
    try {
      const res = await fetch(`${API}/today`, { headers: authHeaders() });
      if (autoLogout(res)) return;
      const { entry } = await res.json();
      if (entry) {
        setGym(entry.gym);
        setProtein(entry.protein);
        setSleep(entry.sleep);
        setTodaySaved(true);
      } else {
        setTodaySaved(false);
      }
    } catch { /* backend not reachable */ }
  }

  async function fetchData() {
    try {
      const res = await fetch(`${API}/data`, { headers: authHeaders() });
      if (autoLogout(res)) return;
      setEntries(await res.json());
    } catch { /* backend not reachable */ }
  }

  async function fetchStreak() {
    try {
      const res = await fetch(`${API}/streak`, { headers: authHeaders() });
      if (autoLogout(res)) return;
      const { streak } = await res.json();
      setStreak(streak);
    } catch { /* backend not reachable */ }
  }

  // ─── Save handler ──────────────────────────────────────────────────────────
  async function handleSave(e) {
    e.preventDefault();
    if (protein === "" || sleep === "") {
      setStatus("⚠️ Please fill in Protein and Sleep.");
      return;
    }
    try {
      const res = await fetch(`${API}/save`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ gym, protein: Number(protein), sleep: Number(sleep) }),
      });
      if (autoLogout(res)) return;
      const data = await res.json();
      setStatus("✅ " + data.message);
      setTodaySaved(true);
      fetchData();
      fetchStreak();
    } catch {
      setStatus("❌ Failed to save. Is the backend running?");
    }
  }

  // ─── Page routing ──────────────────────────────────────────────────────────
  if (page === "login")    return <LoginPage    onSwitch={handleAuthSwitch} />;
  if (page === "register") return <RegisterPage onSwitch={handleAuthSwitch} />;

  // ─── Main app ──────────────────────────────────────────────────────────────
  return (
    <div className="app">
      <header className="header">
        <h1>💪 Discipline Tracker</h1>
        <p className="subtitle">Track your daily habits — stay consistent.</p>

        {/* Streak Banner */}
        <div className="streak-banner">
          <span className="streak-fire">🔥</span>
          <span className="streak-count">{streak}</span>
          <span className="streak-label">day streak</span>
        </div>

        <div className="user-row">
          <span className="user-badge">👤 {username}</span>
          <button className="logout-btn" onClick={handleLogout}>Sign Out</button>
        </div>
      </header>

      <main>
        {/* Form Card */}
        <section className="card form-card">
          <h2>
            {todaySaved ? "✏️ Update Today" : "📋 Log Today"}
          </h2>

          <form onSubmit={handleSave}>
            <div className="field checkbox-field">
              <input
                type="checkbox"
                id="gym"
                checked={gym}
                onChange={(e) => setGym(e.target.checked)}
              />
              <label htmlFor="gym">🏋️ Hit the Gym</label>
            </div>

            <div className="field">
              <label htmlFor="protein">🥩 Protein (g)</label>
              <input
                type="number"
                id="protein"
                min="0"
                max="500"
                placeholder="e.g. 150"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="sleep">😴 Sleep (hours)</label>
              <input
                type="number"
                id="sleep"
                min="0"
                max="24"
                step="0.5"
                placeholder="e.g. 7.5"
                value={sleep}
                onChange={(e) => setSleep(e.target.value)}
              />
            </div>

            <button type="submit" className="save-btn">
              {todaySaved ? "Update Entry" : "Save Entry"}
            </button>
            {status && <p className="status-msg">{status}</p>}
          </form>
        </section>

        {/* History */}
        <section className="card entries-card">
          <h2>Daily History</h2>
          {entries.length === 0 ? (
            <p className="empty-msg">No entries yet. Start logging above!</p>
          ) : (
            <div className="entries-list">
              {entries.map((entry) => {
                const d = new Date();
                const localToday = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
                const isToday = entry.date === localToday;
                const perfect = entry.gym && entry.protein > 0 && entry.sleep > 0;
                return (
                  <div key={entry.date} className={`entry ${perfect ? "entry-perfect" : ""}`}>
                    <div className="entry-date">
                      {isToday ? "📅 Today" : entry.date}
                      {perfect && <span className="perfect-tag">🔥 Perfect</span>}
                    </div>
                    <div className="entry-stats">
                      <span className={`tag ${entry.gym ? "yes" : "no"}`}>
                        {entry.gym ? "✅ Gym" : "❌ Gym"}
                      </span>
                      <span className="tag neutral">🥩 {entry.protein}g</span>
                      <span className="tag neutral">😴 {entry.sleep}h</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        {/* Challenge */}
        <ChallengeCard
          token={localStorage.getItem("dt_token")}
          username={username}
          streak={streak}
        />
      </main>
    </div>
  );
}
