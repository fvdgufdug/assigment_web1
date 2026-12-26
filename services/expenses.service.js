import * as repository from '../repositories/expenses.repository.js';
import * as categoriesRepository from '../repositories/categories.repository.js';
import { AppError } from '../utils/appError.js';

const SORT_FIELDS = ['date', 'amount', 'category'];
const SORT_ORDERS = ['asc', 'desc'];

function parseId(rawId) {
  if (!/^\d+$/.test(String(rawId))) {
    throw new AppError(400, 'Bad Request', 'Expense ID must be a positive integer');
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new AppError(400, 'Bad Request', 'Expense ID must be a positive integer');
  }
  return id;
}

async function resolveCategoryId(data) {
  if (data.categoryId !== undefined) {
    return data.categoryId;
  }
  if (data.category !== undefined) {
    const found = await categoriesRepository.findByName(data.category);
    if (!found) {
      throw new AppError(400, 'Bad Request', `Category "${data.category}" does not exist`);
    }
    return found.id;
  }
  return undefined;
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

  const items = await repository.findAll({ category, search });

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

export async function getExpenseById(rawId) {
  const id = parseId(rawId);
  const item = await repository.findById(id);
  if (!item) {
    throw new AppError(404, 'Not Found', `Expense with ID ${id} does not exist`);
  }
  return item;
}

export async function createExpense(data) {
  const categoryId = await resolveCategoryId(data);
  return repository.insert({
    amount: data.amount,
    currency: data.currency,
    categoryId,
    date: data.date,
    note: data.note,
    isRecurring: data.isRecurring
  });
}

export async function replaceExpense(rawId, data) {
  const id = parseId(rawId);
  const existing = await repository.findById(id);
  if (!existing) {
    throw new AppError(404, 'Not Found', `Expense with ID ${id} does not exist`);
  }
  const categoryId = await resolveCategoryId(data);
  return repository.updateById(id, {
    amount: data.amount,
    currency: data.currency,
    categoryId,
    date: data.date,
    note: data.note,
    isRecurring: data.isRecurring
  });
}

export async function updateExpense(rawId, patch) {
  const id = parseId(rawId);
  const existing = await repository.findById(id);
  if (!existing) {
    throw new AppError(404, 'Not Found', `Expense with ID ${id} does not exist`);
  }
  const resolvedCategoryId = await resolveCategoryId(patch);
  return repository.updateById(id, {
    amount: patch.amount !== undefined ? patch.amount : existing.amount,
    currency: patch.currency !== undefined ? patch.currency : existing.currency,
    categoryId: resolvedCategoryId !== undefined ? resolvedCategoryId : existing.categoryId,
    date: patch.date !== undefined ? patch.date : existing.date,
    note: patch.note !== undefined ? patch.note : existing.note,
    isRecurring: patch.isRecurring !== undefined ? patch.isRecurring : existing.isRecurring
  });
}

export async function deleteExpense(rawId) {
  const id = parseId(rawId);
  const deleted = await repository.deleteById(id);
  if (!deleted) {
    throw new AppError(404, 'Not Found', `Expense with ID ${id} does not exist`);
  }
}
