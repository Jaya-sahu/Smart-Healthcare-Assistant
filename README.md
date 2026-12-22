# Smart-Hospital Web Application

A full-stack modern hospital and patient portal platform built with React + Vite on the frontend and Node.js + Express + MongoDB on the backend.

---

## 🚀 Running the Full Stack (Dual Terminal Workflow)

To run the complete Smart-Hospital application locally with full API connectivity, run the backend and frontend in two separate terminal windows:

### Terminal 1: Backend Server (Port 5000)
```powershell
# Navigate into the server directory
cd server

# Install backend dependencies (if not already installed)
npm install

# Start the Express API server with MongoDB connection
npm run dev
```
*The backend API server will boot on `http://localhost:5000` with MongoDB connection verified.*

---

### Terminal 2: Frontend Vite Dev Server (Port 5173)
```powershell
# In the project root directory (E:\Smart-Hospital)
npm run dev
```
*The Vite development server will start on `http://localhost:5173`.*

---

## 🔄 Vite Development Proxy (Phase 5)

The frontend is configured with a development proxy in `vite.config.js`:
- Any request originating from the browser starting with `/api` (e.g. `/api/health`, `/api/auth/login`, `/api/appointments`, `/api/records`) is automatically proxied to `http://localhost:5000`.
- **No Path Rewrite:** The `/api` prefix is preserved directly, matching the Express backend route structure.
- **Same-Origin Benefits:** Browsers communicate seamlessly with `http://localhost:5173/api/*` without cross-origin pre-flight restrictions during local development.

### Quick Proxy Verification
With both servers running:
- Direct Backend: `http://localhost:5000/api/health`
- Proxied Frontend: `http://localhost:5173/api/health` (returns the backend health response via Vite proxy)

---

## 🛠 Available Scripts

### Root Frontend (`E:\Smart-Hospital`)
- `npm run dev` — Starts Vite dev server with HMR and proxy
- `npm run build` — Builds production frontend bundle to `dist/`
- `npm run lint` — Runs fast Oxlint code analysis
- `npm run preview` — Locally previews production build

### Backend (`E:\Smart-Hospital\server`)
- `npm run dev` — Starts backend server with nodemon auto-restart
- `npm start` — Starts backend server in standard Node environment
- See `server/README.md` for complete API documentation and test examples.
