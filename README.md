# EduAI Pakistan

EduAI Pakistan is a study companion for Pakistani university and entry-test students. It combines an AI tutor, a step-by-step homework assistant, learning paths, timed mock tests and progress analytics in one dark, responsive web app.

The project runs completely on your machine with **no paid services required**. The default setup uses the built-in local tutor and a SQLite database. Firebase Firestore and optional OpenAI/Gemini keys can be enabled later without changing the frontend.

### Live demo (no setup needed)

Open **<https://sajaullah.github.io/eduai-pakistan/>** in any browser. It runs a static demo version (with local browser storage) so the full UI can be explored without Python. Sign in with demo@eduai.pk / demo12345, or register a new account.


---

## Quick start

### Windows (recommended)

Double-click **`run.bat`** in the project root. It starts the server and prints the local URL.

### Manual start

Open PowerShell in the project root and run:

```powershell
python backend\app.py
```

Then open **<http://127.0.0.1:8000>**.

| Item | Value |
|---|---|
| Server | `http://127.0.0.1:8000` (or `http://localhost:8000`) |
| Demo email | `demo@eduai.pk` |
| Demo password | `demo12345` |
| Python | 3.10 or newer (tested with 3.15) |
| Dependencies | None — Python standard library only |
| Node.js | Not required to run the app |

> If port 8000 is busy, set another port first: `$env:PORT=8080; python backend\app.py`

---

## What you can do

| Page | Route | Purpose |
|---|---|---|
| Landing | `/` | Product overview, features and calls to action |
| Login | `/login` | Email/password sign-in with validation |
| Register | `/register` | Create a student account with study details |
| Dashboard | `/dashboard` | Greeting, streak, tasks, recent activity and quick actions |
| AI Tutor | `/tutor` | Multi-chat tutor with English/Urdu answers and message history |
| Homework | `/homework` | Type a question or upload a photo, then get worked steps |
| Learning Path | `/learning` | Filterable modules, completion tracking and progress |
| Mock Tests | `/exam` | Timed five-question tests, scoring and answer review |
| Analytics | `/analytics` | Score trends, subject performance, activity feed and insights |

### Core features

- **AI tutor** — curated local knowledge base for common CS, maths, physics, biology, writing and exam-prep topics. Answers include definitions, examples and exam tips.
- **Homework assistant** — solves quadratics and arithmetic, formats full working, and accepts photos (PNG/JPG/WEBP/GIF, max 4 MB).
- **Learning paths** — modules can be marked complete or reopened; progress updates immediately.
- **Mock tests** — questions are fetched per subject, answers stay in the browser until submission, and results include a per-question review.
- **Tasks and analytics** — daily tasks can be added, completed and deleted; analytics summarises sessions, scores, streaks and subjects.
- **Accounts** — PBKDF2 password hashing, HttpOnly session cookies, profile updates and password changes through the API.
- **Storage modes** — Firestore when credentials are present, otherwise local SQLite. The app never fails to start because Firebase is unavailable.
- **Responsive layout** — tested from 390 px phones up to desktop widths, with mobile sidebar, menu and chat-list toggles.

---

## Project structure

```text
Assignment # 01/
├── run.bat                     # One-click Windows launcher
├── README.md
├── prototype.pdf               # Original assignment prototype
├── frontend/                   # New app UI (HTML, CSS, JavaScript)
│   ├── index.html              # Landing page
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── tutor.html
│   ├── homework.html
│   ├── learning.html
│   ├── exam.html
│   ├── analytics.html
│   ├── css/
│   │   ├── app.css             # Shared dark app design system
│   │   └── landing.css         # Landing-page design system
│   ├── js/
│   │   ├── api.js              # Typed wrappers around the REST API
│   │   ├── ui.js               # Toasts, formatting and shared helpers
│   │   ├── shell.js            # Sidebar, topbar, auth guard and session state
│   │   ├── site.js             # Landing-page behaviour
│   │   ├── auth.js             # Shared auth-page behaviour
│   │   ├── login.js
│   │   ├── register.js
│   │   ├── dashboard.js
│   │   ├── tutor.js
│   │   ├── homework.js
│   │   ├── learning.js
│   │   ├── exam.js
│   │   └── analytics.js
│   └── assets/                 # Logo and favicon
├── backend/                    # Python server and data layer
│   ├── app.py                  # HTTP server, routing and API handlers
│   ├── ai.py                   # Local tutor, homework solver, AI providers
│   ├── auth.py                 # Password hashing, sessions and user helpers
│   ├── content.py              # Tutor topics, learning modules and exam bank
│   ├── seed.py                 # Demo account and starter data
│   ├── storage.py              # Store interface + SQLite implementation
│   ├── firebase_store.py       # Zero-dependency Firestore REST adapter
│   ├── config.py               # Paths, .env loading and settings
│   ├── utils.py                # IDs, dates, JSON and validation helpers
│   ├── requirements.txt        # Explains that no packages are required
│   ├── .env.example            # Environment template
│   └── firebase-service-account.example.json
├── Dashboard/                  # Original assignment prototype folders
├── Front page/                 # (kept unchanged)
├── Homework Assistant/
├── Ai Chart Box/
├── login/
└── Registration/
```

> The original prototype folders are preserved exactly as supplied. All new application code lives in `frontend/`, `backend/`, and the root support files.

---

## How it works

The backend is a small `ThreadingHTTPServer` application built on the Python standard library. It:

1. Serves the static frontend from `frontend/`.
2. Exposes a JSON API under `/api/`.
3. Stores users, chats, homework, tasks, exam attempts and progress in the configured store.
4. Runs seed logic at startup so the demo account and starter content always exist.

Passwords are hashed with **PBKDF2-HMAC-SHA256** and 240,000 iterations. Browser sessions use an HttpOnly, SameSite=Lax cookie. The backend never returns password hashes to the client.

### Local data

By default, data is written to:

```text
backend/data/eduai.db       # SQLite database
backend/data/uploads/       # Homework photos
```

### Reset demo data

Stop the server, delete the database, then start it again:

```powershell
Remove-Item backend\data\eduai.db* -Force
python backend\app.py
```

Fresh demo data is seeded automatically. Uploaded photos can also be cleared from `backend\data\uploads\`.

---

## Firebase Firestore setup (optional)

The app works without Firebase. To switch storage to Firestore:

1. Create a Firebase project and enable **Firestore**.
2. In the Firebase console, open **Project settings → Service accounts → Generate new private key**.
3. Save the downloaded JSON as:

   ```text
   backend/firebase-service-account.json
   ```

   Or point to it from `backend/.env`:

   ```env
   FIREBASE_SERVICE_ACCOUNT=C:\path\to\service-account.json
   ```

4. Restart the server. Look for this line in the terminal:

   ```text
   [EduAI] Database: Firebase Firestore (your-project-id)
   ```

If the credentials are missing or invalid, the server prints a warning and falls back to SQLite. Check `GET /api/health` to see the active `storage` value.

Firestore collections use the prefix `eduai_` by default (for example `eduai_users`). Change it with:

```env
FIREBASE_COLLECTION_PREFIX=eduai
```

> The adapter talks to the Firestore REST API directly and signs requests with the service account's private key. `firebase-admin` is not required.

---

## Optional AI providers

Without a key, the app uses the built-in local tutor. To use a live model, copy `backend/.env.example` to `backend/.env` and set one of:

**OpenAI**

```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

**Google Gemini**

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.0-flash
```

Restart the server after editing `.env`. If a live request fails, the tutor automatically falls back to the local answer. `GET /api/health` shows whether the active provider is live.

---

## API overview

All authenticated endpoints use the session cookie set by login/registration.

| Method | Endpoint | What it does |
|---|---|---|
| `GET` | `/api/health` | App version, active storage and AI provider |
| `POST` | `/api/auth/register` | Create an account and start a session |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Clear the session cookie |
| `GET` | `/api/auth/session` | Lightweight signed-in check (no 401 for guests) |
| `GET` | `/api/auth/me` | Full profile and plan usage |
| `PATCH` | `/api/auth/me` | Update name or study details |
| `POST` | `/api/auth/password` | Change password |
| `GET` | `/api/dashboard` | Tasks, stats, recent chats and activity |
| `GET` | `/api/analytics` | Score trend, subject performance and insights |
| `GET` | `/api/chats` | List tutor chats |
| `POST` | `/api/chats` | Create a chat (uses one free session) |
| `GET` | `/api/chats/{id}` | Chat with messages |
| `PATCH` | `/api/chats/{id}` | Rename a chat |
| `DELETE` | `/api/chats/{id}` | Delete a chat |
| `POST` | `/api/chats/{id}/messages` | Send a message and receive the tutor reply |
| `GET` | `/api/homework` | Recent homework solutions |
| `POST` | `/api/homework/solve` | Solve text and/or a base64 image |
| `GET` | `/api/homework/{id}` | One saved solution |
| `GET` | `/api/tasks?date=YYYY-MM-DD` | Tasks for a day |
| `POST` | `/api/tasks` | Add a task |
| `PATCH` | `/api/tasks/{id}` | Complete or rename a task |
| `DELETE` | `/api/tasks/{id}` | Delete a task |
| `GET` | `/api/learning` | Modules, completed count and percentage |
| `POST` | `/api/learning/{id}/complete` | Mark a module complete or undo it |
| `GET` | `/api/exam/subjects` | Subjects with available questions |
| `GET` | `/api/exam/questions?subject=...` | Five questions and the time limit |
| `POST` | `/api/exam/submit` | Submit answers and receive a review |

### Plan limits

The free plan allows **10 tutor chat sessions**. Creating a chat consumes one session; sending messages inside an existing chat does not. Homework and mock tests are unlimited. When the limit is reached, chat creation returns HTTP `402` with a `plan_limit` error that the UI displays clearly.

---

## Configuration reference

Settings are read from `backend/.env` or the environment. See `backend/.env.example` for the full list.

| Variable | Default | Description |
|---|---|---|
| `HOST` | `127.0.0.1` | Bind address |
| `PORT` | `8000` | HTTP port |
| `DEBUG` | `true` | Include tracebacks in server logs |
| `SESSION_DAYS` | `30` | Session cookie lifetime |
| `MAX_BODY_BYTES` | `8388608` | Max JSON request body |
| `MAX_UPLOAD_BYTES` | `4194304` | Max homework image size (4 MB) |
| `FIREBASE_SERVICE_ACCOUNT` | — | Path to service-account JSON, or raw JSON |
| `GOOGLE_APPLICATION_CREDENTIALS` | — | Standard Google credentials path |
| `FIREBASE_PROJECT_ID` | — | Optional project override |
| `FIREBASE_COLLECTION_PREFIX` | `eduai` | Firestore collection prefix |
| `AI_PROVIDER` | `auto` | `auto`, `local`, `openai` or `gemini` |
| `OPENAI_API_KEY` | — | Enables the OpenAI provider |
| `OPENAI_MODEL` | `gpt-4o-mini` | OpenAI model name |
| `GEMINI_API_KEY` | — | Enables the Gemini provider |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Gemini model name |
| `AI_TIMEOUT` | `45` | Live AI request timeout in seconds |

---

## Troubleshooting

**The page will not load**
- Make sure the terminal still shows the server running.
- Open <http://127.0.0.1:8000/api/health> directly.
- If the port is busy, set `PORT` to another value and restart.

**The browser shows an old design or old JavaScript**
- Hard-refresh with `Ctrl+F5`.
- Static files are served with `Cache-Control: no-cache`, so a normal refresh should be enough once the server is restarted.

**Firebase keeps falling back to SQLite**
- Confirm the JSON file is valid and belongs to the same project.
- Make sure the service account has Firestore access.
- Check the exact warning printed in the terminal at startup.

**The tutor gives a general answer**
- The local tutor matches keywords from `backend/content.py`. Ask with the topic name, for example "Explain binary search tree" or "Compare merge sort and quick sort".
- For exact working, include the equation or values, for example "Solve x² - 5x + 6 = 0".
- Add an OpenAI or Gemini key for open-ended questions.

**Image upload is rejected**
- Use PNG, JPG, WEBP or GIF under 4 MB.
- If only a photo is supplied without text, the app stores the image and asks you to type the question for the most accurate solution.

**Forgot the demo password**
- Demo credentials are fixed in `backend/seed.py`: `demo@eduai.pk` / `demo12345`.
- Delete `backend/data/eduai.db*` and restart to reseed the account.

---

## Notes for evaluation

- The original prototype folders are untouched.
- No build step is needed: the frontend is plain HTML, CSS and JavaScript.
- The backend intentionally avoids third-party packages so the project runs offline.
- Firebase credentials and live AI keys are **not included**. The local fallback is fully functional and is the default experience.
- The app has been browser-tested across the main flows: registration, login, tasks, tutor chat, homework with image upload, learning progress, mock tests, analytics and responsive layouts.
