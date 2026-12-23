import { Router } from 'express';
import * as controller from '../controllers/expenses.controller.js';
import { validateCreateOrReplace, validatePatch } from '../middleware/validateExpense.js';
import { AppError } from '../utils/appError.js';

const router = Router();

function methodNotAllowed(allowed) {
  return (req, res, next) => {
    next(
      new AppError(
        405,
        'Method Not Allowed',
        `Method ${req.method} is not allowed on this endpoint. Allowed: ${allowed.join(', ')}`,
        { allow: allowed }
      )
    );
  };
}

router
  .route('/')
  .get(controller.getExpenses)
  .post(validateCreateOrReplace, controller.createExpense)
  .all(methodNotAllowed(['GET', 'POST']));

router
  .route('/stats')
  .get(controller.getStats)
  .all(methodNotAllowed(['GET']));

router
  .route('/:id')
  .get(controller.getExpenseById)
  .put(validateCreateOrReplace, controller.replaceExpense)
  .patch(validatePatch, controller.updateExpense)
  .delete(controller.deleteExpense)
  .all(methodNotAllowed(['GET', 'PUT', 'PATCH', 'DELETE']));

export default router;
