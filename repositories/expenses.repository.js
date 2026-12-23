import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const dataFile = path.join(dataDir, 'expenses.json');

export async function findAll() {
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

export async function saveAll(items) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(dataFile, JSON.stringify(items, null, 2), 'utf-8');
}

export async function findById(id) {
  const items = await findAll();
  return items.find((item) => item.id === id) || null;
}

export async function insert(record) {
  const items = await findAll();
  items.push(record);
  await saveAll(items);
  return record;
}

export async function updateById(id, updatedRecord) {
  const items = await findAll();
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return null;
  items[index] = updatedRecord;
  await saveAll(items);
  return updatedRecord;
}

export async function deleteById(id) {
  const items = await findAll();
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return false;
  items.splice(index, 1);
  await saveAll(items);
  return true;
}
