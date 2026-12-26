import * as categoriesRepository from '../repositories/categories.repository.js';

export async function listCategories() {
  return categoriesRepository.findAll();
}
