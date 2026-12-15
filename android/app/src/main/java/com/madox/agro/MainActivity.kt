package com.madox.agro

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.provider.MediaStore
import android.view.View
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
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
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import com.google.android.material.button.MaterialButton
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.textfield.TextInputEditText
import java.io.File
import java.net.HttpURLConnection
import java.net.Inet4Address
import java.net.URL
import java.util.concurrent.CountDownLatch
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import java.util.concurrent.atomic.AtomicReference

class MainActivity : AppCompatActivity() {

    companion object {
        private const val PREFS_NAME = "madox_agro_prefs"
        private const val KEY_SERVER_URL = "server_url"
        private const val ACTION_OPEN_SETTINGS = "com.madox.agro.OPEN_SETTINGS"
        private const val PREFLIGHT_TIMEOUT_MS = 5000
        private const val WEBVIEW_LOAD_WATCHDOG_MS = 15000L
        private const val MATIP_DEFAULT_PORT = 3000
    }

    private lateinit var webView: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var pageProgress: ProgressBar
    private lateinit var splashOverlay: LinearLayout
    private lateinit var splashStatusText: TextView
    private lateinit var cancelConnectButton: MaterialButton
    private lateinit var setupOverlay: ScrollView
    private lateinit var errorBanner: TextView
    private lateinit var serverUrlInput: TextInputEditText
    private lateinit var connectButton: MaterialButton
    private lateinit var scanWifiButton: MaterialButton
    private lateinit var retryButton: MaterialButton

    private val mainHandler = Handler(Looper.getMainLooper())
    private val networkExecutor: ExecutorService = Executors.newSingleThreadExecutor()
    private val attemptCounter = AtomicInteger(0)

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingFileChooserParams: WebChromeClient.FileChooserParams? = null
    private var pendingCameraUri: Uri? = null

    private var pendingGeoOrigin: String? = null
    private var pendingGeoCallback: GeolocationPermissions.Callback? = null

    private var activeServerHost: String? = null
    private var lastAttemptedUrl: String? = null
    private var hasLoadedFirstPage = false

    private var loadWatchdogRunnable: Runnable? = null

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
        } else if (data != null) {
            callback.onReceiveValue(
                WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
            )
        } else {
            callback.onReceiveValue(null)
        }
    }

    private val cameraPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        val params = pendingFileChooserParams
        pendingFileChooserParams = null
        launchFileChooserWithOptionalCamera(params, includeCamera = granted)
    }

    private val locationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        val origin = pendingGeoOrigin
        val callback = pendingGeoCallback
        pendingGeoOrigin = null
        pendingGeoCallback = null

        val granted = grants[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        callback?.invoke(origin, granted, granted)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.webView)
        swipeRefresh = findViewById(R.id.swipeRefresh)
        pageProgress = findViewById(R.id.pageProgress)
        splashOverlay = findViewById(R.id.splashOverlay)
        splashStatusText = findViewById(R.id.splashStatusText)
        cancelConnectButton = findViewById(R.id.cancelConnectButton)
        setupOverlay = findViewById(R.id.setupOverlay)
        errorBanner = findViewById(R.id.errorBanner)
        serverUrlInput = findViewById(R.id.serverUrlInput)
        connectButton = findViewById(R.id.connectButton)
        scanWifiButton = findViewById(R.id.scanWifiButton)
        retryButton = findViewById(R.id.retryButton)

        configureWebView()
        configureSwipeRefresh()
        configureSetupControls()
        configureBackNavigation()

        handleIncomingIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingIntent(intent)
    }

    private fun handleIncomingIntent(intent: Intent?) {
        val currentUrl = getSavedOrDefaultServerUrl()
        if (intent?.action == ACTION_OPEN_SETTINGS) {
            cancelActiveConnectionAttempt()
            showSetupScreen(
                prefillUrl = currentUrl,
                errorMessage = null,
                allowRetry = currentUrl.isNotBlank()
            )
            return
        }

        if (currentUrl.isBlank()) {
            showSetupScreen(prefillUrl = "", errorMessage = null, allowRetry = false)
        } else {
            probeAndLoadServerUrl(currentUrl)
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
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            cacheMode = WebSettings.LOAD_DEFAULT
        }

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
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                if (callback == null || origin == null) return
                val hasFine = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_FINE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED
                val hasCoarse = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED

                if (hasFine || hasCoarse) {
                    callback.invoke(origin, true, true)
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

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback

                val acceptsImage = acceptsImages(fileChooserParams)
                if (acceptsImage && ContextCompat.checkSelfPermission(
                        this@MainActivity,
                        Manifest.permission.CAMERA
                    ) != PackageManager.PERMISSION_GRANTED
                ) {
                    pendingFileChooserParams = fileChooserParams
                    cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
                    return true
                }

                return launchFileChooserWithOptionalCamera(
                    fileChooserParams = fileChooserParams,
                    includeCamera = acceptsImage
                )
            }

            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?
            ): Boolean {
                val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
                val tempWebView = WebView(this@MainActivity)
                tempWebView.webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        v: WebView,
                        request: WebResourceRequest
                    ): Boolean {
                        handleNewWindowUri(request.url)
                        v.destroy()
                        return true
                    }

                    @Deprecated("Deprecated in Java")
                    override fun shouldOverrideUrlLoading(v: WebView, url: String?): Boolean {
                        if (!url.isNullOrBlank()) {
                            handleNewWindowUri(Uri.parse(url))
                        }
                        v.destroy()
                        return true
                    }
                }
                transport.webView = tempWebView
                resultMsg.sendToTarget()
                return true
            }

            override fun onJsAlert(
                view: WebView?,
                url: String?,
                message: String?,
                result: JsResult?
            ): Boolean {
                var resolved = false
                MaterialAlertDialogBuilder(this@MainActivity)
                    .setTitle(R.string.app_name)
                    .setMessage(message ?: "")
                    .setPositiveButton("OK") { _, _ ->
                        if (!resolved) {
                            resolved = true
                            result?.confirm()
                        }
                    }
                    .setOnCancelListener {
                        if (!resolved) {
                            resolved = true
                            result?.confirm()
                        }
                    }
                    .setOnDismissListener {
                        if (!resolved) {
                            resolved = true
                            result?.confirm()
                        }
                    }
                    .show()
                return true
            }

            override fun onJsConfirm(
                view: WebView?,
                url: String?,
                message: String?,
                result: JsResult?
            ): Boolean {
                var resolved = false
                MaterialAlertDialogBuilder(this@MainActivity)
                    .setTitle(R.string.app_name)
                    .setMessage(message ?: "")
                    .setPositiveButton("Confirm") { _, _ ->
                        if (!resolved) {
                            resolved = true
                            result?.confirm()
                        }
                    }
                    .setNegativeButton("Cancel") { _, _ ->
                        if (!resolved) {
                            resolved = true
                            result?.cancel()
                        }
                    }
                    .setOnCancelListener {
                        if (!resolved) {
                            resolved = true
                            result?.cancel()
                        }
                    }
                    .setOnDismissListener {
                        if (!resolved) {
                            resolved = true
                            result?.cancel()
                        }
                    }
                    .show()
                return true
            }

            override fun onJsPrompt(
                view: WebView?,
                url: String?,
                message: String?,
                defaultValue: String?,
                result: JsPromptResult?
            ): Boolean {
                var resolved = false
                val input = EditText(this@MainActivity).apply {
                    setText(defaultValue ?: "")
                }
                MaterialAlertDialogBuilder(this@MainActivity)
                    .setTitle(R.string.app_name)
                    .setMessage(message ?: "")
                    .setView(input)
                    .setPositiveButton("OK") { _, _ ->
                        if (!resolved) {
                            resolved = true
                            result?.confirm(input.text?.toString() ?: "")
                        }
                    }
                    .setNegativeButton("Cancel") { _, _ ->
                        if (!resolved) {
                            resolved = true
                            result?.cancel()
                        }
                    }
                    .setOnCancelListener {
                        if (!resolved) {
                            resolved = true
                            result?.cancel()
                        }
                    }
                    .setOnDismissListener {
                        if (!resolved) {
                            resolved = true
                            result?.cancel()
                        }
                    }
                    .show()
                return true
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val uri = request.url
                val scheme = uri.scheme?.lowercase() ?: return false

                if (scheme == "tel" || scheme == "mailto" || scheme == "sms" || scheme == "whatsapp") {
                    openExternalIntent(uri)
                    return true
                }

                if (scheme == "http" || scheme == "https") {
                    val targetHost = uri.host?.lowercase()
                    val serverHost = activeServerHost?.lowercase()
                    if (serverHost != null && targetHost == serverHost) {
                        return false
                    }
                    if (targetHost != null && (targetHost.endsWith("google.com") || targetHost.endsWith("googleusercontent.com"))) {
                        val path = uri.path ?: ""
                        if (path.contains("oauth", ignoreCase = true) || targetHost.startsWith("accounts.")) {
                            return false
                        }
                    }
                    openExternalIntent(uri)
                    return true
                }

                return false
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                if (url != null && url != "about:blank") {
                    lastAttemptedUrl = url
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                cancelLoadWatchdog()
                swipeRefresh.isRefreshing = false
                pageProgress.visibility = View.GONE
                CookieManager.getInstance().flush()

                if (url != null && url != "about:blank" && setupOverlay.visibility != View.VISIBLE) {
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

                cancelLoadWatchdog()
                swipeRefresh.isRefreshing = false
                pageProgress.visibility = View.GONE

                // Preserve /mobile offline PWA outbox mode if user is already on /mobile
                val failingPath = request.url.path.orEmpty()
                if (hasLoadedFirstPage && failingPath.startsWith("/mobile")) {
                    return
                }

                val currentUrl = getSavedOrDefaultServerUrl()
                val description = error.description?.toString()?.takeIf { it.isNotBlank() }
                    ?: "Could not reach server."
                showSetupScreen(
                    prefillUrl = currentUrl,
                    errorMessage = buildFriendlyErrorMessage(currentUrl, description),
                    allowRetry = currentUrl.isNotBlank()
                )
            }
        }

        webView.setDownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
            downloadFile(url, userAgent, contentDisposition, mimetype)
        }
    }

    private fun handleNewWindowUri(uri: Uri) {
        val scheme = uri.scheme?.lowercase().orEmpty()
        if (scheme == "http" || scheme == "https") {
            val targetHost = uri.host?.lowercase()
            val serverHost = activeServerHost?.lowercase()
            if (serverHost != null && targetHost == serverHost) {
                val path = uri.path.orEmpty()
                if (path.contains("/download", ignoreCase = true) || path.contains("export", ignoreCase = true)) {
                    downloadFile(
                        url = uri.toString(),
                        userAgent = webView.settings.userAgentString,
                        contentDisposition = "",
                        mimetype = "application/octet-stream"
                    )
                } else {
                    webView.loadUrl(uri.toString())
                }
                return
            }
        }
        openExternalIntent(uri)
    }

    private fun acceptsImages(params: WebChromeClient.FileChooserParams?): Boolean {
        val types = params?.acceptTypes ?: return true
        if (types.isEmpty()) return true
        return types.any { t ->
            t.isBlank() || t == "*/*" || t.contains("image", ignoreCase = true) ||
                t.contains("png", ignoreCase = true) || t.contains("jpg", ignoreCase = true) ||
                t.contains("jpeg", ignoreCase = true) || t.contains("webp", ignoreCase = true)
        }
    }

    private fun launchFileChooserWithOptionalCamera(
        fileChooserParams: WebChromeClient.FileChooserParams?,
        includeCamera: Boolean
    ): Boolean {
        val baseIntent = try {
            fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "*/*"
            }
        } catch (_: Exception) {
            Intent(Intent.ACTION_GET_CONTENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "*/*"
            }
        }

        if (fileChooserParams?.mode == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE) {
            baseIntent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        }

        val chooserIntent = Intent(Intent.ACTION_CHOOSER).apply {
            putExtra(Intent.EXTRA_INTENT, baseIntent)
            putExtra(Intent.EXTRA_TITLE, "Select File or Take Photo")
        }

        if (includeCamera) {
            createCameraImageUri()?.let { photoUri ->
                pendingCameraUri = photoUri
                val cameraIntent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                    putExtra(MediaStore.EXTRA_OUTPUT, photoUri)
                    addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                chooserIntent.putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(cameraIntent))
            }
        }

        return try {
            fileChooserLauncher.launch(chooserIntent)
            true
        } catch (_: Exception) {
            pendingCameraUri = null
            filePathCallback = null
            Toast.makeText(
                this,
                "Unable to open file picker on this device.",
                Toast.LENGTH_SHORT
            ).show()
            false
        }
    }

    private fun createCameraImageUri(): Uri? {
        return try {
            val dir = File(cacheDir, "camera_photos").apply { mkdirs() }
            val file = File.createTempFile("madox_${System.currentTimeMillis()}_", ".jpg", dir)
            FileProvider.getUriForFile(this, "${packageName}.fileprovider", file)
        } catch (_: Exception) {
            null
        }
    }

    private fun configureSwipeRefresh() {
        swipeRefresh.setColorSchemeResources(R.color.madox_emerald, R.color.madox_forest)
        swipeRefresh.setOnChildScrollUpCallback { _, _ -> webView.scrollY > 0 }
        swipeRefresh.setOnRefreshListener {
            if (webView.url.isNullOrBlank() || webView.url == "about:blank") {
                val url = getSavedOrDefaultServerUrl()
                if (url.isNotBlank()) {
                    probeAndLoadServerUrl(url)
                } else {
                    swipeRefresh.isRefreshing = false
                }
            } else {
                webView.reload()
            }
        }
    }

    private fun configureSetupControls() {
        connectButton.setOnClickListener { submitServerUrl() }
        scanWifiButton.setOnClickListener { scanWifiForMatipServer() }
        cancelConnectButton.setOnClickListener {
            cancelActiveConnectionAttempt()
            val currentUrl = getSavedOrDefaultServerUrl()
            showSetupScreen(
                prefillUrl = currentUrl,
                errorMessage = null,
                allowRetry = currentUrl.isNotBlank()
            )
        }
        serverUrlInput.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_GO || actionId == EditorInfo.IME_ACTION_DONE) {
                submitServerUrl()
                true
            } else {
                false
            }
        }
        retryButton.setOnClickListener {
            val target = lastAttemptedUrl?.takeIf { it != "about:blank" } ?: getSavedOrDefaultServerUrl()
            if (target.isNotBlank()) {
                probeAndLoadServerUrl(target)
            }
        }
    }

    private fun configureBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (splashOverlay.visibility == View.VISIBLE) {
                    cancelActiveConnectionAttempt()
                    val currentUrl = getSavedOrDefaultServerUrl()
                    showSetupScreen(
                        prefillUrl = currentUrl,
                        errorMessage = null,
                        allowRetry = currentUrl.isNotBlank()
                    )
                    return
                }
                if (setupOverlay.visibility == View.VISIBLE && hasLoadedFirstPage) {
                    setupOverlay.visibility = View.GONE
                    return
                }
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })
    }

    private fun submitServerUrl() {
        val raw = serverUrlInput.text?.toString()?.trim().orEmpty()
        val normalized = normalizeServerUrl(raw)
        if (normalized == null) {
            errorBanner.text = "Please enter a valid http:// or https:// website URL."
            errorBanner.visibility = View.VISIBLE
            return
        }

        saveServerUrl(normalized)
        probeAndLoadServerUrl(normalized)
    }

    private fun saveServerUrl(normalized: String) {
        getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_SERVER_URL, normalized)
            .apply()
    }

    private fun normalizeServerUrl(raw: String): String? {
        if (raw.isBlank()) return null
        val withScheme = if (raw.startsWith("http://", ignoreCase = true) ||
            raw.startsWith("https://", ignoreCase = true)
        ) {
            raw
        } else if (raw.matches(Regex("^\\d+\\.\\d+\\.\\d+\\.\\d+(:\\d+)?(/.*)?$")) ||
            raw.startsWith("localhost", ignoreCase = true)
        ) {
            "http://$raw"
        } else {
            "https://$raw"
        }
        val parsed = Uri.parse(withScheme)
        val host = parsed.host
        if (host.isNullOrBlank()) return null
        return withScheme.trimEnd('/')
    }

    private fun getSavedOrDefaultServerUrl(): String {
        val saved = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_SERVER_URL, "")
            ?.trim()
            .orEmpty()
        if (saved.isNotBlank()) return saved
        return BuildConfig.DEFAULT_SERVER_URL.trim().trimEnd('/')
    }

    private fun cancelActiveConnectionAttempt() {
        attemptCounter.incrementAndGet()
        cancelLoadWatchdog()
        webView.stopLoading()
    }

    private fun cancelLoadWatchdog() {
        loadWatchdogRunnable?.let { mainHandler.removeCallbacks(it) }
        loadWatchdogRunnable = null
    }

    private fun probeAndLoadServerUrl(url: String) {
        val attemptId = attemptCounter.incrementAndGet()
        cancelLoadWatchdog()

        val parsed = Uri.parse(url)
        val host = parsed.host.orEmpty()
        activeServerHost = host
        lastAttemptedUrl = url

        if (!isNetworkAvailable()) {
            showSetupScreen(
                prefillUrl = url,
                errorMessage = "Your phone appears to be offline. Connect to Wi-Fi or mobile data and try again.",
                allowRetry = true
            )
            return
        }

        if (isPrivateLanHost(host) && isCellularWithoutWifi()) {
            showSetupScreen(
                prefillUrl = url,
                errorMessage = "Cannot reach local Wi-Fi IP ($host) while your phone is on mobile data (LTE/5G).\n\nConnect your phone to the same Wi-Fi network as your server, or enter your hosted https:// website URL.",
                allowRetry = true
            )
            return
        }

        setupOverlay.visibility = View.GONE
        errorBanner.visibility = View.GONE
        splashStatusText.text = "Connecting to $host..."
        splashOverlay.visibility = if (hasLoadedFirstPage) View.GONE else View.VISIBLE

        networkExecutor.execute {
            val probeError = probeServerReachability(url)
            if (isFinishing || isDestroyed || attemptCounter.get() != attemptId) return@execute

            mainHandler.post {
                if (isFinishing || isDestroyed || attemptCounter.get() != attemptId) return@post
                if (probeError != null) {
                    swipeRefresh.isRefreshing = false
                    showSetupScreen(
                        prefillUrl = url,
                        errorMessage = buildFriendlyErrorMessage(url, probeError),
                        allowRetry = true
                    )
                } else {
                    splashStatusText.text = "Loading Madoxs Agro..."
                    startLoadWatchdog(attemptId, url)
                    webView.loadUrl(url)
                }
            }
        }
    }

    private fun startLoadWatchdog(attemptId: Int, url: String) {
        cancelLoadWatchdog()
        val runnable = Runnable {
            if (isFinishing || isDestroyed || attemptCounter.get() != attemptId) return@Runnable
            if (splashOverlay.visibility == View.VISIBLE) {
                webView.stopLoading()
                swipeRefresh.isRefreshing = false
                pageProgress.visibility = View.GONE
                showSetupScreen(
                    prefillUrl = url,
                    errorMessage = buildFriendlyErrorMessage(url, "Timed out waiting for page response (15s)."),
                    allowRetry = true
                )
            }
        }
        loadWatchdogRunnable = runnable
        mainHandler.postDelayed(runnable, WEBVIEW_LOAD_WATCHDOG_MS)
    }

    private fun probeServerReachability(baseUrl: String): String? {
        val healthUrl = "${baseUrl.trimEnd('/')}/api/v1/health?format=json"
        return try {
            val conn = (URL(healthUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = PREFLIGHT_TIMEOUT_MS
                readTimeout = PREFLIGHT_TIMEOUT_MS
                instanceFollowRedirects = true
            }
            val code = conn.responseCode
            conn.disconnect()
            if (code in 100..499) null else "Server returned HTTP $code"
        } catch (e: Exception) {
            e.localizedMessage ?: e.javaClass.simpleName
        }
    }

    private fun scanWifiForMatipServer() {
        val subnetPrefix = getWifiIpv4SubnetPrefix()
        if (subnetPrefix == null) {
            errorBanner.text = "Please connect your phone to Wi-Fi first to auto-detect a local MATIP server."
            errorBanner.visibility = View.VISIBLE
            return
        }

        scanWifiButton.isEnabled = false
        scanWifiButton.text = "Scanning $subnetPrefix.x:$MATIP_DEFAULT_PORT..."
        errorBanner.visibility = View.GONE

        networkExecutor.execute {
            val foundUrl = discoverMatipServerOnSubnet(subnetPrefix)
            if (isFinishing || isDestroyed) return@execute

            mainHandler.post {
                if (isFinishing || isDestroyed) return@post
                scanWifiButton.isEnabled = true
                scanWifiButton.text = "Auto-Detect Local Server (Wi-Fi)"

                if (foundUrl != null) {
                    serverUrlInput.setText(foundUrl)
                    serverUrlInput.setSelection(foundUrl.length)
                    saveServerUrl(foundUrl)
                    Toast.makeText(this, "Found MATIP server at $foundUrl", Toast.LENGTH_SHORT).show()
                    probeAndLoadServerUrl(foundUrl)
                } else {
                    errorBanner.text = "No MATIP server found on $subnetPrefix.x:$MATIP_DEFAULT_PORT.\n\nEnsure your server is running on your computer (npm run serve) and Windows Firewall allows inbound port $MATIP_DEFAULT_PORT."
                    errorBanner.visibility = View.VISIBLE
                }
            }
        }
    }

    private fun getWifiIpv4SubnetPrefix(): String? {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val activeNetwork = cm.activeNetwork ?: return null
        val caps = cm.getNetworkCapabilities(activeNetwork) ?: return null
        if (!caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) return null

        val linkProps = cm.getLinkProperties(activeNetwork) ?: return null
        val ipv4 = linkProps.linkAddresses
            .map { it.address }
            .firstOrNull { it is Inet4Address && !it.isLoopbackAddress }
            ?.hostAddress ?: return null

        val parts = ipv4.split('.')
        if (parts.size != 4) return null
        return "${parts[0]}.${parts[1]}.${parts[2]}"
    }

    private fun discoverMatipServerOnSubnet(subnetPrefix: String): String? {
        val pool = Executors.newFixedThreadPool(32)
        val latch = CountDownLatch(254)
        val result = AtomicReference<String?>(null)

        for (hostOctet in 1..254) {
            pool.execute {
                try {
                    if (result.get() != null) return@execute
                    val candidateIp = "$subnetPrefix.$hostOctet"
                    val candidateUrl = "http://$candidateIp:$MATIP_DEFAULT_PORT"
                    val conn = (URL("$candidateUrl/api/v1/health?format=json").openConnection() as HttpURLConnection).apply {
                        requestMethod = "GET"
                        connectTimeout = 400
                        readTimeout = 600
                    }
                    if (conn.responseCode == 200) {
                        val body = conn.inputStream.bufferedReader().use { it.readText() }
                        if (body.contains("MATIP", ignoreCase = true)) {
                            result.compareAndSet(null, candidateUrl)
                        }
                    }
                    conn.disconnect()
                } catch (_: Exception) {
                    // Host not listening on port 3000
                } finally {
                    latch.countDown()
                }
            }
        }

        try {
            latch.await(6, TimeUnit.SECONDS)
        } catch (_: InterruptedException) {
            // Ignore
        } finally {
            pool.shutdownNow()
        }
        return result.get()
    }

    private fun isNetworkAvailable(): Boolean {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun isCellularWithoutWifi(): Boolean {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) &&
            !caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
    }

    private fun isPrivateLanHost(host: String): Boolean {
        if (host.equals("localhost", ignoreCase = true)) return true
        if (host.startsWith("192.168.") || host.startsWith("10.") || host.startsWith("127.")) return true
        val match = Regex("^172\\.(\\d+)\\.\\d+\\.\\d+$").matchEntire(host)
        if (match != null) {
            val second = match.groupValues[1].toIntOrNull() ?: return false
            return second in 16..31
        }
        return false
    }

    private fun buildFriendlyErrorMessage(url: String, rawError: String): String {
        val host = Uri.parse(url).host.orEmpty()
        return if (isPrivateLanHost(host) && isCellularWithoutWifi()) {
            "Cannot reach local IP ($host) over mobile data (LTE).\nSwitch to your server's Wi-Fi network or enter your live https:// website URL."
        } else if (isPrivateLanHost(host)) {
            "Connection failed ($rawError).\n\nIf connecting to your PC on Wi-Fi:\n1. Verify the server is running (npm run serve)\n2. Tap 'Auto-Detect Local Server (Wi-Fi)' below\n3. Allow port 3000 in Windows Firewall."
        } else {
            "Connection failed: $rawError\nVerify the website URL ($url) is live and reachable."
        }
    }

    private fun showSetupScreen(prefillUrl: String, errorMessage: String?, allowRetry: Boolean) {
        hideSplash()
        if (prefillUrl.isNotBlank()) {
            serverUrlInput.setText(prefillUrl)
            serverUrlInput.setSelection(prefillUrl.length)
        }
        if (!errorMessage.isNullOrBlank()) {
            errorBanner.text = errorMessage
            errorBanner.visibility = View.VISIBLE
        } else {
            errorBanner.visibility = View.GONE
        }
        retryButton.visibility = if (allowRetry) View.VISIBLE else View.GONE
        setupOverlay.visibility = View.VISIBLE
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
                addRequestHeader("User-Agent", userAgent)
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

    override fun onPause() {
        super.onPause()
        CookieManager.getInstance().flush()
    }

    override fun onStop() {
        super.onStop()
        CookieManager.getInstance().flush()
    }

    override fun onDestroy() {
        cancelLoadWatchdog()
        networkExecutor.shutdownNow()
        super.onDestroy()
    }
}
