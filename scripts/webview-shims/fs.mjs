// Virtual + Android filesDir filesystem shim for Android WebView V8 bundle
import { Buffer } from './buffer.mjs';
import { dirname } from './path.mjs';

const memFiles = new Map();
const memDirs = new Set(['/', '/data', '/assets']);

function normPath(p) {
  let s = String(p || '').replace(/\\/g, '/').replace(/\/+/g, '/');
  if (!s.startsWith('/')) s = '/' + s;
  return s;
}

function relKey(p) {
  return normPath(p).replace(/^\/+/, '');
}

function getEmbeddedMap() {
  return globalThis.__MATIP_EMBEDDED_ASSETS || {};
}

export function existsSync(p) {
  const np = normPath(p);
  const key = relKey(np);
  const embedded = getEmbeddedMap();
  if (Object.prototype.hasOwnProperty.call(embedded, key)) return true;
  if (memFiles.has(np) || memDirs.has(np)) return true;
  try {
    if (globalThis.AndroidServerFs && globalThis.AndroidServerFs.exists(key)) {
      return true;
    }
  } catch {}
  return false;
}

export function mkdirSync(p, _opts) {
  const np = normPath(p);
  memDirs.add(np);
  try {
    if (globalThis.AndroidServerFs) {
      globalThis.AndroidServerFs.mkdir(relKey(np));
    }
  } catch {}
}

export function readFileSync(p, opts) {
  const np = normPath(p);
  const key = relKey(np);
  const encoding = typeof opts === 'string' ? opts : opts?.encoding;

  const embedded = getEmbeddedMap();
  if (Object.prototype.hasOwnProperty.call(embedded, key)) {
    const buf = Buffer.from(embedded[key], 'base64');
    return encoding ? buf.toString(encoding) : buf;
  }

  if (memFiles.has(np)) {
    const val = memFiles.get(np);
    if (typeof val === 'string') {
      return encoding ? val : Buffer.from(val, 'utf8');
    }
    return encoding ? val.toString(encoding) : val;
  }

  try {
    if (globalThis.AndroidServerFs && globalThis.AndroidServerFs.exists(key)) {
      const text = globalThis.AndroidServerFs.readText(key);
      if (text !== null && text !== undefined) {
        memFiles.set(np, String(text));
        return encoding ? String(text) : Buffer.from(String(text), 'utf8');
      }
    }
  } catch {}

  throw new Error(`ENOENT: no such file or directory, open '${p}'`);
}

export function writeFileSync(p, data, opts) {
  const np = normPath(p);
  const key = relKey(np);
  memDirs.add(dirname(np));
  const encoding = typeof opts === 'string' ? opts : opts?.encoding;
  const text = typeof data === 'string' ? data : Buffer.from(data).toString(encoding || 'utf8');
  memFiles.set(np, text);
  try {
    if (globalThis.AndroidServerFs) {
      globalThis.AndroidServerFs.writeText(key, text);
    }
  } catch {}
}

export default { existsSync, mkdirSync, readFileSync, writeFileSync };
