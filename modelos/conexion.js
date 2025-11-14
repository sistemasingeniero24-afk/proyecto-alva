let fetchFn = (typeof globalThis !== 'undefined' && globalThis.fetch) ? globalThis.fetch : null;
if (!fetchFn) {
  try {
    // node-fetch v2 exporta una función; en v3 puede requerir interop default.
    fetchFn = require('node-fetch');
  } catch (e) {
    // No panic here: no hacemos throw en el require para que el módulo se cargue.
    fetchFn = null;
    console.warn('Aviso: no se encontró fetch global ni node-fetch. Si falla una operación, instala node-fetch (npm install node-fetch) o usa Node >=18.');
  }
}

const projectId = process.env.FIREBASE_PROJECT_ID || 'alarma-01-b3d48';
const databaseURL = (process.env.FIREBASE_DATABASE_URL || `https://${projectId}.firebaseio.com`).replace(/\/$/, '');
const authToken = process.env.FIREBASE_AUTH_TOKEN || ''; // opcional: define un token si tu DB requiere autenticación

function buildUrl(path, query) {
  let p = (path || '').replace(/^\/+/, '');
  if (!p.endsWith('.json')) p = p + '.json';
  let url = `${databaseURL}/${p}`;
  const params = new URLSearchParams();
  if (authToken) params.set('auth', authToken);
  if (query && typeof query === 'object') {
    Object.keys(query).forEach(k => params.set(k, query[k]));
  }
  const qs = params.toString();
  if (qs) url = `${url}?${qs}`;
  return url;
}

async function _fetch(url, opts) {
  if (!fetchFn) {
    throw new Error('No hay función fetch disponible. Instala node-fetch (npm install node-fetch) o usa Node 18+.');
  }
  // node-fetch v2 devuelve Response compatible.
  return fetchFn(url, opts);
}

async function get(path, query) {
  const url = buildUrl(path, query);
  const res = await _fetch(url);
  if (!res.ok) throw new Error(`Firebase GET ${url} -> ${res.status} ${await res.text()}`);
  return res.json();
}

async function set(path, data) {
  const url = buildUrl(path);
  const res = await _fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(`Firebase SET ${url} -> ${res.status} ${await res.text()}`);
  return res.json();
}

async function push(path, data) {
  const url = buildUrl(path);
  const res = await _fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(`Firebase PUSH ${url} -> ${res.status} ${await res.text()}`);
  return res.json(); // devuelve { name: "<new-key>" }
}

async function remove(path) {
  const url = buildUrl(path);
  const res = await _fetch(url, { method: 'DELETE' });
  if (!res.ok) throw new Error(`Firebase DELETE ${url} -> ${res.status} ${await res.text()}`);
  return res.json();
}

module.exports = {
  databaseURL,
  available: true,
  get,
  set,
  push,
  remove,
  buildUrl
};
