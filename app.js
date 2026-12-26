import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { logger } from './middleware/logger.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import expensesRouter from './routes/expenses.routes.js';
import categoriesRouter from './routes/categories.routes.js';
import externalRouter from './routes/external.routes.js';

const app = express();
const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');

app.use(logger);
app.use(express.json({ limit: '1mb' }));
app.use(express.static(publicDir));

app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.use('/api/expenses', expensesRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/external', externalRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
