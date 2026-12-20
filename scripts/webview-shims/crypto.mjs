// Pure-JS node:crypto shim for Android WebView V8 bundle using @noble/hashes and @noble/ciphers
import { sha256 } from '@noble/hashes/sha256';
import { sha512 } from '@noble/hashes/sha512';
import { hmac } from '@noble/hashes/hmac';
import { pbkdf2 } from '@noble/hashes/pbkdf2';
import { gcm } from '@noble/ciphers/aes';
import { Buffer } from './buffer.mjs';

function toBytes(data, encoding) {
  if (data instanceof Uint8Array) return data;
  if (typeof data === 'string') return Buffer.from(data, encoding || 'utf8');
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  return Buffer.from(String(data ?? ''), 'utf8');
}

function getWebCrypto() {
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    return globalThis.crypto;
  }
  throw new Error('WebCrypto API is not available in this runtime.');
}

function pickHashFn(alg) {
  const name = String(alg || 'sha256').toLowerCase().replace(/-/g, '');
  if (name === 'sha512') return sha512;
  if (name === 'sha256') return sha256;
  throw new Error(`Unsupported hash algorithm: ${alg}`);
}

export function randomBytes(size) {
  const out = new Buffer(size);
  // getRandomValues is capped at 65536 bytes per call per WebCrypto spec
  const wc = getWebCrypto();
  for (let offset = 0; offset < out.length; offset += 65536) {
    const slice = out.subarray(offset, Math.min(offset + 65536, out.length));
    wc.getRandomValues(slice);
  }
  return out;
}

export function randomInt(min, max) {
  if (max === undefined) {
    max = min;
    min = 0;
  }
  const range = max - min;
  if (range <= 0) throw new RangeError('max must be greater than min');
  const maxUint = 0x100000000;
  const limit = maxUint - (maxUint % range);
  const arr = new Uint32Array(1);
  const wc = getWebCrypto();
  while (true) {
    wc.getRandomValues(arr);
    if (arr[0] < limit) {
      return min + (arr[0] % range);
    }
  }
}

export function randomUUID() {
  const wc = getWebCrypto();
  if (typeof wc.randomUUID === 'function') {
    return wc.randomUUID();
  }
  const b = randomBytes(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function pbkdf2Sync(password, salt, iterations, keylen, digest = 'sha512') {
  const pwdBytes = toBytes(password);
  const saltBytes = toBytes(salt);
  try {
    if (globalThis.AndroidServerCrypto && typeof globalThis.AndroidServerCrypto.pbkdf2Hex === 'function') {
      const hex = globalThis.AndroidServerCrypto.pbkdf2Hex(
        Buffer.from(pwdBytes).toString('base64'),
        Buffer.from(saltBytes).toString('base64'),
        Number(iterations),
        Number(keylen),
        String(digest || 'sha512').toLowerCase()
      );
      if (hex && typeof hex === 'string') {
        return Buffer.from(hex, 'hex');
      }
    }
  } catch {}
  const hashFn = pickHashFn(digest);
  const derived = pbkdf2(hashFn, pwdBytes, saltBytes, {
    c: Number(iterations),
    dkLen: Number(keylen)
  });
  return Buffer.from(derived);
}

export function createHash(algorithm) {
  const hashFn = pickHashFn(algorithm);
  const state = hashFn.create();
  return {
    update(data, encoding) {
      state.update(toBytes(data, encoding));
      return this;
    },
    digest(encoding) {
      const out = Buffer.from(state.digest());
      return encoding ? out.toString(encoding) : out;
    }
  };
}

export function createHmac(algorithm, key) {
  const hashFn = pickHashFn(algorithm);
  const state = hmac.create(hashFn, toBytes(key));
  return {
    update(data, encoding) {
      state.update(toBytes(data, encoding));
      return this;
    },
    digest(encoding) {
      const out = Buffer.from(state.digest());
      return encoding ? out.toString(encoding) : out;
    }
  };
}

export function timingSafeEqual(a, b) {
  const ab = toBytes(a);
  const bb = toBytes(b);
  if (ab.length !== bb.length) {
    throw new RangeError('Input buffers must have the same byte length');
  }
  let diff = 0;
  for (let i = 0; i < ab.length; i++) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

export function createCipheriv(algorithm, key, iv) {
  const alg = String(algorithm || '').toLowerCase();
  if (alg !== 'aes-256-gcm') {
    throw new Error(`Unsupported cipher algorithm: ${algorithm}`);
  }
  const keyBytes = toBytes(key);
  const ivBytes = toBytes(iv);
  const chunks = [];
  let aadBytes = undefined;
  let tagBytes = Buffer.alloc(16);

  return {
    setAAD(aad) {
      aadBytes = toBytes(aad);
      return this;
    },
    update(data, inputEncoding) {
      chunks.push(toBytes(data, inputEncoding));
      return Buffer.alloc(0);
    },
    final() {
      const plaintext = Buffer.concat(chunks);
      const cipher = gcm(keyBytes, ivBytes, aadBytes);
      const sealed = cipher.encrypt(plaintext);
      const ctLen = sealed.length - 16;
      tagBytes = Buffer.from(sealed.subarray(ctLen));
      return Buffer.from(sealed.subarray(0, ctLen));
    },
    getAuthTag() {
      return Buffer.from(tagBytes);
    }
  };
}

export function createDecipheriv(algorithm, key, iv) {
  const alg = String(algorithm || '').toLowerCase();
  if (alg !== 'aes-256-gcm') {
    throw new Error(`Unsupported decipher algorithm: ${algorithm}`);
  }
  const keyBytes = toBytes(key);
  const ivBytes = toBytes(iv);
  const chunks = [];
  let aadBytes = undefined;
  let authTagBytes = Buffer.alloc(0);

  return {
    setAAD(aad) {
      aadBytes = toBytes(aad);
      return this;
    },
    setAuthTag(tag) {
      authTagBytes = toBytes(tag);
      return this;
    },
    update(data, inputEncoding) {
      chunks.push(toBytes(data, inputEncoding));
      return Buffer.alloc(0);
    },
    final() {
      const ct = Buffer.concat(chunks);
      const combined = Buffer.concat([ct, authTagBytes]);
      const decipher = gcm(keyBytes, ivBytes, aadBytes);
      return Buffer.from(decipher.decrypt(combined));
    }
  };
}

export default {
  randomBytes,
  randomInt,
  randomUUID,
  pbkdf2Sync,
  createHash,
  createHmac,
  timingSafeEqual,
  createCipheriv,
  createDecipheriv
};
