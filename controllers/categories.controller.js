import * as categoriesService from '../services/categories.service.js';

export async function getCategories(req, res, next) {
  try {
    const categories = await categoriesService.listCategories();
    res.status(200).json(categories);
  } catch (error) {
    next(error);
  }
}
