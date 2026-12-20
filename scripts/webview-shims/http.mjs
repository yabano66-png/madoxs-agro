// Pure-JS node:http shim capturing MATIP request handler for WebView V8 execution
import { Buffer } from './buffer.mjs';

export function createServer(requestListener) {
  return {
    listen(port, host, callback) {
      if (typeof host === 'function') {
        callback = host;
      }
      globalThis.__matipRequestHandler = requestListener;
      if (typeof callback === 'function') {
        callback();
      }
      return this;
    },
    close(cb) {
      if (typeof cb === 'function') cb();
    }
  };
}

export function createIncomingRequest({ method = 'GET', url = '/', headers = {}, bodyBase64 = '' }) {
  const normalizedHeaders = {};
  for (const [k, v] of Object.entries(headers || {})) {
    normalizedHeaders[String(k).toLowerCase()] = String(v);
  }
  if (!normalizedHeaders.host) {
    normalizedHeaders.host = '127.0.0.1:3000';
  }
  const hasBody = typeof bodyBase64 === 'string' && bodyBase64.length > 0;
  const bodyBuf = hasBody ? Buffer.from(bodyBase64, 'base64') : Buffer.alloc(0);

  return {
    method: String(method || 'GET').toUpperCase(),
    url: String(url || '/'),
    headers: normalizedHeaders,
    async *[Symbol.asyncIterator]() {
      if (bodyBuf.length > 0) {
        yield bodyBuf.toString('utf8');
      }
    }
  };
}

export function createServerResponse(onFinished) {
  let statusCode = 200;
  const headerStore = new Map(); // lowerKey -> { name, values: string[] }
  const chunks = [];
  let ended = false;

  const setRawHeader = (name, value) => {
    const key = String(name).toLowerCase();
    const vals = Array.isArray(value) ? value.map(String) : [String(value)];
    headerStore.set(key, { name: String(name), values: vals });
  };

  const res = {
    get statusCode() {
      return statusCode;
    },
    set statusCode(code) {
      statusCode = Number(code) || 200;
    },
    setHeader(name, value) {
      setRawHeader(name, value);
      return res;
    },
    getHeader(name) {
      const entry = headerStore.get(String(name).toLowerCase());
      if (!entry) return undefined;
      return entry.values.length <= 1 ? entry.values[0] : entry.values.slice();
    },
    removeHeader(name) {
      headerStore.delete(String(name).toLowerCase());
    },
    writeHead(code, headersOrReason, maybeHeaders) {
      statusCode = Number(code) || 200;
      const hdrs = typeof headersOrReason === 'object' && headersOrReason !== null
        ? headersOrReason
        : (typeof maybeHeaders === 'object' && maybeHeaders !== null ? maybeHeaders : null);
      if (hdrs) {
        for (const [k, v] of Object.entries(hdrs)) {
          if (v !== undefined) setRawHeader(k, v);
        }
      }
      return res;
    },
    write(chunk, encoding) {
      if (chunk !== undefined && chunk !== null) {
        chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, encoding || 'utf8') : Buffer.from(chunk));
      }
      return true;
    },
    end(chunk, encoding) {
      if (ended) return res;
      if (chunk !== undefined && chunk !== null) {
        chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, encoding || 'utf8') : Buffer.from(chunk));
      }
      ended = true;
      const fullBody = Buffer.concat(chunks);
      const flatHeaders = [];
      for (const entry of headerStore.values()) {
        for (const v of entry.values) {
          flatHeaders.push([entry.name, v]);
        }
      }
      onFinished({
        status: statusCode,
        headers: flatHeaders,
        bodyBase64: fullBody.toString('base64')
      });
      return res;
    }
  };
  return res;
}

export default { createServer };
