import { Router } from 'express';
import * as controller from '../controllers/categories.controller.js';
import { AppError } from '../utils/appError.js';

const router = Router();

router
  .route('/')
  .get(controller.getCategories)
  .all((req, res, next) => {
    next(
      new AppError(
        405,
        'Method Not Allowed',
        `Method ${req.method} is not allowed on this endpoint. Allowed: GET`,
        { allow: ['GET'] }
      )
    );
  });

export default router;
