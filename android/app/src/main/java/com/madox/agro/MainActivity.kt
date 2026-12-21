package com.madox.agro

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.provider.MediaStore
import android.util.Base64
import android.view.View
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream
import java.nio.charset.StandardCharsets

class MainActivity : AppCompatActivity() {

    companion object {
        private const val LOCAL_HOST = MatipLocalEngine.LOCAL_HOST
        private const val LOCAL_BASE_URL = MatipLocalEngine.LOCAL_BASE_URL
        private const val DOUBLE_BACK_EXIT_MS = 2000L
    }

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var pageProgress: ProgressBar
    private lateinit var splashOverlay: LinearLayout
    private lateinit var splashStatusText: TextView

    private val mainHandler = Handler(Looper.getMainLooper())
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingFileChooserParams: WebChromeClient.FileChooserParams? = null
    private var pendingCameraUri: Uri? = null
    private var pendingGeoOrigin: String? = null
    private var pendingGeoCallback: GeolocationPermissions.Callback? = null
    private var hasLoadedFirstPage = false
    private var lastBackPressedMs = 0L

    @Volatile
    private var canSwipeRefresh = true

    @Volatile
    private var isDestroyedFlag = false

    private inner class AndroidWebBridge {
        @JavascriptInterface
        fun setCanRefresh(allowed: Boolean) {
            canSwipeRefresh = allowed
        }
    }

    private inner class AndroidHttpBridge {
        @JavascriptInterface
        fun request(
            reqId: String,
            method: String,
            pathWithQuery: String,
            headersJson: String,
            bodyBase64: String,
            followRedirects: Boolean
        ) {
            val headersMap = LinkedHashMap<String, String>()
            try {
                val obj = JSONObject(headersJson)
                val keys = obj.keys()
                while (keys.hasNext()) {
                    val k = keys.next()
                    headersMap[k] = obj.optString(k, "")
                }
            } catch (_: Exception) {}

            val bodyBytes = if (bodyBase64.isNotEmpty()) {
                try {
                    Base64.decode(bodyBase64, Base64.DEFAULT)
                } catch (_: Exception) {
                    ByteArray(0)
                }
            } else {
                ByteArray(0)
            }

            MatipLocalEngine.dispatchWithRedirects(
                method,
                pathWithQuery,
                headersMap,
                bodyBytes,
                followRedirects
            ) { resp, finalUrl ->
                val headersArr = JSONArray()
                for ((k, v) in resp.headers) {
                    val pair = JSONArray()
                    pair.put(k)
                    pair.put(v)
                    headersArr.put(pair)
                }
                val respB64 = if (resp.bodyBytes.isNotEmpty()) {
                    Base64.encodeToString(resp.bodyBytes, Base64.NO_WRAP)
                } else {
                    ""
                }
                val callbackJs = "window.__onAndroidHttpResponse(" +
                    "${JSONObject.quote(reqId)}, " +
                    "${resp.status}, " +
                    "${JSONObject.quote(headersArr.toString())}, " +
                    "${JSONObject.quote(respB64)}, " +
                    "${JSONObject.quote(finalUrl)}" +
                    ");"
                mainHandler.post {
                    if (!isDestroyedFlag) {
                        webView.evaluateJavascript(callbackJs, null)
                    }
                }
            }
        }
    }

    private val locationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        val granted = (grants[Manifest.permission.ACCESS_FINE_LOCATION] == true) ||
            (grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true)
        pendingGeoCallback?.invoke(pendingGeoOrigin, granted, false)
        pendingGeoOrigin = null
        pendingGeoCallback = null
    }

    private val cameraPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ ->
        val params = pendingFileChooserParams
        pendingFileChooserParams = null
        launchFileChooserInternal(params)
    }

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback ?: return@registerForActivityResult
        filePathCallback = null
        val cameraUri = pendingCameraUri
        pendingCameraUri = null

        if (result.resultCode != Activity.RESULT_OK) {
            callback.onReceiveValue(null)
            return@registerForActivityResult
        }

        val data = result.data
        val uris = mutableListOf<Uri>()
        val clipData = data?.clipData
        if (clipData != null && clipData.itemCount > 0) {
            for (i in 0 until clipData.itemCount) {
                clipData.getItemAt(i).uri?.let { uris.add(it) }
            }
        } else if (data?.data != null) {
            data.data?.let { uris.add(it) }
        } else if (cameraUri != null) {
            uris.add(cameraUri)
        }

        if (uris.isNotEmpty()) {
            callback.onReceiveValue(uris.toTypedArray())
        } else {
            callback.onReceiveValue(
                WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
            )
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)

        rootContainer = findViewById(R.id.rootContainer)
        webView = findViewById(R.id.webView)
        swipeRefresh = findViewById(R.id.swipeRefresh)
        pageProgress = findViewById(R.id.pageProgress)
        splashOverlay = findViewById(R.id.splashOverlay)
        splashStatusText = findViewById(R.id.splashStatusText)

        configureSystemBarInsets()
        configureWebView()
        configureSwipeRefresh()
        configureBackNavigation()

        startLocalEngineAndLoad(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingDeepLink(intent)
    }

    private fun configureSystemBarInsets() {
        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or
                    WindowInsetsCompat.Type.displayCutout() or
                    WindowInsetsCompat.Type.ime()
            )
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            windowInsets
        }
        ViewCompat.requestApplyInsets(rootContainer)
    }

    private fun handleIncomingDeepLink(intent: Intent?): Boolean {
        val data = intent?.data ?: return false
        if (data.scheme == "madoxagro" && data.host == "auth") {
            val token = data.getQueryParameter("token").orEmpty()
            val redirectUrl = data.getQueryParameter("redirectUrl").orEmpty().ifBlank { "/dashboard" }
            if (token.isNotBlank()) {
                val bridgeUrl = "$LOCAL_BASE_URL/api/v1/auth/android-session?token=${Uri.encode(token)}&redirectUrl=${Uri.encode(redirectUrl)}"
                webView.loadUrl(bridgeUrl)
                return true
            }
        }
        return false
    }

    private fun startLocalEngineAndLoad(launchIntent: Intent?) {
        MatipLocalEngine.ensureStarted(this) {
            if (!isDestroyedFlag) {
                splashStatusText.text = "Loading Madoxs Agro..."
                if (!handleIncomingDeepLink(launchIntent)) {
                    webView.loadUrl("$LOCAL_BASE_URL/")
                }
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            allowContentAccess = true
            loadWithOverviewMode = true
            useWideViewPort = true
            builtInZoomControls = false
            displayZoomControls = false
            setSupportZoom(true)
            setSupportMultipleWindows(true)
            javaScriptCanOpenWindowsAutomatically = true
            setGeolocationEnabled(true)
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        webView.addJavascriptInterface(AndroidWebBridge(), "AndroidAppBridge")
        webView.addJavascriptInterface(AndroidHttpBridge(), "AndroidHttp")

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                if (newProgress in 1..99) {
                    pageProgress.visibility = View.VISIBLE
                    pageProgress.progress = newProgress
                } else {
                    pageProgress.visibility = View.GONE
                }
            }

            override fun onGeolocationPermissionsShowPrompt(
                origin: String,
                callback: GeolocationPermissions.Callback
            ) {
                val hasFine = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_FINE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED
                val hasCoarse = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED

                if (hasFine || hasCoarse) {
                    callback.invoke(origin, true, false)
                } else {
                    pendingGeoOrigin = origin
                    pendingGeoCallback = callback
                    locationPermissionLauncher.launch(
                        arrayOf(
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                        )
                    )
                }
            }

            override fun onJsAlert(
                view: WebView?,
                url: String?,
                message: String?,
                result: JsResult
            ): Boolean {
                MaterialAlertDialogBuilder(this@MainActivity)
                    .setTitle(R.string.app_name)
                    .setMessage(message ?: "")
                    .setCancelable(false)
                    .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }
                    .show()
                return true
            }

            override fun onJsConfirm(
                view: WebView?,
                url: String?,
                message: String?,
                result: JsResult
            ): Boolean {
                MaterialAlertDialogBuilder(this@MainActivity)
                    .setTitle(R.string.app_name)
                    .setMessage(message ?: "")
                    .setCancelable(false)
                    .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }
                    .setNegativeButton(android.R.string.cancel) { _, _ -> result.cancel() }
                    .show()
                return true
            }

            override fun onJsPrompt(
                view: WebView?,
                url: String?,
                message: String?,
                defaultValue: String?,
                result: JsPromptResult
            ): Boolean {
                val input = EditText(this@MainActivity).apply {
                    setText(defaultValue ?: "")
                }
                MaterialAlertDialogBuilder(this@MainActivity)
                    .setTitle(R.string.app_name)
                    .setMessage(message ?: "")
                    .setView(input)
                    .setCancelable(false)
                    .setPositiveButton(android.R.string.ok) { _, _ ->
                        result.confirm(input.text?.toString() ?: "")
                    }
                    .setNegativeButton(android.R.string.cancel) { _, _ -> result.cancel() }
                    .show()
                return true
            }

            override fun onCreateWindow(
                view: WebView,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?
            ): Boolean {
                val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
                val tempWebView = WebView(view.context).apply {
                    webViewClient = object : WebViewClient() {
                        override fun shouldOverrideUrlLoading(
                            popupView: WebView,
                            request: WebResourceRequest
                        ): Boolean {
                            val targetUri = request.url
                            handleNavigationUri(targetUri, fromPopup = true)
                            popupView.destroy()
                            return true
                        }
                    }
                }
                transport.webView = tempWebView
                resultMsg.sendToTarget()
                return true
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback
                pendingCameraUri = null

                val acceptsImage = acceptsImages(fileChooserParams)
                val wantsCapture = fileChooserParams?.isCaptureEnabled == true
                val hasCameraPerm = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.CAMERA
                ) == PackageManager.PERMISSION_GRANTED

                if ((acceptsImage || wantsCapture) && !hasCameraPerm) {
                    pendingFileChooserParams = fileChooserParams
                    cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
                    return true
                }

                return launchFileChooserInternal(fileChooserParams)
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest
            ): WebResourceResponse? {
                val reqUri = request.url
                val host = reqUri.host?.lowercase() ?: ""
                if ((reqUri.scheme == "http" || reqUri.scheme == "https") &&
                    (host == LOCAL_HOST || host == "localhost")
                ) {
                    val pathWithQuery = buildPathWithQuery(reqUri)
                    val hdrs = request.requestHeaders ?: emptyMap()
                    var resp = MatipLocalEngine.dispatchSync(
                        request.method ?: "GET",
                        pathWithQuery,
                        hdrs
                    )
                    MatipLocalEngine.applySetCookies(resp)

                    if (resp.status in listOf(301, 302, 303, 307, 308)) {
                        val location = resp.firstHeader("Location")
                        if (!location.isNullOrBlank()) {
                            val resolved = Uri.parse(LOCAL_BASE_URL).buildUpon().build().let {
                                java.net.URI(LOCAL_BASE_URL).resolve(location).toString()
                            }
                            val resolvedUri = Uri.parse(resolved)
                            val targetHost = resolvedUri.host?.lowercase() ?: ""
                            if (request.isForMainFrame) {
                                val isExternal = targetHost != LOCAL_HOST && targetHost != "localhost"
                                if (isExternal) {
                                    mainHandler.post {
                                        if (targetHost == "accounts.google.com" || targetHost.endsWith(".google.com")) {
                                            openCustomTab(resolvedUri)
                                        } else {
                                            openExternalIntent(resolvedUri)
                                        }
                                    }
                                    val backHtml = "<!doctype html><html><head><meta charset=\"utf-8\">" +
                                        "<script>if(history.length>1){history.back();}else{window.location.replace('${LOCAL_BASE_URL}/login');}</script>" +
                                        "</head><body style=\"background:#123C32\"></body></html>"
                                    return WebResourceResponse(
                                        "text/html",
                                        "utf-8",
                                        200,
                                        "OK",
                                        mapOf("Cache-Control" to "no-store"),
                                        ByteArrayInputStream(backHtml.toByteArray(StandardCharsets.UTF_8))
                                    )
                                } else {
                                    val navHtml = "<!doctype html><html><head><meta charset=\"utf-8\">" +
                                        "<script>window.location.replace(${JSONObject.quote(resolved)});</script>" +
                                        "</head><body></body></html>"
                                    return WebResourceResponse(
                                        "text/html",
                                        "utf-8",
                                        200,
                                        "OK",
                                        mapOf("Cache-Control" to "no-store"),
                                        ByteArrayInputStream(navHtml.toByteArray(StandardCharsets.UTF_8))
                                    )
                                }
                            } else if (targetHost == LOCAL_HOST || targetHost == "localhost") {
                                resp = MatipLocalEngine.dispatchSync(
                                    "GET",
                                    buildPathWithQuery(resolvedUri),
                                    hdrs
                                )
                                MatipLocalEngine.applySetCookies(resp)
                            }
                        }
                    }

                    return MatipLocalEngine.toWebResourceResponse(resp)
                }
                return super.shouldInterceptRequest(view, request)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                return handleNavigationUri(request.url)
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                canSwipeRefresh = true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                swipeRefresh.isRefreshing = false
                pageProgress.visibility = View.GONE
                CookieManager.getInstance().flush()
                injectAndroidScrollGuard()

                if (url != null && url != "about:blank") {
                    hideSplash()
                    hasLoadedFirstPage = true
                }
            }

            override fun onReceivedError(
                view: WebView,
                request: WebResourceRequest,
                error: WebResourceError
            ) {
                super.onReceivedError(view, request, error)
                if (!request.isForMainFrame) return

                swipeRefresh.isRefreshing = false
                pageProgress.visibility = View.GONE

                if (!hasLoadedFirstPage) {
                    mainHandler.postDelayed({
                        if (!isDestroyedFlag && !hasLoadedFirstPage) {
                            startLocalEngineAndLoad(null)
                        }
                    }, 300L)
                }
            }
        }

        webView.setDownloadListener { url, _, contentDisposition, mimetype, _ ->
            downloadFile(url, contentDisposition, mimetype)
        }
    }

    private fun buildPathWithQuery(uri: Uri): String {
        val p = uri.encodedPath?.takeIf { it.isNotBlank() } ?: "/"
        val q = uri.encodedQuery
        return if (!q.isNullOrBlank()) "$p?$q" else p
    }

    private fun injectAndroidScrollGuard() {
        val script = """
            (function() {
              if (window.__madoxAndroidScrollGuardInstalled) return;
              window.__madoxAndroidScrollGuardInstalled = true;
              function isVisibleModalOpen() {
                var sb = document.getElementById('mxSidebar');
                if (sb && sb.classList.contains('open')) return true;
                var openBackdrop = document.querySelector('.mx-modal-backdrop.open');
                if (openBackdrop) return true;
                var fixedOverlays = document.querySelectorAll('[style*="position: fixed"], [style*="position:fixed"]');
                for (var i = 0; i < fixedOverlays.length; i++) {
                  var el = fixedOverlays[i];
                  if (el.id === 'globalAskAiFab' || el.id === 'globalNeedHelpFab') continue;
                  var cs = window.getComputedStyle(el);
                  if (cs && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0') {
                    return true;
                  }
                }
                return false;
              }
              function hasScrolledInnerContainer(target) {
                var el = target;
                while (el && el !== document.body && el !== document.documentElement) {
                  if (el.scrollHeight > el.clientHeight + 2) {
                    var cs = window.getComputedStyle(el);
                    if (cs && (cs.overflowY === 'auto' || cs.overflowY === 'scroll')) {
                      return true;
                    }
                  }
                  el = el.parentElement;
                }
                return (window.scrollY || document.documentElement.scrollTop || 0) > 2;
              }
              document.addEventListener('touchstart', function(e) {
                try {
                  var blocked = isVisibleModalOpen() || hasScrolledInnerContainer(e.target);
                  if (window.AndroidAppBridge && typeof window.AndroidAppBridge.setCanRefresh === 'function') {
                    window.AndroidAppBridge.setCanRefresh(!blocked);
                  }
                } catch (err) {}
              }, { passive: true });
            })();
        """.trimIndent()
        webView.evaluateJavascript(script, null)
    }

    private fun acceptsImages(params: WebChromeClient.FileChooserParams?): Boolean {
        val types = params?.acceptTypes ?: return false
        return types.any { it.contains("image", ignoreCase = true) || it == "*/*" }
    }

    private fun launchFileChooserInternal(fileChooserParams: WebChromeClient.FileChooserParams?): Boolean {
        val acceptsImage = acceptsImages(fileChooserParams)
        val wantsCapture = fileChooserParams?.isCaptureEnabled == true
        val hasCameraPerm = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.CAMERA
        ) == PackageManager.PERMISSION_GRANTED

        var captureIntent: Intent? = null
        if ((acceptsImage || wantsCapture) && hasCameraPerm) {
            try {
                val photoDir = File(cacheDir, "camera_photos").apply { mkdirs() }
                val photoFile = File.createTempFile("madox_capture_", ".jpg", photoDir)
                val photoUri = FileProvider.getUriForFile(
                    this,
                    "${packageName}.fileprovider",
                    photoFile
                )
                pendingCameraUri = photoUri
                val candidate = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                    putExtra(MediaStore.EXTRA_OUTPUT, photoUri)
                    addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                if (candidate.resolveActivity(packageManager) != null) {
                    captureIntent = candidate
                } else {
                    pendingCameraUri = null
                }
            } catch (_: Exception) {
                pendingCameraUri = null
            }
        }

        if (wantsCapture && captureIntent != null) {
            return try {
                fileChooserLauncher.launch(captureIntent)
                true
            } catch (_: Exception) {
                pendingCameraUri = null
                false
            }
        }

        val contentIntent = try {
            fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = if (acceptsImage) "image/*" else "*/*"
            }
        } catch (_: Exception) {
            Intent(Intent.ACTION_GET_CONTENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = if (acceptsImage) "image/*" else "*/*"
            }
        }

        if (fileChooserParams?.mode == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE) {
            contentIntent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        }

        val chooser = Intent.createChooser(contentIntent, "Select file").apply {
            if (captureIntent != null) {
                putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(captureIntent))
            }
        }

        return try {
            fileChooserLauncher.launch(chooser)
            true
        } catch (_: Exception) {
            filePathCallback?.onReceiveValue(null)
            filePathCallback = null
            pendingCameraUri = null
            Toast.makeText(
                this,
                "Unable to open file picker on this device.",
                Toast.LENGTH_SHORT
            ).show()
            false
        }
    }

    private fun handleNavigationUri(uri: Uri, fromPopup: Boolean = false): Boolean {
        val scheme = uri.scheme?.lowercase() ?: return false

        if (scheme == "tel" || scheme == "mailto" || scheme == "sms" || scheme == "whatsapp") {
            openExternalIntent(uri)
            return true
        }

        if (scheme == "http" || scheme == "https") {
            val host = uri.host?.lowercase() ?: ""
            if (host == LOCAL_HOST || host == "localhost") {
                val path = uri.path ?: ""
                if (path.contains("/download", ignoreCase = true) || path.contains("/export", ignoreCase = true)) {
                    downloadFile(uri.toString(), "", "application/octet-stream")
                    return true
                }
                if ((path == "/api/v1/auth/google/initiate" || path == "/auth/google") &&
                    uri.getQueryParameter("platform") != "android"
                ) {
                    val androidUri = uri.buildUpon().appendQueryParameter("platform", "android").build()
                    webView.loadUrl(androidUri.toString())
                    return true
                }
                if (fromPopup) {
                    webView.loadUrl(uri.toString())
                    return true
                }
                return false
            }

            // Open Google OAuth in Chrome Custom Tabs so Google does not return 403 disallowed_useragent
            if (host == "accounts.google.com" || host.endsWith(".google.com")) {
                openCustomTab(uri)
                return true
            }

            openExternalIntent(uri)
            return true
        }

        return false
    }

    private fun openCustomTab(uri: Uri) {
        try {
            val customTabsIntent = CustomTabsIntent.Builder()
                .setShowTitle(true)
                .build()
            customTabsIntent.launchUrl(this, uri)
        } catch (_: Exception) {
            openExternalIntent(uri)
        }
    }

    private fun configureSwipeRefresh() {
        swipeRefresh.setColorSchemeResources(R.color.madox_emerald, R.color.madox_forest)
        swipeRefresh.setOnChildScrollUpCallback { _, _ -> !canSwipeRefresh || webView.scrollY > 0 }
        swipeRefresh.setOnRefreshListener {
            if (webView.url.isNullOrBlank() || webView.url == "about:blank") {
                webView.loadUrl("$LOCAL_BASE_URL/")
            } else {
                webView.reload()
            }
        }
    }

    private fun configureBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val closeUiScript = """
                    (function() {
                      var sb = document.getElementById('mxSidebar');
                      if (sb && sb.classList.contains('open')) {
                        if (typeof toggleSidebar === 'function') toggleSidebar();
                        else {
                          sb.classList.remove('open');
                          var bd = document.getElementById('mxSidebarBackdrop');
                          if (bd) bd.classList.remove('open');
                        }
                        return 'CLOSED';
                      }
                      var openModal = document.querySelector('.mx-modal-backdrop.open');
                      if (openModal) {
                        openModal.classList.remove('open');
                        return 'CLOSED';
                      }
                      var modalIds = ['askAiModal', 'mp-cart-modal', 'mp-detail-modal', 'profile-verify-modal', 'reviewSummaryModal', 'googleSetupModal'];
                      for (var i = 0; i < modalIds.length; i++) {
                        var m = document.getElementById(modalIds[i]);
                        if (m && window.getComputedStyle(m).display !== 'none') {
                          m.style.display = 'none';
                          return 'CLOSED';
                        }
                      }
                      var fixed = document.querySelectorAll('[style*="position: fixed"], [style*="position:fixed"]');
                      for (var j = 0; j < fixed.length; j++) {
                        var el = fixed[j];
                        if (el.id === 'globalAskAiFab' || el.id === 'globalNeedHelpFab') continue;
                        if (window.getComputedStyle(el).display !== 'none') {
                          el.style.display = 'none';
                          return 'CLOSED';
                        }
                      }
                      return 'NONE';
                    })();
                """.trimIndent()

                webView.evaluateJavascript(closeUiScript) { result ->
                    if (result != null && result.contains("CLOSED")) {
                        return@evaluateJavascript
                    }
                    if (webView.canGoBack()) {
                        webView.goBack()
                    } else {
                        val now = System.currentTimeMillis()
                        if (now - lastBackPressedMs <= DOUBLE_BACK_EXIT_MS) {
                            isEnabled = false
                            onBackPressedDispatcher.onBackPressed()
                        } else {
                            lastBackPressedMs = now
                            Toast.makeText(
                                this@MainActivity,
                                "Press back again to exit",
                                Toast.LENGTH_SHORT
                            ).show()
                        }
                    }
                }
            }
        })
    }

    private fun hideSplash() {
        if (splashOverlay.visibility == View.VISIBLE) {
            splashOverlay.animate()
                .alpha(0f)
                .setDuration(200)
                .withEndAction {
                    splashOverlay.visibility = View.GONE
                    splashOverlay.alpha = 1f
                }
                .start()
        }
    }

    private fun openExternalIntent(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (_: Exception) {
            Toast.makeText(this, "No app available to open link.", Toast.LENGTH_SHORT).show()
        }
    }

    private fun downloadFile(
        url: String,
        contentDisposition: String,
        mimetype: String
    ) {
        val parsed = Uri.parse(url)
        val host = parsed.host?.lowercase() ?: ""
        if (host != LOCAL_HOST && host != "localhost") {
            openExternalIntent(parsed)
            return
        }

        val pathWithQuery = buildPathWithQuery(parsed)
        val guessedName = URLUtil.guessFileName(url, contentDisposition, mimetype)
            .ifBlank { "madoxs_export.bin" }

        Thread {
            try {
                val resp = MatipLocalEngine.dispatchSync("GET", pathWithQuery, emptyMap())
                if (resp.status !in 200..299 || resp.bodyBytes.isEmpty()) {
                    mainHandler.post {
                        Toast.makeText(this, "Download unavailable (${resp.status}).", Toast.LENGTH_SHORT).show()
                    }
                    return@Thread
                }

                val ct = resp.firstHeader("Content-Type") ?: mimetype
                val disp = resp.firstHeader("Content-Disposition") ?: contentDisposition
                val finalName = URLUtil.guessFileName(url, disp, ct).ifBlank { guessedName }

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, finalName)
                        put(MediaStore.Downloads.MIME_TYPE, ct.substringBefore(';').trim().ifBlank { "application/octet-stream" })
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    if (uri != null) {
                        contentResolver.openOutputStream(uri)?.use { it.write(resp.bodyBytes) }
                    }
                } else {
                    @Suppress("DEPRECATION")
                    val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                    if (!dir.exists()) dir.mkdirs()
                    FileOutputStream(File(dir, finalName)).use { it.write(resp.bodyBytes) }
                }

                mainHandler.post {
                    Toast.makeText(this, "Saved $finalName to Downloads", Toast.LENGTH_SHORT).show()
                }
            } catch (_: Exception) {
                mainHandler.post {
                    Toast.makeText(this, "Failed to save download.", Toast.LENGTH_SHORT).show()
                }
            }
        }.start()
    }

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    override fun onDestroy() {
        isDestroyedFlag = true
        mainHandler.removeCallbacksAndMessages(null)
        super.onDestroy()
    }
}
