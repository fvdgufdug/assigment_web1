import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const dataFile = path.join(dataDir, 'expenses.json');

async function readAll() {
  let raw;
  try {
    raw = await readFile(dataFile, 'utf-8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      await mkdir(dataDir, { recursive: true });
      await writeFile(dataFile, '[]', 'utf-8');
      return [];
    }
    throw error;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Data file contains invalid JSON');
  }

  if (!Array.isArray(parsed)) {
    throw new Error('Data file must contain a JSON array');
  }
  return parsed;
}

async function writeAll(items) {
  await writeFile(dataFile, JSON.stringify(items, null, 2), 'utf-8');
}

export async function getAll() {
  return readAll();
}

export async function getById(id) {
  const items = await readAll();
  return items.find((item) => item.id === id) || null;
}

export async function create(data) {
  const items = await readAll();
  const record = { id: randomUUID(), ...data };
  items.push(record);
  await writeAll(items);
  return record;
}
