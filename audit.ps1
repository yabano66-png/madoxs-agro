$ErrorActionPreference = "Continue"

$baseUri = "http://localhost:3000"
$loginUri = "$baseUri/api/v1/auth/login"
$workDir = "c:\Users\user\.gemini\antigravity\scratch\matip"
$testPageFile = Join-Path $workDir "test_page3.txt"
$cookieFile = Join-Path $workDir "cookies3.txt"
$reportJsonFile = Join-Path $workDir "audit_report_full.json"

Write-Host "=== Step 1: Admin Authentication ==="
$loginBody = @{
    email = "admin@madox.com"
    password = "AdminPassword2026!"
} | ConvertTo-Json

$session = $null
$loginRes = Invoke-WebRequest -Uri $loginUri -Method Post -Body $loginBody -ContentType "application/json" -SessionVariable session

Write-Host "Login Status: $($loginRes.StatusCode)"

# Save cookie to cookies3.txt
$cookieHeader = ""
if ($session.Cookies.Count -gt 0) {
    $cookies = $session.Cookies.GetCookies([System.Uri]$baseUri)
    $cookieStrings = @()
    foreach ($c in $cookies) {
        $cookieStrings += "$($c.Name)=$($c.Value)"
    }
    $cookieHeader = $cookieStrings -join "; "
}
Set-Content -Path $cookieFile -Value $cookieHeader
Write-Host "Cookies saved: $cookieHeader"

$pages = @(
    @{ Path = "/finance"; Name = "Finance & Treasury Panel" },
    @{ Path = "/settlements"; Name = "Settlement & Reconciliation" },
    @{ Path = "/payments"; Name = "Payments & Escrow" },
    @{ Path = "/financing"; Name = "Capital & Grants" },
    @{ Path = "/financing/readiness"; Name = "Financing Dossier (FRI)" },
    @{ Path = "/approvals"; Name = "Compliance & Approvals" },
    @{ Path = "/analytics"; Name = "Platform Analytics" },
    @{ Path = "/support"; Name = "Support & Helpdesk" },
    @{ Path = "/support/workspace"; Name = "Agent Ticket Queue" },
    @{ Path = "/support/dashboard"; Name = "Support SLA Analytics" },
    @{ Path = "/admin/users"; Name = "User & Role Governance" },
    @{ Path = "/admin/communications"; Name = "Communications & Templates" },
    @{ Path = "/admin/audit"; Name = "Immutable Audit Trail" },
    @{ Path = "/admin/security"; Name = "Security Monitoring" },
    @{ Path = "/admin/settings"; Name = "System Config & Rules" },
    @{ Path = "/admin/integrations"; Name = "Integrations & APIs" },
    @{ Path = "/admin/jobs"; Name = "Background Jobs & Cron" },
    @{ Path = "/admin/backups"; Name = "Backups & Disaster Recovery" }
)

$results = @()

Write-Host "`n=== Step 2: Auditing 18 Pages ==="

foreach ($p in $pages) {
    $pageUri = "$baseUri$($p.Path)"
    Write-Host "`n--------------------------------------------------"
    Write-Host "Testing: $($p.Name) ($($p.Path))"
    
    $statusCode = 0
    $content = ""
    $fileSize = 0
    $errorMsg = $null
    
    try {
        $resp = Invoke-WebRequest -Uri $pageUri -WebSession $session -Headers @{ "Accept" = "text/html,application/xhtml+xml,application/xml" } -ErrorAction Stop
        $statusCode = $resp.StatusCode
        $content = $resp.Content
    } catch {
        if ($_.Exception.Response) {
            $statusCode = [int]$_.Exception.Response.StatusCode
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $content = $reader.ReadToEnd()
        } else {
            $errorMsg = $_.Exception.Message
            $statusCode = 500
        }
    }
    
    # Write to test_page3.txt
    Set-Content -Path $testPageFile -Value $content -Encoding UTF8
    if (Test-Path $testPageFile) {
        $fileSize = (Get-Item $testPageFile).Length
    }
    
    # Check for stub patterns
    $stubPatterns = 'coming soon|placeholder|under construction|lorem ipsum|TODO|stub|Not Found|Page Not Found'
    $stubMatches = @()
    $findMatches = Select-String -Path $testPageFile -Pattern $stubPatterns -AllMatches
    foreach ($m in $findMatches) {
        foreach ($sub in $m.Matches) {
            $stubMatches += $sub.Value
        }
    }
    $uniqueStubMatches = $stubMatches | Select-Object -Unique
    
    # Look at key UI elements
    $uiMatches = Select-String -Path $testPageFile -Pattern '<h[1-6]|<table|<form|class=.mx-card|class=.mx-metric' | Select-Object -First 15
    $uiSnippets = @()
    foreach ($u in $uiMatches) {
        $uiSnippets += $u.Line.Trim()
    }
    
    # Key extraction: title, h1, h2, tables, forms, metrics
    $title = ""
    if ($content -match '<title>([^<]*)</title>') { $title = $matches[1].Trim() }
    
    $h1List = @()
    $h1Matches = [regex]::Matches($content, '<h1[^>]*>([^<]*)</h1>', 'IgnoreCase')
    foreach ($h in $h1Matches) { $h1List += $h.Groups[1].Value.Trim() }
    
    $h2List = @()
    $h2Matches = [regex]::Matches($content, '<h2[^>]*>([^<]*)</h2>', 'IgnoreCase')
    foreach ($h in $h2Matches) { $h2List += $h.Groups[1].Value.Trim() }
    
    $tableCount = ([regex]::Matches($content, '<table', 'IgnoreCase')).Count
    $formCount = ([regex]::Matches($content, '<form', 'IgnoreCase')).Count
    $cardCount = ([regex]::Matches($content, 'class="[^"]*card[^"]*"', 'IgnoreCase')).Count
    $metricCount = ([regex]::Matches($content, 'class="[^"]*metric[^"]*"', 'IgnoreCase')).Count
    
    $is404 = ($statusCode -eq 404) -or ($title -match '404|Not Found') -or ($content -match 'Page Not Found')
    $isStub = $is404 -or ($fileSize -lt 600) -or ($content -match 'coming soon|under construction')
    $verdict = if ($is404) { "404 NOT FOUND" } elseif ($isStub) { "STUB / PLACEHOLDER" } else { "REAL CONTENT" }
    
    Write-Host "Status: $statusCode | Size: $fileSize bytes | Verdict: $verdict"
    Write-Host "Title: $title"
    if ($h1List.Count -gt 0) { Write-Host "H1: $($h1List -join ' | ')" }
    if ($uniqueStubMatches.Count -gt 0) { Write-Host "Stub indicators: $($uniqueStubMatches -join ', ')" }
    Write-Host "UI Counts: Tables=$tableCount, Forms=$formCount, Cards=$cardCount, Metrics=$metricCount"
    
    $itemResult = @{
        Name = $p.Name
        Path = $p.Path
        StatusCode = $statusCode
        Size = $fileSize
        Title = $title
        H1 = $h1List
        H2 = ($h2List | Select-Object -First 5)
        TableCount = $tableCount
        FormCount = $formCount
        CardCount = $cardCount
        MetricCount = $metricCount
        StubMatches = $uniqueStubMatches
        Is404 = $is404
        IsStub = $isStub
        Verdict = $verdict
        TopUIElements = $uiSnippets
        ErrorMessage = $errorMsg
    }
    
    $results += $itemResult
}

$results | ConvertTo-Json -Depth 5 | Set-Content -Path $reportJsonFile -Encoding UTF8
Write-Host "`n=========================================="
Write-Host "AUDIT COMPLETE. Report saved to $reportJsonFile"
Write-Host "=========================================="
