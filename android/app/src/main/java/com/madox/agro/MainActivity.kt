package com.madox.agro

import android.annotation.SuppressLint
import android.app.Activity
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.view.View
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import com.google.android.material.button.MaterialButton
import com.google.android.material.textfield.TextInputEditText

class MainActivity : AppCompatActivity() {

    companion object {
        private const val PREFS_NAME = "madox_agro_prefs"
        private const val KEY_SERVER_URL = "server_url"
        private const val ACTION_OPEN_SETTINGS = "com.madox.agro.OPEN_SETTINGS"
    }

    private lateinit var webView: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var pageProgress: ProgressBar
    private lateinit var splashOverlay: LinearLayout
    private lateinit var setupOverlay: ScrollView
    private lateinit var errorBanner: TextView
    private lateinit var serverUrlInput: TextInputEditText
    private lateinit var connectButton: MaterialButton
    private lateinit var retryButton: MaterialButton

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var activeServerHost: String? = null
    private var lastAttemptedUrl: String? = null
    private var hasLoadedFirstPage = false

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback ?: return@registerForActivityResult
        filePathCallback = null

        if (result.resultCode != Activity.RESULT_OK || result.data == null) {
            callback.onReceiveValue(null)
            return@registerForActivityResult
        }

        val data = result.data!!
        val uris = mutableListOf<Uri>()
        val clipData = data.clipData
        if (clipData != null && clipData.itemCount > 0) {
            for (i in 0 until clipData.itemCount) {
                clipData.getItemAt(i).uri?.let { uris.add(it) }
            }
        } else {
            data.data?.let { uris.add(it) }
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
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.webView)
        swipeRefresh = findViewById(R.id.swipeRefresh)
        pageProgress = findViewById(R.id.pageProgress)
        splashOverlay = findViewById(R.id.splashOverlay)
        setupOverlay = findViewById(R.id.setupOverlay)
        errorBanner = findViewById(R.id.errorBanner)
        serverUrlInput = findViewById(R.id.serverUrlInput)
        connectButton = findViewById(R.id.connectButton)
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
            loadServerUrl(currentUrl)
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

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback

                val intent = try {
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

                if (fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                }

                return try {
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    this@MainActivity.filePathCallback = null
                    Toast.makeText(
                        this@MainActivity,
                        "Unable to open file picker on this device.",
                        Toast.LENGTH_SHORT
                    ).show()
                    false
                }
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
                    // Keep Google OAuth redirects in WebView if initiated from MATIP, open docs/external links outside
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

                swipeRefresh.isRefreshing = false
                pageProgress.visibility = View.GONE
                val currentUrl = getSavedOrDefaultServerUrl()
                val description = error.description?.toString()?.takeIf { it.isNotBlank() }
                    ?: "Could not reach server."
                showSetupScreen(
                    prefillUrl = currentUrl,
                    errorMessage = "Connection failed: $description\nVerify the MATIP server is running and reachable from your phone.",
                    allowRetry = currentUrl.isNotBlank()
                )
            }
        }

        webView.setDownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
            downloadFile(url, userAgent, contentDisposition, mimetype)
        }
    }

    private fun configureSwipeRefresh() {
        swipeRefresh.setColorSchemeResources(R.color.madox_emerald, R.color.madox_forest)
        swipeRefresh.setOnChildScrollUpCallback { _, _ -> webView.scrollY > 0 }
        swipeRefresh.setOnRefreshListener {
            if (webView.url.isNullOrBlank() || webView.url == "about:blank") {
                val url = getSavedOrDefaultServerUrl()
                if (url.isNotBlank()) {
                    loadServerUrl(url)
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
                loadServerUrl(target)
            }
        }
    }

    private fun configureBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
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
            errorBanner.text = "Please enter a valid http:// or https:// server URL."
            errorBanner.visibility = View.VISIBLE
            return
        }

        getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_SERVER_URL, normalized)
            .apply()

        loadServerUrl(normalized)
    }

    private fun normalizeServerUrl(raw: String): String? {
        if (raw.isBlank()) return null
        val withScheme = if (raw.startsWith("http://", ignoreCase = true) ||
            raw.startsWith("https://", ignoreCase = true)
        ) {
            raw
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

    private fun loadServerUrl(url: String) {
        val parsed = Uri.parse(url)
        activeServerHost = parsed.host
        lastAttemptedUrl = url
        setupOverlay.visibility = View.GONE
        errorBanner.visibility = View.GONE
        splashOverlay.visibility = if (hasLoadedFirstPage) View.GONE else View.VISIBLE
        webView.loadUrl(url)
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
}
