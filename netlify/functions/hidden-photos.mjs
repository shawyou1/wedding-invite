import { timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';

const STORE_NAME = 'gallery-settings';
const HIDDEN_KEY = 'hidden-photo-ids';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function isAuthorized(req) {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredPassword) {
    return { ok: false, status: 503, error: 'ADMIN_PASSWORD is not configured on the server.' };
  }

  const provided = req.headers.get('x-admin-password') || '';
  const expectedBuf = Buffer.from(configuredPassword, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');

  if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
    return { ok: false, status: 401, error: 'Incorrect admin password.' };
  }

  return { ok: true };
}

async function readHiddenIds(store) {
  const stored = await store.get(HIDDEN_KEY, { type: 'json' });
  if (!Array.isArray(stored)) return [];
  return [...new Set(stored.filter((id) => typeof id === 'string' && id.trim().length > 0))];
}

export default async function handler(req) {
  if (req.method === 'GET') {
    try {
      const store = getStore(STORE_NAME);
      const hiddenIds = await readHiddenIds(store);
      return jsonResponse({ hiddenIds });
    } catch (error) {
      console.error('Failed to read hidden photo IDs:', error);
      return jsonResponse({ error: 'Could not read hidden photo list.' }, 500);
    }
  }

  if (req.method === 'POST') {
    const auth = isAuthorized(req);
    if (!auth.ok) {
      return jsonResponse({ error: auth.error }, auth.status);
    }

    let payload;
    try {
      payload = await req.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    try {
      const store = getStore(STORE_NAME);

      if (payload && payload.verifyOnly === true) {
        const hiddenIds = await readHiddenIds(store);
        return jsonResponse({ ok: true, hiddenIds });
      }

      if (!payload || !Array.isArray(payload.hiddenIds)) {
        return jsonResponse({ error: 'Expected hiddenIds to be an array.' }, 400);
      }

      const hiddenIds = [
        ...new Set(
          payload.hiddenIds
            .filter((id) => typeof id === 'string')
            .map((id) => id.trim())
            .filter((id) => id.length > 0),
        ),
      ];

      await store.setJSON(HIDDEN_KEY, hiddenIds);
      return jsonResponse({ ok: true, hiddenIds });
    } catch (error) {
      console.error('Failed to update hidden photo IDs:', error);
      return jsonResponse({ error: 'Could not save hidden photo list.' }, 500);
    }
  }

  return jsonResponse({ error: 'Method not allowed.' }, 405);
}

export const config = {
  path: '/api/hidden-photos',
};
