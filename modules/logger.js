import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const logsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'logs');
const logFile = path.join(logsDir, 'requests.log');

export function logRequest(req, res) {
  const start = Date.now();
  res.on('finish', async () => {
    const line = `[${new Date().toISOString()}] ${req.method} ${req.url} ${res.statusCode} ${Date.now() - start}ms`;
    console.log(line);
    try {
      await mkdir(logsDir, { recursive: true });
      await appendFile(logFile, line + '\n', 'utf-8');
    } catch (error) {
      console.error('Failed to write log:', error.message);
    }
  });
}
