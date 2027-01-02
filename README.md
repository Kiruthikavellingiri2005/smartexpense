# Smart Expense Splitter & Group Wallet

A full-stack fintech web application built with **React + Vite**, **Tailwind CSS**, **Node.js + Express.js**, **MongoDB (Mongoose)**, and **Chart.js**.

It helps teams, friends, trips, and households split shared expenses accurately, simplify debts with a greedy algorithm to minimize settlement transfers, generate UPI payment links, and track spending trends with interactive charts.

---

## Features Implemented

1. **Authentication**
   - Signup & Login pages with form validation.
   - Secure password hashing with `bcryptjs` (salt rounds: 12).
   - JWT token authentication (`jsonwebtoken`) protecting all private API routes.
   - Profile page to update your display name and UPI ID.

2. **Dashboard**
   - Total group expenses across all your groups.
   - Total amount paid by you upfront.
   - Amount to receive (owed to you).
   - Amount owed (your pending share).
   - Recent transactions table and pending simplified settlements.

3. **Group Management**
   - Create, edit, and delete groups (Trip, Home, Office, Event, Friends, Other).
   - Add members by email (auto-links registered users) or by name + optional UPI ID.
   - When someone later signs up with an email you already added, they automatically link to that group.
   - View full group details: members, expenses, individual net balances, simplified settlements, and settlement history.

4. **Expense Management**
   - Add, edit, and delete expenses with title, amount, payer, date, category, notes, and participants.
   - **Equal split** (with integer-paise rounding so shares always sum exactly to the total).
   - **Exact amount split** (validates that exact amounts equal the total expense).
   - **Percentage split** (validates that percentages add up to 100% and uses largest-remainder rounding).
   - Filter and search expenses by group, category, or title.

5. **Debt Simplification**
   - Computes individual net balance per member: `(total paid - total share owed + settled out - settled in)`.
   - Uses a **greedy debt simplification algorithm** that repeatedly matches the largest debtor with the largest creditor to minimize the number of settlement transfers.

6. **UPI Payment Links**
   - Generates standard `upi://pay?pa=<UPI_ID>&pn=<NAME>&am=<AMOUNT>&cu=INR&tn=<NOTE>` deep links using the payee's UPI ID and amount.
   - Includes copy-to-clipboard for both UPI ID and link, plus an "Open in UPI App" button.
   - **Important Disclaimer:** Automatic UPI payment verification is **not** implemented in this MVP. Opening a UPI link only launches your UPI app with prefilled details; confirm the payment manually in your bank/UPI app before recording a settlement.

7. **Analytics (Chart.js)**
   - Monthly spending breakdown bar chart (last 3, 6, or 12 months).
   - Category-wise expense doughnut chart and summary cards.
   - Filter charts across all groups or a single group.

---

## Project Structure

```text
smartexpense/
├── README.md
├── client/                     # React + Vite + Tailwind CSS frontend
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js          # Proxies /api to http://localhost:5000 in dev
│   ├── tailwind.config.js
│   └── src/
│       ├── api/client.js       # Axios instance with JWT interceptor
│       ├── context/AuthContext.jsx
│       ├── utils/              # Currency/date formatters & constants
│       ├── components/         # Layout, Sidebar, Topbar, Modals, StatCard, Toast
│       └── pages/              # Login, Signup, Dashboard, Groups, GroupDetail, Expenses, Settlements, Analytics, Profile
└── server/                     # Node.js + Express + MongoDB backend
    ├── .env.example
    ├── package.json
    └── src/
        ├── config/db.js        # MongoDB connection via Mongoose
        ├── models/             # User, Group, Expense, Settlement schemas
        ├── middleware/         # auth (JWT), validate, errorHandler
        ├── utils/              # splitCalculator, debtSimplifier, upi, groupAccess
        ├── controllers/        # REST API logic
        ├── routes/             # Express route definitions
        ├── tests/              # Unit tests & MongoDB-backed E2E API tests
        ├── app.js              # Express app setup
        └── server.js           # Entry point
```

---

## Beginner Step-by-Step Setup Guide

### Step 1: Check Prerequisites
Make sure you have:
- **Node.js** (version 18 or higher) — check by running `node -v`
- **MongoDB** — either:
  - **Option A (Easiest — Free Cloud):** [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)
  - **Option B (Local):** Install [MongoDB Community Server](https://www.mongodb.com/try/download/community)

### Step 2: Set up MongoDB (Option A: Free MongoDB Atlas)
1. Create a free account at MongoDB Atlas.
2. Create a free **M0** cluster.
3. Under **Database Access**, create a database user (username + password).
4. Under **Network Access**, allow your current IP address (or `0.0.0.0/0` for development).
5. Click **Connect** → **Drivers** → copy the connection string. It looks like:
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/smartexpense?retryWrites=true&w=majority
   ```
   Replace `<username>` and `<password>` with the user you created.

### Step 3: Install Dependencies
Open a terminal inside the project folder (`smartexpense`):

```bash
cd server
npm install
cd ../client
npm install
```

### Step 4: Create Environment Variables (`server/.env`)
1. Copy `server/.env.example` to a new file named `server/.env`:
   - On Windows PowerShell:
     ```powershell
     copy server\.env.example server\.env
     ```
2. Open `server/.env` and update these values:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string_here
   JWT_SECRET=a_long_random_secret_string_at_least_32_characters
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   NODE_ENV=development
   ```
   *(Never commit `.env` files to GitHub — `.gitignore` already excludes them.)*

### Step 5: Run the Backend Server
Open **Terminal 1**:
```bash
cd server
npm run dev
```
You should see:
```text
MongoDB connected: ...
Server running on http://localhost:5000
```

> **Quick Try (Without Setting Up MongoDB Yet):**  
> If you want to test the app immediately before creating a MongoDB Atlas account, you can run `npm run dev:demo` inside `server/`. It runs a temporary in-memory MongoDB engine (data clears when you stop the server). Use `npm run dev` with `server/.env` for real persistent storage.

### Step 6: Run the Frontend App
Open **Terminal 2**:
```bash
cd client
npm run dev
```
Open your browser and visit: **http://localhost:5173**

### Optional: Enable Group Videos (Supabase Storage)
The **Videos** feature uploads video files directly from the browser to **Supabase Storage** using signed URLs and stores metadata, likes, and comments in **MongoDB**:
1. Create a free project at [Supabase](https://supabase.com/).
2. Go to **Storage** → **New Bucket** → create a **private** bucket named `group-videos` (recommended so only group members receive signed playback URLs).
3. Go to **Project Settings** → **API** and copy:
   - **Project URL** → `SUPABASE_URL`
   - **service_role** secret key → `SUPABASE_SERVICE_ROLE_KEY` *(keep secret — backend only, never put in `client/`)*
4. Add these variables to `server/.env` (locally) and to **Render → Environment Variables** (production):
   ```env
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   SUPABASE_STORAGE_BUCKET=group-videos
   SUPABASE_STORAGE_PUBLIC=false
   ```

---

## Running Automated Tests

The backend includes both unit tests (split calculator, greedy debt simplification, UPI links) and a full MongoDB-backed end-to-end API test suite:

```bash
cd server
npm run test:unit
node --test src/tests/api.e2e.test.js
```

To verify the frontend production build:
```bash
cd client
npm run build
```

---

## REST API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/signup` | Public | Register new user |
| `POST` | `/api/auth/login` | Public | Log in and receive JWT |
| `GET` | `/api/auth/me` | JWT | Get current user profile |
| `PUT` | `/api/auth/profile` | JWT | Update name & UPI ID |
| `GET` | `/api/dashboard` | JWT | KPI summary, recent expenses & pending transfers |
| `GET` | `/api/groups` | JWT | List user's groups with spend & balance |
| `POST` | `/api/groups` | JWT | Create a new group |
| `GET` | `/api/groups/:groupId` | JWT | Group details, balances, expenses, simplified plan |
| `PUT` | `/api/groups/:groupId` | JWT | Update group details |
| `DELETE` | `/api/groups/:groupId` | JWT | Delete group (creator only) |
| `POST` | `/api/groups/:groupId/members` | JWT | Add member to group |
| `PUT` | `/api/groups/:groupId/members/:memberId` | JWT | Update member name/email/UPI ID |
| `DELETE` | `/api/groups/:groupId/members/:memberId` | JWT | Remove member (if not in expenses) |
| `GET` | `/api/expenses` | JWT | List/filter/search expenses |
| `POST` | `/api/expenses` | JWT | Create expense (`equal`, `exact`, `percentage`) |
| `PUT` | `/api/expenses/:expenseId` | JWT | Edit expense |
| `DELETE` | `/api/expenses/:expenseId` | JWT | Delete expense |
| `GET` | `/api/settlements` | JWT | All simplified plans + manual history |
| `POST` | `/api/settlements` | JWT | Record a manual (unverified) settlement |
| `DELETE` | `/api/settlements/:settlementId` | JWT | Delete a recorded settlement |
| `GET` | `/api/analytics` | JWT | Monthly & category spending breakdown |

---

## Common Troubleshooting

- **`MONGO_URI is not defined` or `Failed to connect to MongoDB`:**
  Make sure `server/.env` exists (copied from `server/.env.example`) and `MONGO_URI` points to a running local MongoDB server or valid MongoDB Atlas cluster. Check that your Atlas IP allowlist includes your computer.
- **CORS error in browser:**
  Ensure `CLIENT_URL` in `server/.env` matches the exact URL printed by Vite (default `http://localhost:5173`).
- **UPI link does not open on desktop:**
  Standard `upi://pay?...` links are handled by mobile UPI apps (GPay, PhonePe, Paytm, BHIM). On desktop browsers, copy the UPI ID or link to pay from your phone, and remember that payment verification is manual.
