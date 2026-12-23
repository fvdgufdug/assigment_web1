import { AppError } from '../utils/appError.js';

export function notFound(req, res, next) {
  if (req.path === '/api' || req.path.startsWith('/api/')) {
    return next(new AppError(404, 'Not Found', `Route ${req.originalUrl} does not exist`));
  }
  res
    .status(404)
    .type('html')
    .send('<!DOCTYPE html><html><head><title>Not Found</title></head><body><h1>404 Not Found</h1><p><a href="/">Back to home</a></p></body></html>');
}
