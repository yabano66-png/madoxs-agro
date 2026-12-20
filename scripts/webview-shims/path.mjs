// POSIX path shim for Android WebView V8 bundle

export function join(...parts) {
  const nonEmpty = [];
  for (const p of parts) {
    if (typeof p === 'string' && p.length > 0) nonEmpty.push(p);
  }
  if (nonEmpty.length === 0) return '.';
  const joined = nonEmpty.join('/').replace(/\/+/g, '/');
  return normalize(joined);
}

export function normalize(p) {
  if (!p || p.length === 0) return '.';
  const isAbs = p.startsWith('/');
  const parts = p.split('/');
  const stack = [];
  for (const seg of parts) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (stack.length > 0 && stack[stack.length - 1] !== '..') stack.pop();
      else if (!isAbs) stack.push('..');
    } else {
      stack.push(seg);
    }
  }
  const out = (isAbs ? '/' : '') + stack.join('/');
  return out || (isAbs ? '/' : '.');
}

export function dirname(p) {
  const s = String(p || '');
  const idx = s.lastIndexOf('/');
  if (idx < 0) return '.';
  if (idx === 0) return '/';
  return s.slice(0, idx);
}

export function basename(p) {
  const s = String(p || '').replace(/\/+$/, '');
  const idx = s.lastIndexOf('/');
  return idx >= 0 ? s.slice(idx + 1) : s;
}

export function extname(p) {
  const base = basename(p);
  const idx = base.lastIndexOf('.');
  return idx > 0 ? base.slice(idx) : '';
}

export function resolve(...parts) {
  return join(...parts);
}

export default { join, normalize, dirname, basename, extname, resolve };
