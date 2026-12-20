package com.madox.agro

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.AssetManager
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.provider.MediaStore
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
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : AppCompatActivity() {

    companion object {
        init {
            System.loadLibrary("native-lib")
            System.loadLibrary("node")
        }

        private const val LOCAL_PORT = 3000
        private const val LOCAL_HOST = "127.0.0.1"
        private const val LOCAL_BASE_URL = "http://$LOCAL_HOST:$LOCAL_PORT"
        private const val LOCAL_HEALTH_URL = "$LOCAL_BASE_URL/api/v1/health?format=json"
        private const val PREFS_NAME = "NODEJS_MOBILE_PREFS"
        private const val KEY_LAST_UPDATE = "NODEJS_MOBILE_APK_LastUpdateTime"
        private const val DOUBLE_BACK_EXIT_MS = 2000L

        @Volatile
        private var startedNodeAlready = false
    }

    private external fun startNodeWithArguments(
        arguments: Array<String>,
        homeDir: String,
        tmpDir: String
    ): Int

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

        startEmbeddedNodeAndLoad(intent)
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

    private fun startEmbeddedNodeAndLoad(launchIntent: Intent?) {
        if (!startedNodeAlready) {
            startedNodeAlready = true
            Thread {
                val nodeDir = File(filesDir, "nodejs-project").absolutePath
                if (wasApkUpdated() || !File(nodeDir, "main.js").exists()) {
                    extractBundledNodeProject(nodeDir)
                    saveLastUpdateTime()
                }
                startNodeWithArguments(
                    arrayOf("node", "$nodeDir/main.js"),
                    filesDir.absolutePath,
                    cacheDir.absolutePath
                )
            }.apply {
                name = "MatipNodeThread"
                start()
            }
        }

        waitForEmbeddedServerAndLoad(launchIntent)
    }

    private fun waitForEmbeddedServerAndLoad(launchIntent: Intent?) {
        Thread {
            val deadlineMs = System.currentTimeMillis() + 30_000L
            while (!isDestroyedFlag && System.currentTimeMillis() < deadlineMs) {
                if (isEmbeddedServerHealthy()) {
                    mainHandler.post {
                        if (!isDestroyedFlag) {
                            splashStatusText.text = "Loading Madoxs Agro..."
                            if (!handleIncomingDeepLink(launchIntent)) {
                                webView.loadUrl("$LOCAL_BASE_URL/")
                            }
                        }
                    }
                    return@Thread
                }
                try {
                    Thread.sleep(150L)
                } catch (_: InterruptedException) {
                    return@Thread
                }
            }

            mainHandler.post {
                if (!isDestroyedFlag) {
                    splashStatusText.text = "Finalizing startup..."
                    if (!handleIncomingDeepLink(launchIntent)) {
                        webView.loadUrl("$LOCAL_BASE_URL/")
                    }
                }
            }
        }.apply {
            name = "MatipHealthProbeThread"
            start()
        }
    }

    private fun isEmbeddedServerHealthy(): Boolean {
        var conn: HttpURLConnection? = null
        return try {
            val url = URL(LOCAL_HEALTH_URL)
            conn = (url.openConnection() as HttpURLConnection).apply {
                connectTimeout = 500
                readTimeout = 500
                requestMethod = "GET"
            }
            conn.responseCode == 200
        } catch (_: Exception) {
            false
        } finally {
            conn?.disconnect()
        }
    }

    private fun extractBundledNodeProject(nodeDir: String) {
        val targetRoot = File(nodeDir)
        if (!targetRoot.exists()) {
            targetRoot.mkdirs()
        }
        // Preserve user runtime persistence folder (data/) across APK updates;
        // overwrite server bundle and static assets cleanly.
        val assetsSubDir = File(targetRoot, "assets")
        if (assetsSubDir.exists()) {
            deleteFolderRecursively(assetsSubDir)
        }
        File(targetRoot, "main.js").delete()
        File(targetRoot, "server.cjs").delete()
        copyAssetFolder(applicationContext.assets, "nodejs-project", nodeDir)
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
                            handleNavigationUri(targetUri)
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
                            waitForEmbeddedServerAndLoad(null)
                        }
                    }, 500L)
                }
            }
        }

        webView.setDownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
            downloadFile(url, userAgent, contentDisposition, mimetype)
        }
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

    private fun handleNavigationUri(uri: Uri): Boolean {
        val scheme = uri.scheme?.lowercase() ?: return false

        if (scheme == "tel" || scheme == "mailto" || scheme == "sms" || scheme == "whatsapp") {
            openExternalIntent(uri)
            return true
        }

        if (scheme == "http" || scheme == "https") {
            val host = uri.host?.lowercase() ?: ""
            if (host == LOCAL_HOST || host == "localhost") {
                val path = uri.path ?: ""
                if (path.contains("/download", ignoreCase = true)) {
                    downloadFile(uri.toString(), webView.settings.userAgentString, "", "application/octet-stream")
                    return true
                }
                if ((path == "/api/v1/auth/google/initiate" || path == "/auth/google") &&
                    uri.getQueryParameter("platform") != "android"
                ) {
                    val androidUri = uri.buildUpon().appendQueryParameter("platform", "android").build()
                    webView.loadUrl(androidUri.toString())
                    return true
                }
                if (webView.url != uri.toString()) {
                    webView.loadUrl(uri.toString())
                }
                return true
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
        userAgent: String,
        contentDisposition: String,
        mimetype: String
    ) {
        try {
            val fileName = URLUtil.guessFileName(url, contentDisposition, mimetype)
            val request = DownloadManager.Request(Uri.parse(url)).apply {
                setMimeType(mimetype)
                val cookies = CookieManager.getInstance().getCookie(url)
                if (!cookies.isNullOrBlank()) {
                    addRequestHeader("Cookie", cookies)
                }
                if (userAgent.isNotBlank()) {
                    addRequestHeader("User-Agent", userAgent)
                }
                setTitle(fileName)
                setDescription("Downloading from Madoxs Agro...")
                setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName)
            }
            val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            dm.enqueue(request)
            Toast.makeText(this, "Downloading $fileName...", Toast.LENGTH_SHORT).show()
        } catch (_: Exception) {
            openExternalIntent(Uri.parse(url))
        }
    }

    private fun wasApkUpdated(): Boolean {
        val prefs = applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val previousLastUpdateTime = prefs.getLong(KEY_LAST_UPDATE, 0L)
        val lastUpdateTime = try {
            val info = applicationContext.packageManager.getPackageInfo(packageName, 0)
            info.lastUpdateTime
        } catch (_: PackageManager.NameNotFoundException) {
            1L
        }
        return lastUpdateTime != previousLastUpdateTime
    }

    private fun saveLastUpdateTime() {
        val lastUpdateTime = try {
            val info = applicationContext.packageManager.getPackageInfo(packageName, 0)
            info.lastUpdateTime
        } catch (_: PackageManager.NameNotFoundException) {
            1L
        }
        applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putLong(KEY_LAST_UPDATE, lastUpdateTime)
            .apply()
    }

    private fun deleteFolderRecursively(file: File): Boolean {
        return try {
            var res = true
            file.listFiles()?.forEach { child ->
                res = res && if (child.isDirectory) {
                    deleteFolderRecursively(child)
                } else {
                    child.delete()
                }
            }
            res && file.delete()
        } catch (_: Exception) {
            false
        }
    }

    private fun copyAssetFolder(
        assetManager: AssetManager,
        fromAssetPath: String,
        toPath: String
    ): Boolean {
        return try {
            val files = assetManager.list(fromAssetPath) ?: emptyArray()
            var res = true
            if (files.isEmpty()) {
                res = copyAsset(assetManager, fromAssetPath, toPath)
            } else {
                File(toPath).mkdirs()
                for (file in files) {
                    res = res && copyAssetFolder(
                        assetManager,
                        "$fromAssetPath/$file",
                        "$toPath/$file"
                    )
                }
            }
            res
        } catch (_: Exception) {
            false
        }
    }

    private fun copyAsset(
        assetManager: AssetManager,
        fromAssetPath: String,
        toPath: String
    ): Boolean {
        return try {
            assetManager.open(fromAssetPath).use { input ->
                val outFile = File(toPath)
                outFile.parentFile?.mkdirs()
                FileOutputStream(outFile).use { output ->
                    val buffer = ByteArray(8192)
                    while (true) {
                        val read = input.read(buffer)
                        if (read == -1) break
                        output.write(buffer, 0, read)
                    }
                    output.flush()
                }
            }
            true
        } catch (_: IOException) {
            false
        }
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
