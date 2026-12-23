# Personal Expense Tracker (Assignment 2 — Express.js)

Layered Express.js web application for tracking personal expenses with JSON file storage.

## Run

```bash
npm install
npm start
```

Open http://localhost:3000. Use `npm run dev` for auto-reload on file changes.

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/expenses | List expenses with `category`, `search`, `sort`, `order`, `page`, `limit` |
| GET | /api/expenses/stats | Summary statistics by currency and category |
| GET | /api/expenses/:id | Get one expense by ID |
| POST | /api/expenses | Create a new expense |
| PUT | /api/expenses/:id | Replace an existing expense |
| PATCH | /api/expenses/:id | Partially update an existing expense |
| DELETE | /api/expenses/:id | Delete an expense (204) |
