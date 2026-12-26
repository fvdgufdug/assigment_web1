# Personal Expense Tracker (Assignment 3 — PostgreSQL & External API)

Layered Express.js web application backed by PostgreSQL (`pg` + parameterized SQL) and Frankfurter exchange rates API.

## Setup

1. Create an empty PostgreSQL database `expense_tracker`.
2. Copy `.env.example` to `.env` and fill in your `DATABASE_URL`.
3. Run SQL scripts:
```bash
psql -U postgres -d expense_tracker -f db/schema.sql
psql -U postgres -d expense_tracker -f db/seed.sql
```
4. Install dependencies and start:
```bash
npm install
npm start
```

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/expenses | List expenses with `category`, `search`, `sort`, `order`, `page`, `limit` |
| GET | /api/expenses/stats | Summary statistics |
| GET | /api/expenses/:id | Get one expense by numeric ID |
| POST | /api/expenses | Create a new expense |
| PUT | /api/expenses/:id | Replace an existing expense |
| PATCH | /api/expenses/:id | Partially update an existing expense |
| DELETE | /api/expenses/:id | Delete an expense (204) |
| GET | /api/categories | List all categories |
| GET | /api/external?base=USD&to=EUR | Live exchange rate via Frankfurter API |
