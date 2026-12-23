import { randomUUID } from 'node:crypto';
import * as repository from '../repositories/expenses.repository.js';
import { AppError } from '../utils/appError.js';

const SORT_FIELDS = ['date', 'amount', 'category'];
const SORT_ORDERS = ['asc', 'desc'];

function hasDuplicateRecurring(items, candidate, ignoreId = null) {
  if (!candidate.isRecurring) return false;
  const noteNorm = (candidate.note || '').trim().toLowerCase();
  return items.some((item) => {
    if (ignoreId && item.id === ignoreId) return false;
    return (
      item.isRecurring === true &&
      item.category === candidate.category &&
      item.currency === candidate.currency &&
      item.amount === candidate.amount &&
      (item.note || '').trim().toLowerCase() === noteNorm
    );
  });
}

export async function listExpenses(query = {}) {
  const { category, search, sort = 'date', order = 'desc', page = '1', limit = '10' } = query;

  if (!SORT_FIELDS.includes(sort)) {
    throw new AppError(400, 'Bad Request', `Invalid sort field. Allowed: ${SORT_FIELDS.join(', ')}`);
  }

  const normalizedOrder = String(order).toLowerCase();
  if (!SORT_ORDERS.includes(normalizedOrder)) {
    throw new AppError(400, 'Bad Request', 'Invalid order value. Allowed: asc, desc');
  }

  const pageNum = Number(page);
  const limitNum = Number(limit);

  if (!Number.isInteger(pageNum) || pageNum < 1) {
    throw new AppError(400, 'Bad Request', 'Query parameter "page" must be a positive integer');
  }

  if (!Number.isInteger(limitNum) || limitNum < 1 || limitNum > 100) {
    throw new AppError(400, 'Bad Request', 'Query parameter "limit" must be an integer between 1 and 100');
  }

  let items = await repository.findAll();

  if (category !== undefined && String(category).trim() !== '') {
    const wanted = String(category).trim().toLowerCase();
    items = items.filter((item) => String(item.category).toLowerCase() === wanted);
  }

  if (search !== undefined && String(search).trim() !== '') {
    const term = String(search).trim().toLowerCase();
    items = items.filter((item) => {
      const hay = `${item.note || ''} ${item.category} ${item.currency} ${item.date}`.toLowerCase();
      return hay.includes(term);
    });
  }

  const direction = normalizedOrder === 'asc' ? 1 : -1;
  items.sort((a, b) => {
    if (sort === 'amount') {
      return (a.amount - b.amount) * direction;
    }
    return String(a[sort]).localeCompare(String(b[sort])) * direction;
  });

  const totalItems = items.length;
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limitNum);
  const start = (pageNum - 1) * limitNum;
  const data = items.slice(start, start + limitNum);

  return {
    data,
    pagination: {
      page: pageNum,
      limit: limitNum,
      totalItems,
      totalPages
    }
  };
}

export async function getExpenseStats() {
  const items = await repository.findAll();
  const totalsByCurrency = {};
  const countByCategory = {};
  let recurringCount = 0;

  for (const item of items) {
    totalsByCurrency[item.currency] = Number(((totalsByCurrency[item.currency] || 0) + item.amount).toFixed(2));
    countByCategory[item.category] = (countByCategory[item.category] || 0) + 1;
    if (item.isRecurring) recurringCount += 1;
  }

  return {
    totalCount: items.length,
    recurringCount,
    totalsByCurrency,
    countByCategory
  };
}

export async function getExpenseById(id) {
  const item = await repository.findById(id);
  if (!item) {
    throw new AppError(404, 'Not Found', `Expense with ID ${id} does not exist`);
  }
  return item;
}

export async function createExpense(data) {
  const items = await repository.findAll();
  if (hasDuplicateRecurring(items, data)) {
    throw new AppError(409, 'Conflict', 'An identical recurring expense already exists');
  }
  const record = { id: randomUUID(), ...data };
  return repository.insert(record);
}

export async function replaceExpense(id, data) {
  const items = await repository.findAll();
  const existing = items.find((item) => item.id === id);
  if (!existing) {
    throw new AppError(404, 'Not Found', `Expense with ID ${id} does not exist`);
  }
  if (hasDuplicateRecurring(items, data, id)) {
    throw new AppError(409, 'Conflict', 'An identical recurring expense already exists');
  }
  const updated = { id: existing.id, ...data };
  return repository.updateById(id, updated);
}

export async function updateExpense(id, patch) {
  const items = await repository.findAll();
  const existing = items.find((item) => item.id === id);
  if (!existing) {
    throw new AppError(404, 'Not Found', `Expense with ID ${id} does not exist`);
  }
  const merged = {
    ...existing,
    ...patch,
    id: existing.id
  };
  if (hasDuplicateRecurring(items, merged, id)) {
    throw new AppError(409, 'Conflict', 'An identical recurring expense already exists');
  }
  return repository.updateById(id, merged);
}

export async function deleteExpense(id) {
  const deleted = await repository.deleteById(id);
  if (!deleted) {
    throw new AppError(404, 'Not Found', `Expense with ID ${id} does not exist`);
  }
}
