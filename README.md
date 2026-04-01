# zorvyn-finance-api

A production-ready **Finance Data Processing and Access Control REST API** built for Zorvyn FinTech. It provides role-based access control (RBAC) across financial records and a live analytics dashboard, designed to power the Zorvyn finance dashboard.

---

## Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Runtime     | Node.js 18+                         |
| Framework   | Express.js                          |
| Database    | MySQL 8+ (`mysql2/promise` pool)    |
| Auth        | JWT (`jsonwebtoken`) + `bcryptjs`   |
| Validation  | `express-validator`                 |
| Security    | `helmet`, `cors`, `express-rate-limit` |
| Testing     | Jest + Supertest                    |
| Dev tool    | `nodemon`                           |

> **No ORM** — raw, parameterised SQL throughout for explicitness and auditability.

---

## Engineering Philosophy

This project was built with a focus on **clean architecture, explicitness, and practical engineering**, purposefully avoiding over-engineering and unnecessary complexity while adhering to production-ready patterns:

1. **Separation of Concerns:** The application strictly separates routing (`routes/`), request validation (`validators/`), controller orchestration (`controllers/`), and core business/database logic (`services/`). This keeps controllers extremely thin and makes the service layer completely reusable.
2. **Predictable Abstractions:** Boilerplate `try/catch` logic is moved into a centralized `asyncHandler`. Consistent JSON responses are enforced globally via custom response standardizers (`utils/response.js`), and database pool management is managed as a singleton (`config/db.js`).
3. **Transparent Data Access:** The decision to forego an ORM in favor of raw, parameterised SQL (via `mysql2/promise`) demonstrates explicit control over query efficiency, table joins, and schema enforcement—without the "magic" of an ORM abstracting away the underlying operations.
4. **Security by Design:** Key routes are protected by a two-layer guard: first verifying JWT validity (`auth.middleware.js`) and then establishing Role-Based Access Control (`rbac.middleware.js`). Input validation runs before any controller logic executes, and passwords are comprehensively hashed.

---

## Setup Instructions

```bash
git clone <repo-url>
cd zorvyn-finance-api
npm install
cp .env.example .env        # fill in your MySQL credentials (see table below)
```

Create the database in MySQL:

```sql
CREATE DATABASE zorvyn_finance;
```

Then run migrations and seed:

```bash
npm run migrate    # creates all 4 tables
npm run seed       # inserts demo users, categories, and 50 financial records
npm run dev        # starts on PORT from .env (default 3000)
```

---

## Environment Variables

| Variable        | Description                                    | Default         |
|-----------------|------------------------------------------------|-----------------|
| `PORT`          | HTTP port the server binds to                  | `3000`          |
| `NODE_ENV`      | `development` or `production`                  | `development`   |
| `DB_HOST`       | MySQL host                                     | `localhost`     |
| `DB_PORT`       | MySQL port                                     | `3306`          |
| `DB_USER`       | MySQL username                                 | `root`          |
| `DB_PASSWORD`   | MySQL password                                 | *(empty)*       |
| `DB_NAME`       | MySQL database name                            | `zorvyn_finance`|
| `JWT_SECRET`    | Secret key used to sign/verify JWTs            | *(required)*    |
| `JWT_EXPIRES_IN`| JWT expiry duration (e.g. `7d`, `24h`)         | `7d`            |

---

## API Endpoints

### Auth — public, no token required

| Method | Path                  | Body                                        | Response              |
|--------|-----------------------|---------------------------------------------|-----------------------|
| POST   | `/api/auth/register`  | `{ name, email, password, role? }`          | `{ token, user }`     |
| POST   | `/api/auth/login`     | `{ email, password }`                       | `{ token, user }`     |

Rate-limited: **100 requests per 15 minutes per IP**.

---

### Users — `admin` only

| Method | Path                      | Body / Query | Response           |
|--------|---------------------------|--------------|--------------------|
| GET    | `/api/users`              | `?page&limit`| Paginated user list|
| GET    | `/api/users/:id`          | —            | Single user object |
| PATCH  | `/api/users/:id/role`     | `{ role }`   | Updated user       |
| PATCH  | `/api/users/:id/status`   | `{ status }` | Updated user       |

---

### Financial Records — protected

| Method | Path              | Access                    | Body / Query params                                                                 |
|--------|-------------------|---------------------------|-------------------------------------------------------------------------------------|
| GET    | `/api/records`    | viewer, analyst, admin    | `?type`, `?category_id`, `?from`, `?to`, `?search`, `?page`, `?limit`              |
| GET    | `/api/records/:id`| viewer, analyst, admin    | —                                                                                   |
| POST   | `/api/records`    | admin only                | `{ amount, type, category_id?, date, notes? }`                                      |
| PUT    | `/api/records/:id`| admin only                | `{ amount?, type?, category_id?, date?, notes? }` (partial update)                  |
| DELETE | `/api/records/:id`| admin only                | Soft-delete — sets `is_deleted=1`, logs to `audit_log`, returns 200                 |

Search (`?search=keyword`) matches against `notes` and `category name` using `LIKE '%keyword%'`.

---

### Dashboard — protected

| Method | Path                           | Access                 | Query params         | Response shape                                         |
|--------|--------------------------------|------------------------|----------------------|--------------------------------------------------------|
| GET    | `/api/dashboard/summary`       | viewer, analyst, admin | —                    | `{ total_income, total_expenses, net_balance, total_records }` |
| GET    | `/api/dashboard/by-category`   | viewer, analyst, admin | —                    | `[{ category, type, total, count }]`                   |
| GET    | `/api/dashboard/trends`        | analyst, admin         | `?period=monthly\|weekly` | `[{ period_label, income, expenses, net }]`       |
| GET    | `/api/dashboard/recent`        | viewer, analyst, admin | `?limit=10`          | Last N records with category name joined               |

---

## Response Format

Every response uses the same envelope:

```json
// Success
{ "success": true, "message": "...", "data": { ... }, "pagination": { ... } }

// Error
{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }
```

---

## Role Permissions

| Route Group              | viewer | analyst | admin |
|--------------------------|:------:|:-------:|:-----:|
| GET /records             | ✓      | ✓       | ✓     |
| POST / PUT / DELETE      | ✗      | ✗       | ✓     |
| dashboard/summary        | ✓      | ✓       | ✓     |
| dashboard/by-category    | ✓      | ✓       | ✓     |
| dashboard/recent         | ✓      | ✓       | ✓     |
| dashboard/trends         | ✗      | ✓       | ✓     |
| User management          | ✗      | ✗       | ✓     |

> Inactive accounts are rejected at JWT verification with **403 Account is inactive**.

---

## Demo Credentials

Inserted by `npm run seed`:

| Email                  | Password      | Role     |
|------------------------|---------------|----------|
| `admin@zorvyn.com`     | `Admin@123`   | admin    |
| `analyst@zorvyn.com`   | `Analyst@123` | analyst  |
| `viewer@zorvyn.com`    | `Viewer@123`  | viewer   |

---

## Running Tests

Tests are integration tests that require a running MySQL database. Ensure `npm run migrate` and `npm run seed` have been executed first, then:

```bash
npm test
```

Jest runs all three suites serially (`--runInBand`) to avoid shared-state race conditions.

---

## Live API URL

```
https://<your-render-deployment>.onrender.com
```

Deploy to [Render](https://render.com) by connecting the repository, setting the environment variables from `.env.example`, and using `npm start` as the start command.

---

## Assumptions

- **Soft delete** preserves the full audit trail — `is_deleted = 1` rather than a hard `DELETE`.
- **`category_id` is optional** on record creation; records without a category display as "Uncategorised" in dashboard queries.
- **Roles are assigned at registration**; only an admin can change them post-registration.
- **Inactive users** are blocked at JWT verification (403) — even with a valid, non-expired token.
- **Trends** default to monthly grouping when `?period` is omitted.
- **CORS allows all origins** — suitable for assessment scope; restrict in production.
- **No refresh tokens** — out of scope for this assessment.

---

## Tradeoffs

| Decision | Rationale |
|----------|-----------|
| Raw SQL over ORM | Explicitness — reviewers can read exactly what executes against the DB |
| `express-validator` over Joi | Lower dependency footprint; tightly integrated with Express middleware chain |
| Single JWT secret | Simplicity — no key rotation needed for assessment scope |
| Pool singleton in `config/db.js` | Prevents connection leaks; single source of truth for DB config |
| Audit logging in service layer | Decouples audit concerns from HTTP transport; works if service is called from tests or scripts |
