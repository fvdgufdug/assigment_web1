import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAll, getById, create } from './storage.js';
import { validateExpense } from './validator.js';

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const MAX_BODY_SIZE = 1024 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

export function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders });
  res.end(JSON.stringify(payload));
}

function sendNotFoundPage(res) {
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end('<!DOCTYPE html><html><head><title>Not Found</title></head><body><h1>404 Not Found</h1><p><a href="/">Back to home</a></p></body></html>');
}

function sendMethodNotAllowed(res, allowed) {
  sendJson(res, 405, { error: `Method Not Allowed. Allowed methods: ${allowed.join(', ')}` }, { Allow: allowed.join(', ') });
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_SIZE) {
      const error = new Error('Request body is too large');
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf-8');
}

async function serveStatic(res, pathname) {
  const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
  const filePath = path.resolve(publicDir, relative);

  if (!filePath.startsWith(publicDir + path.sep)) {
    sendNotFoundPage(res);
    return;
  }

  try {
    const content = await readFile(filePath);
    const type = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type });
    res.end(content);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'EISDIR') {
      sendNotFoundPage(res);
      return;
    }
    throw error;
  }
}

async function handleCollection(req, res, url) {
  if (req.method === 'GET') {
    let items = await getAll();
    const category = url.searchParams.get('category');
    if (category) {
      const wanted = category.trim().toLowerCase();
      items = items.filter((item) => String(item.category).toLowerCase() === wanted);
    }
    sendJson(res, 200, items);
    return;
  }

  if (req.method === 'POST') {
    const raw = await readBody(req);

    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      sendJson(res, 400, { error: 'Request body must be valid JSON' });
      return;
    }

    const { error, value } = validateExpense(body);
    if (error) {
      sendJson(res, 400, { error });
      return;
    }

    const record = await create(value);
    sendJson(res, 201, record, { Location: `/api/expenses/${record.id}` });
    return;
  }

  sendMethodNotAllowed(res, ['GET', 'POST']);
}

async function handleItem(req, res, id) {
  if (req.method !== 'GET') {
    sendMethodNotAllowed(res, ['GET']);
    return;
  }

  const item = await getById(id);
  if (!item) {
    sendJson(res, 404, { error: `Expense with id ${id} not found` });
    return;
  }
  sendJson(res, 200, item);
}

export async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;

  if (pathname === '/api/expenses') {
    await handleCollection(req, res, url);
    return;
  }

  const itemMatch = pathname.match(/^\/api\/expenses\/([^/]+)$/);
  if (itemMatch) {
    let id;
    try {
      id = decodeURIComponent(itemMatch[1]);
    } catch {
      sendJson(res, 400, { error: 'Invalid expense id encoding' });
      return;
    }
    await handleItem(req, res, id);
    return;
  }

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    sendJson(res, 404, { error: `Route ${pathname} not found` });
    return;
  }

  if (req.method === 'GET') {
    await serveStatic(res, pathname);
    return;
  }

  sendNotFoundPage(res);
}
