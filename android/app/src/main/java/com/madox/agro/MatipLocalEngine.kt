package com.madox.agro

import android.annotation.SuppressLint
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.util.Base64
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.nio.charset.StandardCharsets
import java.security.spec.KeySpec
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicLong
import javax.crypto.Mac
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

data class LocalHttpResponse(
    val status: Int,
    val headers: List<Pair<String, String>>,
    val bodyBytes: ByteArray
) {
    fun firstHeader(name: String): String? =
        headers.firstOrNull { it.first.equals(name, ignoreCase = true) }?.second
}

object MatipLocalEngine {
    const val LOCAL_HOST = "127.0.0.1"
    const val LOCAL_PORT = 3000
    const val LOCAL_BASE_URL = "http://$LOCAL_HOST:$LOCAL_PORT"
    private const val BUNDLE_INTERNAL_PATH = "/_matip_internal/matip-server-bundle.js"

    private val mainHandler = Handler(Looper.getMainLooper())
    private val seq = AtomicLong(0L)
    private val pending = ConcurrentHashMap<String, (LocalHttpResponse) -> Unit>()

    @Volatile
    private var appContext: Context? = null

    @Volatile
    private var serverWebView: WebView? = null

    @Volatile
    private var readyLatch = CountDownLatch(1)

    @Volatile
    var isReady: Boolean = false
        private set

    private val readyListeners = ConcurrentHashMap.newKeySet<() -> Unit>()

    fun ensureStarted(context: Context, onReady: () -> Unit) {
        val ctx = context.applicationContext
        appContext = ctx
        if (isReady) {
            onReady()
            return
        }
        readyListeners.add(onReady)

        mainHandler.post {
            if (serverWebView != null) {
                if (isReady) notifyReadyListeners()
                return@post
            }
            initServerWebView(ctx)
        }
    }

    private fun notifyReadyListeners() {
        val iter = readyListeners.iterator()
        while (iter.hasNext()) {
            val listener = iter.next()
            iter.remove()
            mainHandler.post { listener() }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun initServerWebView(ctx: Context) {
        val wv = WebView(ctx)
        serverWebView = wv

        with(wv.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_NO_CACHE
        }

        wv.addJavascriptInterface(AndroidServerFs(ctx.filesDir), "AndroidServerFs")
        wv.addJavascriptInterface(AndroidServerCrypto(), "AndroidServerCrypto")
        wv.addJavascriptInterface(AndroidServerBridge(), "AndroidServerBridge")

        wv.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest
            ): WebResourceResponse? {
                val path = request.url.path ?: ""
                if (path == BUNDLE_INTERNAL_PATH) {
                    return try {
                        val stream = ctx.assets.open("matip-server-bundle.js")
                        WebResourceResponse(
                            "application/javascript",
                            "utf-8",
                            200,
                            "OK",
                            mapOf("Cache-Control" to "no-store"),
                            stream
                        )
                    } catch (_: Exception) {
                        null
                    }
                }
                return super.shouldInterceptRequest(view, request)
            }
        }

        val html = "<!doctype html><html><head><meta charset=\"utf-8\">" +
            "<script src=\"$LOCAL_BASE_URL$BUNDLE_INTERNAL_PATH\"></script>" +
            "</head><body></body></html>"
        wv.loadDataWithBaseURL("$LOCAL_BASE_URL/_engine", html, "text/html", "utf-8", null)
    }

    fun dispatchSync(
        method: String,
        urlPathWithQuery: String,
        headers: Map<String, String>,
        bodyBytes: ByteArray = ByteArray(0),
        timeoutSec: Long = 20L
    ): LocalHttpResponse {
        if (!isReady) {
            readyLatch.await(timeoutSec, TimeUnit.SECONDS)
        }
        val latch = CountDownLatch(1)
        var result: LocalHttpResponse? = null
        dispatchAsync(method, urlPathWithQuery, headers, bodyBytes) { resp ->
            result = resp
            latch.countDown()
        }
        if (!latch.await(timeoutSec, TimeUnit.SECONDS)) {
            return LocalHttpResponse(
                504,
                listOf("Content-Type" to "application/json"),
                "{\"error\":\"Local engine timeout\"}".toByteArray(StandardCharsets.UTF_8)
            )
        }
        return result ?: LocalHttpResponse(
            500,
            listOf("Content-Type" to "application/json"),
            "{\"error\":\"Empty engine response\"}".toByteArray(StandardCharsets.UTF_8)
        )
    }

    fun dispatchAsync(
        method: String,
        urlPathWithQuery: String,
        headers: Map<String, String>,
        bodyBytes: ByteArray = ByteArray(0),
        callback: (LocalHttpResponse) -> Unit
    ) {
        val reqId = "m_" + seq.incrementAndGet()
        val reqJsonObj = JSONObject().apply {
            put("method", method.uppercase())
            put("url", urlPathWithQuery)
            val hdrObj = JSONObject()
            for ((k, v) in headers) {
                hdrObj.put(k.lowercase(), v)
            }
            if (!hdrObj.has("cookie")) {
                val cmCookie = try {
                    CookieManager.getInstance().getCookie("$LOCAL_BASE_URL/")
                } catch (_: Exception) {
                    null
                }
                if (!cmCookie.isNullOrBlank()) {
                    hdrObj.put("cookie", cmCookie)
                }
            }
            put("headers", hdrObj)
            put("bodyBase64", if (bodyBytes.isNotEmpty()) Base64.encodeToString(bodyBytes, Base64.NO_WRAP) else "")
        }

        val invokeJs = {
            pending[reqId] = callback
            val js = "window.__matipAndroidDispatch(${JSONObject.quote(reqId)}, ${JSONObject.quote(reqJsonObj.toString())});"
            val wv = serverWebView
            if (wv == null) {
                pending.remove(reqId)
                callback(
                    LocalHttpResponse(
                        503,
                        listOf("Content-Type" to "application/json"),
                        "{\"error\":\"Engine not initialized\"}".toByteArray(StandardCharsets.UTF_8)
                    )
                )
            } else {
                wv.evaluateJavascript(js, null)
            }
        }

        if (isReady) {
            mainHandler.post(invokeJs)
        } else {
            ensureStarted(appContext ?: return) {
                invokeJs()
            }
        }
    }

    fun dispatchWithRedirects(
        initialMethod: String,
        initialPathWithQuery: String,
        headers: Map<String, String>,
        bodyBytes: ByteArray,
        followRedirects: Boolean,
        maxHops: Int = 5,
        onComplete: (LocalHttpResponse, String) -> Unit
    ) {
        var currentMethod = initialMethod
        var currentPath = initialPathWithQuery
        var currentBody = bodyBytes
        var hops = 0

        fun step() {
            dispatchAsync(currentMethod, currentPath, headers, currentBody) { resp ->
                applySetCookies(resp)
                val loc = resp.firstHeader("Location")
                if (followRedirects && resp.status in listOf(301, 302, 303, 307, 308) && !loc.isNullOrBlank() && hops < maxHops) {
                    val isExternal = (loc.startsWith("http://", true) || loc.startsWith("https://", true)) &&
                        !loc.startsWith(LOCAL_BASE_URL, true) &&
                        !loc.startsWith("http://localhost:$LOCAL_PORT", true)
                    if (!isExternal) {
                        hops++
                        currentPath = if (loc.startsWith("http://", true) || loc.startsWith("https://", true)) {
                            val idx = loc.indexOf('/', loc.indexOf("://") + 3)
                            if (idx >= 0) loc.substring(idx) else "/"
                        } else if (loc.startsWith("/")) {
                            loc
                        } else {
                            "/$loc"
                        }
                        if (resp.status in listOf(301, 302, 303) && currentMethod.equals("POST", true)) {
                            currentMethod = "GET"
                            currentBody = ByteArray(0)
                        }
                        step()
                        return@dispatchAsync
                    }
                }
                onComplete(resp, "$LOCAL_BASE_URL$currentPath")
            }
        }
        step()
    }

    fun applySetCookies(resp: LocalHttpResponse) {
        val cm = CookieManager.getInstance()
        var changed = false
        for ((k, v) in resp.headers) {
            if (k.equals("set-cookie", ignoreCase = true) && v.isNotBlank()) {
                cm.setCookie("$LOCAL_BASE_URL/", v)
                changed = true
            }
        }
        if (changed) {
            cm.flush()
        }
    }

    fun reasonForStatus(status: Int): String = when (status) {
        200 -> "OK"
        201 -> "Created"
        204 -> "No Content"
        301 -> "Moved Permanently"
        302 -> "Found"
        303 -> "See Other"
        304 -> "Not Modified"
        307 -> "Temporary Redirect"
        308 -> "Permanent Redirect"
        400 -> "Bad Request"
        401 -> "Unauthorized"
        403 -> "Forbidden"
        404 -> "Not Found"
        409 -> "Conflict"
        429 -> "Too Many Requests"
        500 -> "Internal Server Error"
        503 -> "Service Unavailable"
        504 -> "Gateway Timeout"
        else -> "OK"
    }

    fun toWebResourceResponse(resp: LocalHttpResponse): WebResourceResponse {
        val rawCt = resp.firstHeader("Content-Type") ?: "text/html; charset=utf-8"
        val parts = rawCt.split(';').map { it.trim() }
        val mime = parts.firstOrNull()?.takeIf { it.isNotBlank() } ?: "text/html"
        var encoding = "utf-8"
        for (p in parts.drop(1)) {
            if (p.startsWith("charset=", ignoreCase = true)) {
                encoding = p.substringAfter('=').trim().ifBlank { "utf-8" }
            }
        }
        val hdrMap = LinkedHashMap<String, String>()
        for ((k, v) in resp.headers) {
            if (!k.equals("set-cookie", ignoreCase = true) && !k.equals("content-length", ignoreCase = true)) {
                hdrMap[k] = v
            }
        }
        hdrMap["Cache-Control"] = "no-store"
        return WebResourceResponse(
            mime,
            encoding,
            resp.status,
            reasonForStatus(resp.status),
            hdrMap,
            ByteArrayInputStream(resp.bodyBytes)
        )
    }

    private class AndroidServerBridge {
        @JavascriptInterface
        fun onServerReady() {
            isReady = true
            readyLatch.countDown()
            notifyReadyListeners()
        }

        @JavascriptInterface
        fun onResponse(requestId: String, status: Int, headersJson: String, bodyBase64: String) {
            val cb = pending.remove(requestId) ?: return
            val parsedHeaders = mutableListOf<Pair<String, String>>()
            try {
                val arr = JSONArray(headersJson)
                for (i in 0 until arr.length()) {
                    val pair = arr.optJSONArray(i) ?: continue
                    val name = pair.optString(0, "")
                    val value = pair.optString(1, "")
                    if (name.isNotBlank()) parsedHeaders.add(name to value)
                }
            } catch (_: Exception) {}
            val bytes = if (bodyBase64.isNotEmpty()) {
                try {
                    Base64.decode(bodyBase64, Base64.DEFAULT)
                } catch (_: Exception) {
                    ByteArray(0)
                }
            } else {
                ByteArray(0)
            }
            cb(LocalHttpResponse(status, parsedHeaders, bytes))
        }
    }

    private class AndroidServerFs(private val baseDir: File) {
        private val baseCanonical = baseDir.canonicalFile

        private fun resolveSafe(relPath: String): File? {
            val cleaned = relPath.trimStart('/')
            if (cleaned.isBlank()) return baseCanonical
            val candidate = File(baseCanonical, cleaned).canonicalFile
            val basePath = baseCanonical.path
            val candPath = candidate.path
            return if (candPath == basePath || candPath.startsWith(basePath + File.separator)) candidate else null
        }

        @JavascriptInterface
        fun exists(relPath: String): Boolean {
            val f = resolveSafe(relPath) ?: return false
            return f.exists()
        }

        @JavascriptInterface
        fun mkdir(relPath: String) {
            val f = resolveSafe(relPath) ?: return
            if (!f.exists()) f.mkdirs()
        }

        @JavascriptInterface
        fun readText(relPath: String): String? {
            val f = resolveSafe(relPath) ?: return null
            if (!f.exists() || !f.isFile) return null
            return try {
                f.readText(StandardCharsets.UTF_8)
            } catch (_: Exception) {
                null
            }
        }

        @JavascriptInterface
        fun writeText(relPath: String, content: String) {
            val f = resolveSafe(relPath) ?: return
            try {
                f.parentFile?.let { if (!it.exists()) it.mkdirs() }
                val tmp = File(f.parentFile ?: baseCanonical, f.name + ".tmp")
                tmp.writeText(content, StandardCharsets.UTF_8)
                if (!tmp.renameTo(f)) {
                    f.writeText(content, StandardCharsets.UTF_8)
                    tmp.delete()
                }
            } catch (_: Exception) {}
        }
    }

    private class AndroidServerCrypto {
        @JavascriptInterface
        fun pbkdf2Hex(
            pwdBase64: String,
            saltBase64: String,
            iterations: Int,
            keyLenBytes: Int,
            digest: String
        ): String? {
            return try {
                val pwdBytes = Base64.decode(pwdBase64, Base64.DEFAULT)
                val saltBytes = Base64.decode(saltBase64, Base64.DEFAULT)
                val chars = String(pwdBytes, StandardCharsets.UTF_8).toCharArray()
                val alg = if (digest.equals("sha256", true)) "PBKDF2WithHmacSHA256" else "PBKDF2WithHmacSHA512"
                val derived: ByteArray = try {
                    val skf = SecretKeyFactory.getInstance(alg)
                    val spec: KeySpec = PBEKeySpec(chars, saltBytes, iterations, keyLenBytes * 8)
                    skf.generateSecret(spec).encoded
                } catch (_: Exception) {
                    val macAlg = if (digest.equals("sha256", true)) "HmacSHA256" else "HmacSHA512"
                    pbkdf2Fallback(macAlg, pwdBytes, saltBytes, iterations, keyLenBytes)
                }
                val sb = StringBuilder(derived.size * 2)
                for (b in derived) {
                    sb.append(String.format("%02x", b))
                }
                sb.toString()
            } catch (_: Exception) {
                null
            }
        }

        private fun pbkdf2Fallback(
            macAlg: String,
            password: ByteArray,
            salt: ByteArray,
            iterations: Int,
            dkLen: Int
        ): ByteArray {
            val mac = Mac.getInstance(macAlg)
            mac.init(SecretKeySpec(password, macAlg))
            val hLen = mac.macLength
            val l = (dkLen + hLen - 1) / hLen
            val out = ByteArray(dkLen)
            var outOffset = 0
            for (i in 1..l) {
                val block = ByteArray(salt.size + 4)
                System.arraycopy(salt, 0, block, 0, salt.size)
                block[salt.size] = ((i ushr 24) and 0xff).toByte()
                block[salt.size + 1] = ((i ushr 16) and 0xff).toByte()
                block[salt.size + 2] = ((i ushr 8) and 0xff).toByte()
                block[salt.size + 3] = (i and 0xff).toByte()
                var u = mac.doFinal(block)
                val t = u.copyOf()
                for (c in 2..iterations) {
                    u = mac.doFinal(u)
                    for (k in u.indices) {
                        t[k] = (t[k].toInt() xor u[k].toInt()).toByte()
                    }
                }
                val copyLen = minOf(hLen, dkLen - outOffset)
                System.arraycopy(t, 0, out, outOffset, copyLen)
                outOffset += copyLen
            }
            return out
        }
    }
}
