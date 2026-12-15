# PulseCare — RPM Full-Stack CRUD Starter

A responsive Remote Patient Monitoring dashboard built with React + Vite, Node/Express, and PostgreSQL on Supabase. The major CRUD table in this starter is `vital_reading`; `patient` and `device` are read-only lookup tables.

> **Important schema note:** This project uses a provisional schema because the group's exact `db_project.sql` was not provided. Before using it for submission, compare `database/supabase_schema.sql` and every query in `server/index.js` with your group's real schema. Rename fields/tables as needed. Do not replace your actual database project with this sample schema.

## Features
- List vital readings newest first, with patient/device names from JOINs
- Search by patient name or reading ID
- View full record details
- Add, edit, and delete with confirmation
- Browser and server-side validation
- Loading, empty, error, and success states
- Responsive dashboard layout and labeled form controls
- Parameterized PostgreSQL queries (`$1`, `$2`, …)

## Requirements
- Node.js 20 or later
- npm
- Supabase project (PostgreSQL)
- VS Code (recommended)

## 1. Set up the database
1. Create a Supabase project.
2. Open **SQL Editor** and run `database/supabase_schema.sql` only if it matches the schema you intend to use.
3. Import your group's existing patient, device, and vital-reading data. Import lookup tables before `vital_reading`.
4. Ensure the major table has at least 15 realistic rows as required by the assignment.
5. Copy the Supabase **Transaction pooler** connection string. Keep it private.

## 2. Configure environment variables
In `server/`, copy `.env.example` to `.env` and set your real connection string:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@YOUR_HOST:6543/postgres
CLIENT_URL=http://localhost:5173
PORT=3000
```

In `client/`, copy `.env.example` to `.env`:

```env
VITE_API_URL=http://localhost:3000
```

Never commit either `.env` file. The root `.gitignore` excludes them.

## 3. Install and run
Open a terminal in the project root:

```bash
npm install
npm run install:all
```

Start both apps in two terminals (or use the root command below).

**Terminal 1 — API**

```bash
cd server
npm install
npm run dev
```

API: `http://localhost:3000`  
Health check: `http://localhost:3000/api/health`

**Terminal 2 — React**

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

You can also run both from the root after installing the root dev dependency and both app dependencies:

```bash
npm run dev
```

## API routes
| Method | Route | Purpose |
|---|---|---|
| GET | `/api/vital-readings?q=` | List/search readings |
| GET | `/api/vital-readings/:id` | Read one reading |
| POST | `/api/vital-readings` | Create reading |
| PUT | `/api/vital-readings/:id` | Update reading |
| DELETE | `/api/vital-readings/:id` | Delete reading |
| GET | `/api/patients` | Patient dropdown lookup |
| GET | `/api/devices` | Device dropdown lookup |
| GET | `/api/health` | API/database health check |

## Validation rules in this starter
- Patient is required.
- Heart rate: 1–300 bpm.
- SpO₂: 0–100%.
- Temperature: 25–45 °C.
- Recorded date/time must be valid.
- IDs must be positive whole numbers.

Adjust these rules to the exact requirements and constraints in your database project.

## Deploy to Vercel
Deploy the API and client as two separate Vercel projects from the same Git repository.

### API project
- Root Directory: `server`
- Add environment variables: `DATABASE_URL` and `CLIENT_URL`
- Deploy, then test `https://YOUR-API.vercel.app/api/health`

### Client project
- Root Directory: `client`
- Add `VITE_API_URL=https://YOUR-API.vercel.app` (no trailing slash and no `/api`)
- Deploy
- Update the API project's `CLIENT_URL` to the deployed client URL, then redeploy the API.

## Before submission
- Replace the provisional schema with the group's actual converted PostgreSQL schema.
- Include the original MySQL export as `database/db_project.sql`.
- Update this README with team names/roles, actual table structure, schema changes, deployed URLs, and screenshots.
- Test all CRUD routes, invalid input, 404 handling, and the 360px mobile layout.
- Add commits from every group member.
- Each member should write their own 200–300 word reflection.

## Dashboard Screenshot
![alt text](<Screenshot 2026-12-15 105151.png>)

## Form Screenshot
![alt text](image.png)

## Delete Confirmation Screenshot
![alt text](image-1.png)

