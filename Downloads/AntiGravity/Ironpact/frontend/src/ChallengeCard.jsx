import { useState, useEffect } from "react";
import "./Challenge.css";

const API = "http://localhost:3001";

export default function ChallengeCard({ token, username, streak }) {
  const [challenge, setChallenge] = useState(null);     // current challenge or null
  const [leaderboard, setLeaderboard] = useState([]);
  const [newName, setNewName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState("idle"); // "idle" | "create" | "join"

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  useEffect(() => {
    fetchMy();
  }, []);

  async function fetchMy() {
    try {
      const res = await fetch(`${API}/challenge/my`, { headers });
      if (res.ok) {
        const data = await res.json();
        setChallenge(data.challenge);
        if (data.challenge) fetchLeaderboard();
      }
    } catch { /* backend unreachable */ }
  }

  async function fetchLeaderboard() {
    try {
      const res = await fetch(`${API}/challenge/leaderboard`, { headers });
      if (res.ok) setLeaderboard(await res.json());
    } catch { /* ignore */ }
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!newName.trim()) { setError("Enter a challenge name."); return; }
    setLoading(true); setError("");
    try {
      const res = await fetch(`${API}/challenge/create`, {
        method: "POST",
        headers,
        body: JSON.stringify({ name: newName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setChallenge(data.challenge);
      setNewName("");
      setView("idle");
      fetchLeaderboard();
    } catch (err) { setError(err.message); }
    setLoading(false);
  }

  async function handleJoin(e) {
    e.preventDefault();
    if (!joinCode.trim()) { setError("Enter the challenge code."); return; }
    setLoading(true); setError("");
    try {
      const res = await fetch(`${API}/challenge/join`, {
        method: "POST",
        headers,
        body: JSON.stringify({ code: joinCode.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setChallenge(data.challenge);
      setJoinCode("");
      setView("idle");
      fetchLeaderboard();
    } catch (err) { setError(err.message); }
    setLoading(false);
  }

  // ─── Not in a challenge ────────────────────────────────────────────────────
  if (!challenge) {
    return (
      <section className="card challenge-card">
        <h2>🏆 Challenge</h2>

        {view === "idle" && (
          <div className="challenge-actions">
            <button className="ch-btn primary" onClick={() => { setView("create"); setError(""); }}>
              + Create Challenge
            </button>
            <button className="ch-btn secondary" onClick={() => { setView("join"); setError(""); }}>
              Enter Code
            </button>
          </div>
        )}

        {view === "create" && (
          <form onSubmit={handleCreate} className="ch-form">
            <input
              className="ch-input"
              placeholder="Challenge name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
            />
            {error && <p className="ch-error">{error}</p>}
            <div className="ch-row">
              <button className="ch-btn primary" type="submit" disabled={loading}>
                {loading ? "Creating…" : "Create"}
              </button>
              <button className="ch-btn ghost" type="button" onClick={() => setView("idle")}>Cancel</button>
            </div>
          </form>
        )}

        {view === "join" && (
          <form onSubmit={handleJoin} className="ch-form">
            <input
              className="ch-input code-input"
              placeholder="Enter code (e.g. AB12CD)"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              maxLength={6}
              autoFocus
            />
            {error && <p className="ch-error">{error}</p>}
            <div className="ch-row">
              <button className="ch-btn primary" type="submit" disabled={loading}>
                {loading ? "Joining…" : "Join"}
              </button>
              <button className="ch-btn ghost" type="button" onClick={() => setView("idle")}>Cancel</button>
            </div>
          </form>
        )}
      </section>
    );
  }

  // ─── In a challenge — show leaderboard ────────────────────────────────────
  return (
    <section className="card challenge-card">
      <div className="ch-header">
        <h2>🏆 {challenge.name}</h2>
        <span className="ch-code-badge">Code: <strong>{challenge.code}</strong></span>
      </div>
      <p className="ch-subtitle">Share the code with friends to invite them.</p>

      <div className="leaderboard">
        {leaderboard.length === 0 && (
          <p className="empty-msg">Only you so far — share the code!</p>
        )}
        {leaderboard.map((member, idx) => {
          const isMe = member.username === username;
          const isFirst = idx === 0;
          return (
            <div
              key={member.username}
              className={`lb-row ${isFirst ? "lb-gold" : ""} ${isMe ? "lb-me" : ""}`}
            >
              <span className="lb-rank">
                {isFirst ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`}
              </span>
              <span className="lb-name">
                {member.username}
                {isMe && <span className="lb-you-tag">you</span>}
              </span>
              <span className="lb-streak">🔥 {member.streak}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
