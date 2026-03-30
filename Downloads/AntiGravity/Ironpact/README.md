# 💪 Discipline Tracker

A simple full-stack web app to log your daily gym, protein, and sleep habits.

**Stack:** Node.js + Express (backend) · React + Vite (frontend)

---

## 🚀 How to Run

### 1. Start the Backend

```bash
cd backend
npm install       # only needed once
npm start
```

Backend will run at → **http://localhost:3001**

---

### 2. Start the Frontend

Open a **new terminal tab**, then:

```bash
cd frontend
npm install       # only needed once
npm run dev
```

Frontend will run at → **http://localhost:5173**

---

## 📡 API Routes

### Public
| Method | Route        | Description                        |
|--------|--------------|------------------------------------|
| GET    | `/`          | Returns "Backend running"          |
| POST   | `/register`  | Create account (username, password) |
| POST   | `/login`     | Login → returns JWT token          |

### Protected (requires `Authorization: Bearer <token>` header)
| Method | Route   | Description                          |
|--------|---------|--------------------------------------|
| GET    | `/me`   | Returns logged-in user info          |
| POST   | `/save` | Saves a tracker entry for this user  |
| GET    | `/data` | Returns this user's saved entries    |

### Example: Login response
```json
{ "message": "Login successful!", "token": "<jwt>" }
```

---

## 📁 Project Structure

```
Ironpact/
├── backend/
│   ├── server.js       ← Express server
│   └── package.json
└── frontend/
    ├── src/
    │   ├── App.jsx     ← Main React component
    │   ├── App.css     ← Styles
    │   └── main.jsx
    └── vite.config.js
```

> ⚠️ Data is stored **in-memory** — it resets every time the backend restarts.
