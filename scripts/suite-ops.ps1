<#
.SYNOPSIS
  SutraFlow Suite Ops — single command for status, launch audit, deploy, desktop packaging, and scaffolding new Thin-Client apps.
.EXAMPLES
  .\scripts\suite-ops.ps1 status
  .\scripts\suite-ops.ps1 check-launch
  .\scripts\suite-ops.ps1 deploy sutraflow
  .\scripts\suite-ops.ps1 deploy all
  .\scripts\suite-ops.ps1 build-desktop
  .\scripts\suite-ops.ps1 new-app -Id mealprep -Name "MealPrepDeck" -Price "5 Free · $4.99/mo · $29.99/yr"
#>

param(
  [Parameter(Position = 0)]
  [ValidateSet('status', 'check-launch', 'deploy', 'build-desktop', 'new-app')]
  [string]$Command = 'status',

  [Parameter(Position = 1)]
  [string]$Target = 'all',

  [string]$Id = '',
  [string]$Name = '',
  [string]$Price = '5 Free · $4.99/mo · $29.99/yr',
  [string]$Tagline = 'Turn saved ideas into structured action in seconds.',
  [string]$Accent = '#6366f1',
  [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$manifestPath = Join-Path $scriptDir 'suite-manifest.json'
$manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
$hubEnvPath = Join-Path ($manifest.apps | Where-Object { $_.id -eq 'sutraflow' }).repoPath '.env'
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)

function Load-CloudflareToken {
  if ($env:CLOUDFLARE_API_TOKEN) { return $true }
  if (-not (Test-Path -LiteralPath $hubEnvPath)) { return $false }
  $line = Get-Content -LiteralPath $hubEnvPath | Where-Object { $_ -match '^CLOUDFLARE_API_TOKEN=' } | Select-Object -First 1
  if (-not $line) { return $false }
  $env:CLOUDFLARE_API_TOKEN = ($line -split '=', 2)[1].Trim().Trim('"').Trim("'")
  $env:NODE_OPTIONS = '--use-system-ca'
  return $true
}

function Test-UrlStatus([string]$Url) {
  try {
    $r = Invoke-WebRequest -Uri $Url -Method Get -UseBasicParsing -TimeoutSec 10
    return "HTTP $($r.StatusCode)"
  } catch {
    return "ERR"
  }
}

function Get-StripeStatus($App) {
  foreach ($rel in $App.stripeCheckPaths) {
    $p = Join-Path $App.repoPath $rel
    if (Test-Path -LiteralPath $p) {
      $hit = Select-String -LiteralPath $p -Pattern 'https://buy\.stripe\.com/[A-Za-z0-9]+' -Quiet -ErrorAction SilentlyContinue
      if ($hit) { return 'LIVE' }
      $envHit = Select-String -LiteralPath $p -Pattern '^VITE_STRIPE_LINK_[A-Z_]+=https://' -Quiet -ErrorAction SilentlyContinue
      if ($envHit) { return 'LIVE' }
    }
  }
  if ($App.kind -eq 'hub') { return 'INTAKE' }
  return 'MISSING'
}

switch ($Command) {
  'status' {
    $rows = foreach ($app in $manifest.apps) {
      $exists = Test-Path -LiteralPath $app.repoPath
      $commit = if ($exists -and (Test-Path (Join-Path $app.repoPath '.git'))) {
        git -C $app.repoPath log -n 1 --format='%h %ad' --date=short 2>$null
      } else { 'N/A' }
      $dirty = if ($exists -and (Test-Path (Join-Path $app.repoPath '.git'))) {
        (git -C $app.repoPath status -s 2>$null | Measure-Object).Count
      } else { 0 }
      $http = Test-UrlStatus $app.healthUrl
      [PSCustomObject]@{
        App     = $app.id
        Commit  = $commit
        Dirty   = $dirty
        Stripe  = (Get-StripeStatus $app)
        Health  = $http
        Url     = $app.url
      }
    }
    $rows | Format-Table -AutoSize
  }

  'check-launch' {
    $issues = 0
    Write-Host "=== SutraFlow Suite Launch Check ===" -ForegroundColor Cyan
    foreach ($app in $manifest.apps) {
      $stripe = Get-StripeStatus $app
      $http = Test-UrlStatus $app.healthUrl
      $buildPath = Join-Path $app.repoPath $app.buildDir
      $hasBuild = Test-Path -LiteralPath $buildPath
      $hasRedirects = Test-Path -LiteralPath (Join-Path $buildPath '_redirects')
      $capJson = Join-Path $app.repoPath 'capacitor.config.json'
      $capTs = Join-Path $app.repoPath 'capacitor.config.ts'
      $capMismatch = $false
      if ((Test-Path $capJson) -and (Test-Path $capTs)) {
        $j = (Get-Content $capJson -Raw | ConvertFrom-Json).appId
        $tMatch = Select-String -LiteralPath $capTs -Pattern "appId:\s*'([^']+)'"
        if ($tMatch -and $j -and ($tMatch.Matches[0].Groups[1].Value -ne $j)) {
          $capMismatch = $true
        }
      }

      Write-Host ("[{0}] http={1} stripe={2} build={3}" -f $app.id, $http, $stripe, $hasBuild)
      if ($http -ne 'HTTP 200') { Write-Host "  ! Live health check failed: $($app.healthUrl)" -ForegroundColor Red; $issues++ }
      if ($stripe -eq 'MISSING') { Write-Host "  ! Missing live Stripe Payment Links" -ForegroundColor Yellow; $issues++ }
      if ($hasRedirects) { Write-Host "  ! Stale _redirects found in $($app.buildDir)/ (remove before wrangler deploy)" -ForegroundColor Yellow; $issues++ }
      if ($capMismatch) { Write-Host "  ! capacitor.config.json appId differs from capacitor.config.ts" -ForegroundColor Yellow; $issues++ }
    }
    if ($issues -eq 0) {
      Write-Host "ALL CHECKS CLEAN." -ForegroundColor Green
    } else {
      Write-Host "Found $issues item(s) to review." -ForegroundColor Yellow
    }
  }

  'deploy' {
    if (-not (Load-CloudflareToken)) {
      throw "CLOUDFLARE_API_TOKEN missing in environment and $hubEnvPath"
    }
    $targets = if ($Target -eq 'all') {
      $manifest.apps
    } else {
      $manifest.apps | Where-Object { $_.id -eq $Target }
    }
    if (-not $targets) { throw "Unknown app target: $Target" }

    foreach ($app in $targets) {
      Write-Host "`n=== Deploying $($app.name) ($($app.id)) ===" -ForegroundColor Cyan
      Push-Location $app.repoPath
      try {
        if (-not $SkipBuild) {
          Invoke-Expression $app.buildCmd
          if ($LASTEXITCODE -ne 0) { throw "Build failed for $($app.id)" }
        }
        $outDir = Join-Path $app.repoPath $app.buildDir
        foreach ($stale in @('_redirects', 'desktop.ini')) {
          $stalePath = Join-Path $outDir $stale
          if (Test-Path -LiteralPath $stalePath) {
            Remove-Item -LiteralPath $stalePath -Force
            Write-Host "  Removed stale $stale from $($app.buildDir)/"
          }
        }
        npx wrangler deploy
        if ($LASTEXITCODE -ne 0) { throw "wrangler deploy failed for $($app.id)" }
        $http = Test-UrlStatus $app.healthUrl
        Write-Host "  Smoke test $($app.healthUrl) -> $http" -ForegroundColor Green
      } finally {
        Pop-Location
      }
    }
  }

  'build-desktop' {
    $hub = $manifest.apps | Where-Object { $_.id -eq 'sutraflow' }
    $repo = $hub.repoPath
    Write-Host "=== Building SutraFlow Desktop Installer ===" -ForegroundColor Cyan

    Push-Location $repo
    try {
      if (-not $SkipBuild) {
        npm run build
        if ($LASTEXITCODE -ne 0) { throw "Vite build failed" }
      }
      node scripts/build-main.cjs
      if ($LASTEXITCODE -ne 0) { throw "electron:build-main failed" }
    } finally {
      Pop-Location
    }

    $tmpStage = Join-Path $env:TEMP 'sutraflow-release-stage'
    if (Test-Path -LiteralPath $tmpStage) { Remove-Item -LiteralPath $tmpStage -Recurse -Force }
    New-Item -ItemType Directory -Path $tmpStage | Out-Null

    try {
      Copy-Item -LiteralPath (Join-Path $repo 'build') -Destination (Join-Path $tmpStage 'build') -Recurse
      Copy-Item -LiteralPath (Join-Path $repo 'dist-electron') -Destination (Join-Path $tmpStage 'dist-electron') -Recurse
      Copy-Item -LiteralPath (Join-Path $repo 'public') -Destination (Join-Path $tmpStage 'public') -Recurse

      $pkg = Get-Content -LiteralPath (Join-Path $repo 'package.json') -Raw | ConvertFrom-Json
      $minPkg = [ordered]@{
        name = $pkg.name
        version = $pkg.version
        description = $pkg.description
        author = if ($pkg.author) { $pkg.author } else { 'SutraFlow' }
        main = $pkg.main
        type = 'module'
      }
      [System.IO.File]::WriteAllText((Join-Path $tmpStage 'package.json'), ($minPkg | ConvertTo-Json -Depth 5), $utf8NoBom)

      $cfg = Get-Content -LiteralPath (Join-Path $repo 'electron-builder.json') -Raw | ConvertFrom-Json
      $cfg.directories.output = Join-Path $repo 'release'
      [System.IO.File]::WriteAllText((Join-Path $tmpStage 'electron-builder.json'), ($cfg | ConvertTo-Json -Depth 10), $utf8NoBom)

      Push-Location $tmpStage
      try {
        node (Join-Path $repo 'node_modules\electron-builder\cli.js') --win --config (Join-Path $tmpStage 'electron-builder.json') '--config.electronVersion=41.5.1'
        if ($LASTEXITCODE -ne 0) { throw "electron-builder failed" }
      } finally {
        Pop-Location
      }
    } finally {
      if (Test-Path -LiteralPath $tmpStage) { Remove-Item -LiteralPath $tmpStage -Recurse -Force }
    }
    Write-Host "Desktop installer ready in $repo\release\" -ForegroundColor Green
  }

  'new-app' {
    if (-not $Id -or -not $Name) {
      throw 'Usage: .\scripts\suite-ops.ps1 new-app -Id mydeck -Name "MyDeck" [-Price "5 Free · $4.99/mo · $29.99/yr"]'
    }
    $cleanId = $Id.ToLower().Trim() -replace '[^a-z0-9-]', ''
    $prefix = ($cleanId -replace '-', '_') + '_'
    $targetDir = Join-Path 'C:\00 apps' $cleanId
    if (Test-Path -LiteralPath $targetDir) { throw "Target directory already exists: $targetDir" }
    if (-not (Test-Path -LiteralPath $manifest.templateDir)) { throw "Template directory missing: $($manifest.templateDir)" }

    Copy-Item -LiteralPath $manifest.templateDir -Destination $targetDir -Recurse

    $replacements = @{
      '__APP_ID__'          = $cleanId
      '__APP_NAME__'        = $Name
      '__APP_PREFIX__'      = $prefix
      '__APP_PRICE__'       = $Price
      '__APP_TAGLINE__'     = $Tagline
      '__APP_ACCENT__'      = $Accent
      '__APP_PACKAGE_ID__'  = "us.sutraflow.$($cleanId -replace '-', '')"
      '__APP_DOMAIN__'      = "$cleanId.$($manifest.hubDomain)"
      '__APP_WORKER_NAME__' = "$cleanId-sutraflow"
    }

    Get-ChildItem -LiteralPath $targetDir -Recurse -File | ForEach-Object {
      $content = [System.IO.File]::ReadAllText($_.FullName)
      $updated = $content
      foreach ($k in $replacements.Keys) {
        $updated = $updated.Replace($k, $replacements[$k])
      }
      if ($updated -ne $content) {
        [System.IO.File]::WriteAllText($_.FullName, $updated, $utf8NoBom)
      }
    }

    $entry = [ordered]@{
      id = $cleanId
      name = $Name
      kind = 'deck'
      repoPath = $targetDir
      url = "https://$cleanId.$($manifest.hubDomain)"
      healthUrl = "https://$cleanId.$($manifest.hubDomain)"
      workerName = "$cleanId-sutraflow"
      buildDir = 'dist'
      buildCmd = 'npm run build'
      supabasePrefix = $prefix
      androidPackageId = "us.sutraflow.$($cleanId -replace '-', '')"
      pricing = $Price
      stripeCheckPaths = @('src/config/app.config.ts', 'src/config/plans.ts')
    }
    $manifest.apps = @($manifest.apps) + @([PSCustomObject]$entry)
    [System.IO.File]::WriteAllText($manifestPath, ($manifest | ConvertTo-Json -Depth 10), $utf8NoBom)

    Write-Host "Scaffolded $Name at $targetDir and registered in suite-manifest.json!" -ForegroundColor Green
    Write-Host "Next: cd `"$targetDir`" && npm install && run SUPABASE_SCHEMA.sql in Supabase."
  }
}
