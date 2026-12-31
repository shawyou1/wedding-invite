import { timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
loadEnvFile(path.join(ROOT_DIR, '.env'));

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const DATA_DIR = path.resolve(ROOT_DIR, process.env.DATA_DIR || 'data');
const HIDDEN_PHOTOS_FILE = path.join(DATA_DIR, 'hidden-photo-ids.json');
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const PUBLIC_FILES = new Set(['index.html', 'styles.css', 'script.js', 'og-preview.jpg']);

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(payload),
    'x-content-type-options': 'nosniff',
  });
  res.end(payload);
}

function isAuthorized(req) {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredPassword) {
    return { ok: false, status: 503, error: 'ADMIN_PASSWORD is not configured on the server.' };
  }

  const provided = typeof req.headers['x-admin-password'] === 'string'
    ? req.headers['x-admin-password']
    : '';
  const expectedBuf = Buffer.from(configuredPassword, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');

  if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
    return { ok: false, status: 401, error: 'Incorrect admin password.' };
  }

  return { ok: true };
}

function normalizeHiddenIds(list) {
  if (!Array.isArray(list)) return [];
  return [
    ...new Set(
      list
        .filter((id) => typeof id === 'string')
        .map((id) => id.trim())
        .filter((id) => id.length > 0),
    ),
  ];
}

async function readHiddenIds() {
  try {
    const raw = await readFile(HIDDEN_PHOTOS_FILE, 'utf8');
    return normalizeHiddenIds(JSON.parse(raw));
  } catch (error) {
    if (error && error.code === 'ENOENT') return [];
    throw error;
  }
}

async function writeHiddenIds(hiddenIds) {
  await mkdir(DATA_DIR, { recursive: true });
  const content = JSON.stringify(hiddenIds, null, 2);
  const tempFile = `${HIDDEN_PHOTOS_FILE}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tempFile, content, 'utf8');
  try {
    await rename(tempFile, HIDDEN_PHOTOS_FILE);
  } catch (error) {
    if (error && (error.code === 'EPERM' || error.code === 'EBUSY' || error.code === 'EEXIST')) {
      await writeFile(HIDDEN_PHOTOS_FILE, content, 'utf8');
      await unlink(tempFile).catch(() => {});
      return;
    }
    await unlink(tempFile).catch(() => {});
    throw error;
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body too large.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(text));
      } catch {
        reject(Object.assign(new Error('Invalid JSON request body.'), { status: 400 }));
      }
    });

    req.on('error', reject);
  });
}

async function handleHiddenPhotosApi(req, res) {
  if (req.method === 'GET') {
    try {
      const hiddenIds = await readHiddenIds();
      sendJson(res, 200, { hiddenIds });
    } catch (error) {
      console.error('Failed to read hidden photo IDs:', error);
      sendJson(res, 500, { error: 'Could not read hidden photo list.' });
    }
    return;
  }

  if (req.method === 'POST') {
    const auth = isAuthorized(req);
    if (!auth.ok) {
      sendJson(res, auth.status, { error: auth.error });
      return;
    }

    let payload;
    try {
      payload = await readJsonBody(req);
    } catch (error) {
      sendJson(res, error.status || 400, { error: error.message || 'Invalid JSON request body.' });
      return;
    }

    try {
      if (payload && payload.verifyOnly === true) {
        const hiddenIds = await readHiddenIds();
        sendJson(res, 200, { ok: true, hiddenIds });
        return;
      }

      if (!payload || !Array.isArray(payload.hiddenIds)) {
        sendJson(res, 400, { error: 'Expected hiddenIds to be an array.' });
        return;
      }

      const hiddenIds = normalizeHiddenIds(payload.hiddenIds);
      await writeHiddenIds(hiddenIds);
      sendJson(res, 200, { ok: true, hiddenIds });
    } catch (error) {
      console.error('Failed to update hidden photo IDs:', error);
      sendJson(res, 500, { error: 'Could not save hidden photo list.' });
    }
    return;
  }

  sendJson(res, 405, { error: 'Method not allowed.' });
}

async function handleStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  let relativePath = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  const normalized = path.posix.normalize(relativePath);
  if (normalized.startsWith('..') || path.isAbsolute(normalized) || !PUBLIC_FILES.has(normalized)) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const filePath = path.join(ROOT_DIR, normalized);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  try {
    const content = await readFile(filePath);
    res.writeHead(200, {
      'content-type': contentType,
      'content-length': content.length,
      'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=300',
      'x-content-type-options': 'nosniff',
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    res.end(content);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    console.error('Failed to serve static file:', error);
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Internal server error');
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/api/hidden-photos') {
    await handleHiddenPhotosApi(req, res);
    return;
  }

  if (url.pathname === '/healthz') {
    sendJson(res, 200, { ok: true });
    return;
  }

  await handleStatic(req, res, url.pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`Wedding invite server listening on http://${HOST}:${PORT}`);
  console.log(`Hidden photo storage: ${HIDDEN_PHOTOS_FILE}`);
});
