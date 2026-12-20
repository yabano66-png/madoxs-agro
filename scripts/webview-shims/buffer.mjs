// Pure-JS Buffer implementation backed by Uint8Array for Android WebView V8 bundle

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8');

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_LOOKUP = new Uint8Array(256);
B64_LOOKUP.fill(255);
for (let i = 0; i < B64_CHARS.length; i++) {
  B64_LOOKUP[B64_CHARS.charCodeAt(i)] = i;
}

function decodeBase64(str) {
  let clean = str.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
  const mod = clean.length % 4;
  if (mod === 2) clean += '==';
  else if (mod === 3) clean += '=';
  let len = clean.length;
  let pad = 0;
  if (len >= 2 && clean[len - 1] === '=') pad++;
  if (len >= 2 && clean[len - 2] === '=') pad++;
  const outLen = Math.max(0, (len / 4) * 3 - pad);
  const out = new MatipBuffer(outLen);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const c1 = B64_LOOKUP[clean.charCodeAt(i)] & 63;
    const c2 = B64_LOOKUP[clean.charCodeAt(i + 1)] & 63;
    const c3 = B64_LOOKUP[clean.charCodeAt(i + 2)];
    const c4 = B64_LOOKUP[clean.charCodeAt(i + 3)];
    out[p++] = (c1 << 2) | (c2 >> 4);
    if (c3 !== 255 && p < outLen) out[p++] = ((c2 & 15) << 4) | (c3 >> 2);
    if (c4 !== 255 && p < outLen) out[p++] = ((c3 & 3) << 6) | c4;
  }
  return out;
}

function encodeBase64(bytes) {
  let res = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b3 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    res += B64_CHARS[b1 >> 2];
    res += B64_CHARS[((b1 & 3) << 4) | (b2 >> 4)];
    res += i + 1 < bytes.length ? B64_CHARS[((b2 & 15) << 2) | (b3 >> 6)] : '=';
    res += i + 2 < bytes.length ? B64_CHARS[b3 & 63] : '=';
  }
  return res;
}

function encodeHex(bytes) {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function decodeHex(str) {
  const clean = str.length % 2 === 1 ? '0' + str : str;
  const out = new MatipBuffer(clean.length >>> 1);
  for (let i = 0; i < out.length; i++) {
    const hi = parseInt(clean[i * 2], 16);
    const lo = parseInt(clean[i * 2 + 1], 16);
    out[i] = ((isNaN(hi) ? 0 : hi) << 4) | (isNaN(lo) ? 0 : lo);
  }
  return out;
}

export class Buffer extends Uint8Array {
  static isBuffer(obj) {
    return Boolean(obj && (obj._isMatipBuffer || obj instanceof Buffer));
  }

  static from(value, encodingOrOffset, length) {
    if (typeof value === 'string') {
      const enc = String(encodingOrOffset || 'utf8').toLowerCase();
      if (enc === 'hex') return decodeHex(value);
      if (enc === 'base64' || enc === 'base64url') return decodeBase64(value);
      return new Buffer(textEncoder.encode(value));
    }
    if (value instanceof ArrayBuffer) {
      return new Buffer(new Uint8Array(value, encodingOrOffset || 0, length));
    }
    if (ArrayBuffer.isView(value)) {
      return new Buffer(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
    }
    if (value && typeof value.length === 'number') {
      return new Buffer(value);
    }
    if (value && value.type === 'Buffer' && Array.isArray(value.data)) {
      return new Buffer(value.data);
    }
    return new Buffer(0);
  }

  static alloc(size, fill = 0) {
    const buf = new Buffer(size);
    if (typeof fill === 'number' && fill !== 0) {
      buf.fill(fill & 0xff);
    } else if (typeof fill === 'string' && fill.length > 0) {
      const f = Buffer.from(fill);
      for (let i = 0; i < buf.length; i++) buf[i] = f[i % f.length];
    }
    return buf;
  }

  static allocUnsafe(size) {
    return new Buffer(size);
  }

  static concat(list, totalLength) {
    if (!Array.isArray(list) || list.length === 0) return new Buffer(0);
    let len = typeof totalLength === 'number'
      ? totalLength
      : list.reduce((acc, item) => acc + (item ? item.length : 0), 0);
    const out = new Buffer(len);
    let offset = 0;
    for (const item of list) {
      if (!item || item.length === 0) continue;
      const bytes = item instanceof Uint8Array ? item : Buffer.from(item);
      const copyLen = Math.min(bytes.length, out.length - offset);
      if (copyLen <= 0) break;
      out.set(bytes.subarray(0, copyLen), offset);
      offset += copyLen;
    }
    return out;
  }

  static byteLength(value, encoding = 'utf8') {
    if (typeof value === 'string') {
      return Buffer.from(value, encoding).length;
    }
    return value ? (value.byteLength ?? value.length ?? 0) : 0;
  }

  toString(encoding = 'utf8') {
    const enc = String(encoding || 'utf8').toLowerCase();
    if (enc === 'hex') return encodeHex(this);
    if (enc === 'base64') return encodeBase64(this);
    if (enc === 'base64url') {
      return encodeBase64(this).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    return textDecoder.decode(this);
  }

  readUInt32BE(offset = 0) {
    return (
      ((this[offset] << 24) >>> 0) |
      (this[offset + 1] << 16) |
      (this[offset + 2] << 8) |
      this[offset + 3]
    ) >>> 0;
  }

  readUInt32LE(offset = 0) {
    return (
      this[offset] |
      (this[offset + 1] << 8) |
      (this[offset + 2] << 16) |
      ((this[offset + 3] << 24) >>> 0)
    ) >>> 0;
  }

  readUInt16BE(offset = 0) {
    return ((this[offset] << 8) | this[offset + 1]) >>> 0;
  }

  equals(other) {
    if (!other || this.length !== other.length) return false;
    for (let i = 0; i < this.length; i++) {
      if (this[i] !== other[i]) return false;
    }
    return true;
  }
}

Buffer.prototype._isMatipBuffer = true;
const MatipBuffer = Buffer;

export default Buffer;
