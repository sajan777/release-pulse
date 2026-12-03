# ReleasePulse

Full-stack AI Incident & Release Copilot with a decoupled **React + TypeScript + Vite** frontend and **Node.js + Express + TypeScript + Drizzle + PostgreSQL** backend.

## Structure

- `frontend/` — React + TypeScript + Vite UI (proxies `/api` and `/health` to `http://localhost:3001` in dev)
- `backend/` — Node.js + Express + TypeScript API server, Drizzle ORM (`users`, `threads`, `messages`, `tool_call_logs`), and `src/agent/` for the Week 2+ tool-calling agent loop

## Running Locally

1. **Backend (`localhost:3001`)**
   ```bash
   cd backend
   npm install
   npm run dev
   ```
2. **Frontend (`localhost:5173`)**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
