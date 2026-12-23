import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const logsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'logs');
const logFile = path.join(logsDir, 'requests.log');

export function logger(req, res, next) {
  const start = Date.now();
  req.requestId = randomUUID();
  res.setHeader('X-Request-Id', req.requestId);

  res.on('finish', async () => {
    const line = `[${new Date().toISOString()}] [${req.requestId}] ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`;
    console.log(line);
    try {
      await mkdir(logsDir, { recursive: true });
      await appendFile(logFile, line + '\n', 'utf-8');
    } catch (error) {
      console.error('Failed to write log:', error.message);
    }
  });

  next();
}
