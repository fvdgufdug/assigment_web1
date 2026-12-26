import { pool } from '../config/db.js';

export async function findAll() {
  const { rows } = await pool.query(
    'SELECT id, name FROM categories ORDER BY id ASC'
  );
  return rows;
}

export async function findById(id) {
  const { rows } = await pool.query(
    'SELECT id, name FROM categories WHERE id = $1',
    [id]
  );
  return rows[0] ?? null;
}

export async function findByName(name) {
  const { rows } = await pool.query(
    'SELECT id, name FROM categories WHERE LOWER(name) = LOWER($1)',
    [name]
  );
  return rows[0] ?? null;
}
