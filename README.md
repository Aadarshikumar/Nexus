# Nexus

**Nexus** is a full-stack, real-time unified messaging platform that brings **human-to-human**, **1-on-1 AI**, and **hybrid (human + AI)** conversations together in a single interface.

---

## Features

- **Unified Conversations:** Create and participate in `human`, `ai`, and `hybrid` conversation threads.
- **Gemini-Powered AI Personas:** Chat with Google Gemini (`@google/generative-ai`) using selectable AI personalities (`assistant`, `mentor`, `creative`, and `analyst`).
- **Real-Time Messaging:** Instant message delivery, read/delivery statuses (`sent`, `delivered`, `read`), and live online presence powered by Socket.IO.
- **Authentication & User Management:** Email/password registration and login with JWT, plus Google OAuth configuration support.
- **Safety & Reliability:** Built-in user blocking, rate limiting, and Sentry monitoring on both frontend and backend.
- **Web Push Notifications:** Browser push notification support powered by `web-push`.
- **Interactive API Docs:** Built-in OpenAPI 3.0 / Swagger UI documentation at `/api/docs`.

---

## Tech Stack

### Frontend (`NexusFE`)
- **Framework:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS
- **State Management:** Zustand
- **Routing:** React Router v6
- **Real-Time & HTTP:** Socket.IO Client, Axios
- **Monitoring:** Sentry (`@sentry/react`)

### Backend (`NexusBE`)
- **Runtime & Framework:** Node.js, Express, TypeScript
- **Real-Time:** Socket.IO
- **Database & ORM:** PostgreSQL + Drizzle ORM (`drizzle-kit`, `postgres`)
- **AI Integration:** Google Generative AI (`@google/generative-ai`)
- **Auth & Security:** JWT (`jsonwebtoken`), `bcryptjs`, `cors`, rate limiting middleware
- **Notifications & Docs:** `web-push`, `swagger-ui-express`, Sentry (`@sentry/node`)

---

## Project Structure

```text
Nexus/
├── NexusBE/                 # Express + Socket.IO + Drizzle ORM backend
│   ├── scripts/             # Utility scripts (e.g., setup-ai-user.ts)
│   ├── src/
│   │   ├── config/          # Env, database, and Sentry configuration
│   │   ├── controllers/     # Route controllers
│   │   ├── db/              # Drizzle schema & SQL migrations
│   │   ├── docs/            # OpenAPI / Swagger specification
│   │   ├── middleware/      # Auth, error handling, and rate limiting
│   │   ├── routes/          # REST API route definitions
│   │   ├── services/        # Business logic & AI/push services
│   │   ├── socket/          # Socket.IO event handlers
│   │   ├── types/           # TypeScript types
│   │   ├── utils/           # Logger and helpers
│   │   └── server.ts        # Application entry point
│   ├── drizzle.config.ts
│   ├── run-migrations.sh
│   └── package.json
│
└── NexusFE/                 # React + Vite + Tailwind CSS frontend
    ├── public/
    ├── src/
    │   ├── components/      # UI components (Auth, Chat, Sidebar, AIPersonality, UserProfile, Common)
    │   ├── hooks/           # Custom React hooks
    │   ├── pages/           # Application pages (Login, Register, Chat, Profile, NotFound)
    │   ├── services/        # API, Socket.IO, push, and notification clients
    │   ├── stores/          # Zustand state stores
    │   ├── utils/           # Formatters and validators
    │   ├── App.tsx
    │   └── main.tsx
    ├── vite.config.ts
    └── package.json
```

---

## Prerequisites

- **Node.js** (v20 recommended) & **npm**
- **PostgreSQL** (running locally or hosted)
- **Google Gemini API Key**

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Aadarshikumar/Nexus.git
cd Nexus
```

### 2. Backend Setup (`NexusBE`)

```bash
cd NexusBE
npm install
cp .env.example .env
```

Update `NexusBE/.env` with your credentials:

```env
# Database (Required)
DATABASE_URL=postgresql://user:password@localhost:5432/nexus

# JWT (Required)
JWT_SECRET=your_jwt_secret_key_here_change_in_production

# Gemini AI (Required)
GEMINI_API_KEY=your_gemini_api_key_here

# Google OAuth (Optional)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Sentry (Optional)
SENTRY_DSN=your_sentry_dsn_here

# Server
PORT=3000
NODE_ENV=development

# Socket.IO
SOCKET_CORS_ORIGIN=http://localhost:5173
```

> **Optional (Web Push):** To enable Web Push notifications, also set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_EMAIL` in `NexusBE/.env`.

Run database migrations and create the AI system user:

```bash
npm run migrate
npm run setup:ai
```

*(Alternatively, with `DATABASE_URL` exported in your shell, you can run `./run-migrations.sh`.)*

Start the backend development server:

```bash
npm run dev
```

The backend will run on `http://localhost:3000`.

### 3. Frontend Setup (`NexusFE`)

In a new terminal window:

```bash
cd NexusFE
npm install
cp .env.example .env
```

Verify `NexusFE/.env`:

```env
VITE_API_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:3000
```

Start the frontend development server:

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## Available Scripts

### Backend (`NexusBE`)
| Command | Description |
| :--- | :--- |
| `npm run dev` | Start backend dev server with `ts-node` |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled production server (`dist/server.js`) |
| `npm run generate` | Generate Drizzle PostgreSQL migrations |
| `npm run migrate` | Apply Drizzle PostgreSQL migrations |
| `npm run setup:ai` | Seed the `Nexus AI` system user in the database |

### Frontend (`NexusFE`)
| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server (`localhost:5173`) |
| `npm run build` | Type-check and build production bundle |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint on `src/` |

---

## API & Documentation

Once the backend is running, you can explore the REST API and health endpoints:

- **Swagger UI:** `http://localhost:3000/api/docs`
- **OpenAPI JSON:** `http://localhost:3000/api/docs.json`
- **Health Check:** `http://localhost:3000/health`

Core API route groups:
- `/api/auth` — Registration, login, and authentication
- `/api/users` — User profiles and lookup
- `/api/conversations` — Human, AI, and hybrid conversations
- `/api/messages` — Messaging history and operations
- `/api/block` — User blocking management
- `/api/push` — Web Push notification subscriptions

