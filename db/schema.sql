DROP TABLE IF EXISTS expenses;
DROP TABLE IF EXISTS categories;

CREATE TABLE categories (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE expenses (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  currency VARCHAR(3) NOT NULL CHECK (currency IN ('KZT', 'USD', 'EUR')),
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  date DATE NOT NULL,
  note VARCHAR(200) NOT NULL DEFAULT '',
  is_recurring BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE UNIQUE INDEX unique_recurring_expense
  ON expenses (category_id, currency, amount, LOWER(note))
  WHERE is_recurring = TRUE;
