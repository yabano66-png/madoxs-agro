// Embedded MATIP Server entry point for Android WebView V8 runtime
import './globals.mjs';
import { createIncomingRequest, createServerResponse } from './http.mjs';
import { Buffer } from './buffer.mjs';
import '../../src/server.ts';

const BRIDGE_SCRIPT = `<script>
(function(){
  if(window.__matipAndroidBridgeInstalled) return;
  window.__matipAndroidBridgeInstalled = true;
  if(!window.AndroidHttp) return;

  var pending = Object.create(null);
  var seq = 0;

  function toBase64(bytes){
    var bin = '';
    for(var i=0;i<bytes.length;i+=8192){
      var slice = bytes.subarray(i, Math.min(i+8192, bytes.length));
      bin += String.fromCharCode.apply(null, slice);
    }
    return btoa(bin);
  }
  function fromBase64(b64){
    if(!b64) return new Uint8Array(0);
    var bin = atob(b64);
    var arr = new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  window.__onAndroidHttpResponse = function(reqId, status, headersJson, bodyB64, finalUrl){
    var cb = pending[reqId];
    if(!cb) return;
    delete pending[reqId];
    try {
      var pairs = JSON.parse(headersJson || '[]');
      var hdrs = new Headers();
      for(var i=0;i<pairs.length;i++){
        var k = pairs[i][0];
        var v = pairs[i][1];
        if(String(k).toLowerCase() === 'set-cookie') continue;
        try { hdrs.append(k, v); } catch(_) {}
      }
      var bodyBytes = fromBase64(bodyB64 || '');
      var noBody = status === 204 || status === 304;
      var resp = new Response(noBody ? null : bodyBytes, { status: status, headers: hdrs });
      if(finalUrl){
        try { Object.defineProperty(resp, 'url', { value: finalUrl }); } catch(_) {}
      }
      cb.resolve(resp);
    } catch(err){
      cb.reject(err);
    }
  };

  function resolveUrl(input){
    var raw = typeof input === 'string' ? input : (input && input.url ? input.url : String(input));
    try { return new URL(raw, window.location.origin); } catch(_) { return null; }
  }

  function isLocalMatipUrl(u){
    return u && u.origin === window.location.origin;
  }

  async function serializeBody(body, headersObj){
    if(body == null) return '';
    if(typeof body === 'string') return toBase64(new TextEncoder().encode(body));
    if(body instanceof URLSearchParams){
      if(!headersObj['content-type']) headersObj['content-type'] = 'application/x-www-form-urlencoded;charset=UTF-8';
      return toBase64(new TextEncoder().encode(body.toString()));
    }
    if(body instanceof FormData){
      var sp = new URLSearchParams();
      body.forEach(function(v, k){ sp.append(k, typeof v === 'string' ? v : (v && v.name ? v.name : '')); });
      if(!headersObj['content-type']) headersObj['content-type'] = 'application/x-www-form-urlencoded;charset=UTF-8';
      return toBase64(new TextEncoder().encode(sp.toString()));
    }
    if(body instanceof ArrayBuffer) return toBase64(new Uint8Array(body));
    if(ArrayBuffer.isView(body)) return toBase64(new Uint8Array(body.buffer, body.byteOffset, body.byteLength));
    if(typeof Blob !== 'undefined' && body instanceof Blob){
      var ab = await body.arrayBuffer();
      return toBase64(new Uint8Array(ab));
    }
    return toBase64(new TextEncoder().encode(String(body)));
  }

  var origFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = async function(input, init){
    var u = resolveUrl(input);
    if(!isLocalMatipUrl(u)){
      return origFetch ? origFetch(input, init) : Promise.reject(new Error('Network unavailable'));
    }
    init = init || {};
    var method = (init.method || (input && typeof input !== 'string' && input.method) || 'GET').toUpperCase();
    var headersObj = {};
    var srcHeaders = init.headers || (input && typeof input !== 'string' && input.headers);
    if(srcHeaders){
      if(srcHeaders instanceof Headers){
        srcHeaders.forEach(function(v, k){ headersObj[k.toLowerCase()] = v; });
      } else if(Array.isArray(srcHeaders)){
        for(var i=0;i<srcHeaders.length;i++) headersObj[String(srcHeaders[i][0]).toLowerCase()] = String(srcHeaders[i][1]);
      } else {
        for(var k in srcHeaders) if(Object.prototype.hasOwnProperty.call(srcHeaders, k)) headersObj[k.toLowerCase()] = String(srcHeaders[k]);
      }
    }
    var rawBody = init.body;
    if(rawBody === undefined && input && typeof input !== 'string' && input.body && typeof input.text === 'function'){
      try { rawBody = await input.text(); } catch(_) {}
    }
    var bodyB64 = await serializeBody(rawBody, headersObj);
    var reqId = 'r_' + (++seq) + '_' + Date.now();
    var followRedirect = init.redirect !== 'manual';
    return new Promise(function(resolve, reject){
      pending[reqId] = { resolve: resolve, reject: reject };
      try {
        window.AndroidHttp.request(reqId, method, u.pathname + u.search, JSON.stringify(headersObj), bodyB64, followRedirect);
      } catch(e){
        delete pending[reqId];
        reject(e);
      }
    });
  };

  document.addEventListener('submit', function(e){
    if(e.defaultPrevented) return;
    var form = e.target;
    if(!form || form.tagName !== 'FORM') return;
    var m = (form.getAttribute('method') || 'GET').toUpperCase();
    if(m !== 'POST') return;
    var actionAttr = form.getAttribute('action') || window.location.pathname + window.location.search;
    var u = resolveUrl(actionAttr);
    if(!isLocalMatipUrl(u)) return;
    e.preventDefault();
    var fd;
    try {
      fd = e.submitter ? new FormData(form, e.submitter) : new FormData(form);
    } catch(_) {
      fd = new FormData(form);
      if (e.submitter && e.submitter.name) {
        fd.append(e.submitter.name, e.submitter.value || '');
      }
    }
    var sp = new URLSearchParams();
    fd.forEach(function(v, k){ sp.append(k, typeof v === 'string' ? v : (v && v.name ? v.name : '')); });
    window.fetch(u.pathname + u.search, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: sp.toString(),
      redirect: 'follow'
    }).then(function(resp){
      if (resp.status >= 400) {
        return resp.text().then(function(txt){
          var msg = '';
          try { var d = JSON.parse(txt); msg = d.error || d.message || ''; } catch(_) { msg = String(txt || '').replace(/<[^>]+>/g, ' ').trim().slice(0, 240); }
          alert(msg || ('Request failed (' + resp.status + ')'));
        }).catch(function(){}).then(function(){ return null; });
      }
      if(resp.url && resp.url !== window.location.href){
        window.location.href = resp.url;
      } else {
        window.location.reload();
      }
      return null;
    }).catch(function(){
      window.location.reload();
    });
  }, false);
})();
</script>`;

function injectAndroidBridge(htmlStr) {
  if (typeof htmlStr !== 'string') return htmlStr;
  if (htmlStr.includes('__matipAndroidBridgeInstalled')) return htmlStr;
  const headIdx = htmlStr.indexOf('<head>');
  if (headIdx !== -1) {
    return htmlStr.slice(0, headIdx + 6) + BRIDGE_SCRIPT + htmlStr.slice(headIdx + 6);
  }
  const headCloseIdx = htmlStr.indexOf('</head>');
  if (headCloseIdx !== -1) {
    return htmlStr.slice(0, headCloseIdx) + BRIDGE_SCRIPT + htmlStr.slice(headCloseIdx);
  }
  return BRIDGE_SCRIPT + htmlStr;
}

async function dispatchOnce(reqSpec, injectBridge) {
  if (!globalThis.__matipRequestHandler) {
    await new Promise(resolve => {
      const check = () => {
        if (globalThis.__matipRequestHandler) resolve();
        else setTimeout(check, 20);
      };
      check();
    });
  }
  return new Promise(resolve => {
    const req = createIncomingRequest(reqSpec);
    const res = createServerResponse(result => {
      if (injectBridge) {
        const ctHeader = result.headers.find(([k]) => k.toLowerCase() === 'content-type');
        const ct = ctHeader ? ctHeader[1].toLowerCase() : '';
        if (ct.includes('text/html') && result.status >= 200 && result.status < 300) {
          const html = Buffer.from(result.bodyBase64, 'base64').toString('utf8');
          result.bodyBase64 = Buffer.from(injectAndroidBridge(html), 'utf8').toString('base64');
        }
      }
      resolve(result);
    });
    Promise.resolve(globalThis.__matipRequestHandler(req, res)).catch(err => {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err?.message || 'Internal Server Error' }));
    });
  });
}

globalThis.__matipDispatch = async function (reqJson, injectBridge = true) {
  const spec = typeof reqJson === 'string' ? JSON.parse(reqJson) : reqJson;
  return dispatchOnce(spec, Boolean(injectBridge));
};

globalThis.__matipAndroidDispatch = function (requestId, reqJson) {
  const spec = typeof reqJson === 'string' ? JSON.parse(reqJson) : reqJson;
  dispatchOnce(spec, true)
    .then(result => {
      if (globalThis.AndroidServerBridge && typeof globalThis.AndroidServerBridge.onResponse === 'function') {
        globalThis.AndroidServerBridge.onResponse(
          String(requestId),
          Number(result.status),
          JSON.stringify(result.headers || []),
          String(result.bodyBase64 || '')
        );
      }
    })
    .catch(err => {
      if (globalThis.AndroidServerBridge && typeof globalThis.AndroidServerBridge.onResponse === 'function') {
        const bodyB64 = Buffer.from(JSON.stringify({ error: err?.message || 'Dispatch Error' }), 'utf8').toString('base64');
        globalThis.AndroidServerBridge.onResponse(
          String(requestId),
          500,
          JSON.stringify([['Content-Type', 'application/json']]),
          bodyB64
        );
      }
    });
};

// Notify Android when server bootstrapping completes
(function waitReady() {
  if (globalThis.__matipRequestHandler) {
    if (globalThis.AndroidServerBridge && typeof globalThis.AndroidServerBridge.onServerReady === 'function') {
      globalThis.AndroidServerBridge.onServerReady();
    }
  } else {
    setTimeout(waitReady, 25);
  }
})();
