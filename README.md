# Personal Expense Tracker

Backend assignment 1: a web server built only with Node.js built-in modules (no frameworks).

## Run

```
npm start
```

Open http://localhost:3000. Use `PORT=4000 npm start` to change the port. `npm run dev` restarts on file changes.

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/expenses | all expenses |
| GET | /api/expenses?category=food | filter by category |
| GET | /api/expenses/:id | one expense, 404 if not found |
| POST | /api/expenses | create expense, 201 or 400 |

Expense fields: `id` (server-generated), `amount` (number > 0), `currency` (KZT, USD, EUR), `category` (string), `date` (YYYY-MM-DD), `note` (string, optional), `isRecurring` (boolean, optional).

Errors always look like `{ "error": "message" }`. Wrong methods return 405 with an `Allow` header. Requests are logged to the terminal and `logs/requests.log`.
