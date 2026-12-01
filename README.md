# CODLY — Full-Stack Educational Platform (LMS)

**Tagline:** Code Your Future. Create Your Success.

A complete, production-oriented bilingual (English / Arabic with full RTL) Learning Management System built on **React + TypeScript + Vite**, **Node.js + Express + Socket.IO**, **PostgreSQL + Prisma ORM**, and **Redis**.

## Implemented Architecture
- **7 Complete Role Portals**: Super Admin, Admin, Instructor, Teaching Assistant, Student, Parent/Guardian, and Support Agent.
- **Public Website**: Homepage, All Courses, Categories, Course Details, Learning Paths, Instructors Directory & Profiles, Pricing & Subscriptions, Free Courses, Blog & Articles, FAQ, Help Center, Contact Us, Terms, Privacy, Refund Policy, Certificate Verification, and Auth flows.
- **Real-Time Cross-Dashboard Integration**: Powered by PostgreSQL transactions + Socket.IO event synchronization. Course approvals, student enrollments, assignment submissions, instructor grading, live class rescheduling, and automatic certificate generation update all connected dashboards live.
- **Security**: Argon2/bcrypt password hashing, JWT access + rotating refresh tokens, RBAC + resource-ownership middleware, Zod validation, rate limiting, audit logging, and isolated code execution adapter.

## Quick Start
1. Start infrastructure:
   ```bash
   docker compose up -d
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment:
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
   Set a unique `SEED_PASSWORD` in `server/.env` before running the seed command.
   The server needs a reachable PostgreSQL database before it can serve dashboard requests. If the admin dashboard reports that the API is unreachable, start the backend and confirm `DATABASE_URL` in `server/.env`.
4. Initialize database & seed all 7 roles + courses:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   npm run prisma:seed
   ```
   The initial migration is a baseline for an empty PostgreSQL database. If your database already contains tables or data, inspect and baseline it before applying this migration; do not reset it.
5. Start backend & frontend:
   ```bash
   npm run dev
   ```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000/api/v1`

## Deployment (Vercel + Render)

The frontend is deployed on Vercel and the Express/Socket.IO backend on Render.

1. Create a Render Blueprint from this repository using `render.yaml`. Set the prompted `DATABASE_URL` to a reachable MySQL database, `REDIS_URL` to a reachable Redis instance, and `CLIENT_URL` to the deployed Vercel origin (without a trailing slash). Render generates the JWT secrets.
2. Set `VITE_API_URL` in the Vercel project to the public Render backend URL (without a trailing slash), then redeploy the frontend. This configures both API requests and Socket.IO to connect directly to Render.
3. Apply database migrations against the production database with `npm run prisma:migrate:deploy -w server` before using the application.

New student and instructor registrations remain pending until an administrator approves them. Administrators can review applications, manage account status, and create approved instructor or student accounts from the admin dashboard.

## Development Seed Accounts

The seed creates local development accounts. Their password is the `SEED_PASSWORD` value from `server/.env`; choose a unique value and do not use these accounts in production.

- **Super Admin**: `superadmin@codly.io`
- **Admin**: `admin@codly.io`
- **Instructor**: `instructor@codly.io`
- **Teaching Assistant**: `ta@codly.io`
- **Student**: `student@codly.io`
- **Parent / Guardian**: `parent@codly.io` (Linked to `student@codly.io`)
- **Support Agent**: `support@codly.io`
