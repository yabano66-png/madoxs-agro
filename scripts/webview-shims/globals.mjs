import { Buffer } from './buffer.mjs';

const bootTimeMs = Date.now();

if (!globalThis.Buffer) {
  globalThis.Buffer = Buffer;
}

if (!globalThis.process) {
  globalThis.process = {
    env: {
      NODE_ENV: 'development',
      PORT: '3000'
    },
    cwd: () => '/',
    uptime: () => Math.max(0, (Date.now() - bootTimeMs) / 1000),
    exit: () => {},
    platform: 'android',
    version: 'v18.20.4'
  };
}

if (typeof globalThis.structuredClone !== 'function') {
  globalThis.structuredClone = function structuredClonePolyfill(val) {
    if (val === undefined || val === null || typeof val !== 'object') return val;
    if (val instanceof Date) return new Date(val.getTime());
    if (val instanceof Uint8Array) return new Uint8Array(val);
    if (Array.isArray(val)) return val.map(v => structuredClonePolyfill(v));
    const out = {};
    for (const k of Object.keys(val)) out[k] = structuredClonePolyfill(val[k]);
    return out;
  };
}

