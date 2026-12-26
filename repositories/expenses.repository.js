import { pool } from '../config/db.js';

function mapRow(row) {
  return {
    id: row.id,
    amount: Number(row.amount),
    currency: row.currency,
    categoryId: row.category_id,
    category: row.category,
    date: row.date,
    note: row.note,
    isRecurring: row.is_recurring
  };
}

export async function findAll({ category, search } = {}) {
  const conditions = [];
  const params = [];

  if (category !== undefined && String(category).trim() !== '') {
    params.push(String(category).trim());
    conditions.push(`LOWER(c.name) = LOWER($${params.length})`);
  }

  if (search !== undefined && String(search).trim() !== '') {
    params.push(`%${String(search).trim()}%`);
    const p = `$${params.length}`;
    conditions.push(
      `(LOWER(e.note COLLATE "und-x-icu") LIKE LOWER(${p} COLLATE "und-x-icu") OR LOWER(c.name COLLATE "und-x-icu") LIKE LOWER(${p} COLLATE "und-x-icu") OR e.currency ILIKE ${p} OR TO_CHAR(e.date, 'YYYY-MM-DD') ILIKE ${p})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `
    SELECT e.id, e.amount, e.currency, e.category_id, c.name AS category,
           TO_CHAR(e.date, 'YYYY-MM-DD') AS date, e.note, e.is_recurring
    FROM expenses e
    JOIN categories c ON c.id = e.category_id
    ${whereClause}
    ORDER BY e.id ASC
  `;

  const { rows } = await pool.query(sql, params);
  return rows.map(mapRow);
}

export async function findById(id) {
  const { rows } = await pool.query(
    `SELECT e.id, e.amount, e.currency, e.category_id, c.name AS category,
            TO_CHAR(e.date, 'YYYY-MM-DD') AS date, e.note, e.is_recurring
     FROM expenses e
     JOIN categories c ON c.id = e.category_id
     WHERE e.id = $1`,
    [id]
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function insert({ amount, currency, categoryId, date, note, isRecurring }) {
  const { rows } = await pool.query(
    `INSERT INTO expenses (amount, currency, category_id, date, note, is_recurring)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [amount, currency, categoryId, date, note, isRecurring]
  );
  return findById(rows[0].id);
}

export async function updateById(id, { amount, currency, categoryId, date, note, isRecurring }) {
  const { rows } = await pool.query(
    `UPDATE expenses
     SET amount = $1, currency = $2, category_id = $3, date = $4, note = $5, is_recurring = $6
     WHERE id = $7
     RETURNING id`,
    [amount, currency, categoryId, date, note, isRecurring, id]
  );
  if (rows.length === 0) return null;
  return findById(rows[0].id);
}

export async function deleteById(id) {
  const { rowCount } = await pool.query(
    'DELETE FROM expenses WHERE id = $1',
    [id]
  );
  return rowCount > 0;
}
