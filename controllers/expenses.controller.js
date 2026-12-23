import * as expensesService from '../services/expenses.service.js';

export async function getExpenses(req, res, next) {
  try {
    const result = await expensesService.listExpenses(req.query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getStats(req, res, next) {
  try {
    const stats = await expensesService.getExpenseStats();
    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
}

export async function getExpenseById(req, res, next) {
  try {
    const expense = await expensesService.getExpenseById(req.params.id);
    res.status(200).json(expense);
  } catch (error) {
    next(error);
  }
}

export async function createExpense(req, res, next) {
  try {
    const created = await expensesService.createExpense(req.validatedBody);
    res.status(201).location(`/api/expenses/${created.id}`).json(created);
  } catch (error) {
    next(error);
  }
}

export async function replaceExpense(req, res, next) {
  try {
    const updated = await expensesService.replaceExpense(req.params.id, req.validatedBody);
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
}

export async function updateExpense(req, res, next) {
  try {
    const updated = await expensesService.updateExpense(req.params.id, req.validatedBody);
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteExpense(req, res, next) {
  try {
    await expensesService.deleteExpense(req.params.id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
