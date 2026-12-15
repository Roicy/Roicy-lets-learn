# Requires Windows, a JDK 17+, Node.js 20+, Build Tools 36 and android.jar (API 36).
[CmdletBinding()]
param(
  [string] $Jdk = $env:JAVA_HOME,
  [string] $Sdk = $env:ANDROID_HOME,
  [switch] $UnsignedOnly
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
function Invoke-BuildStep {
  param([string]$Executable, [string[]]$Arguments)
  & $Executable @Arguments
  if ($LASTEXITCODE -ne 0) {throw "Build failed: $Executable (exit $LASTEXITCODE)"}
}
if (!$Jdk) {throw 'Set JAVA_HOME to a JDK 17+ directory or pass -Jdk'}
$Jdk = (Resolve-Path -LiteralPath $Jdk).Path
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location $repo
try {
  if ($Sdk) {
    $tools = Join-Path (Resolve-Path -LiteralPath $Sdk).Path 'build-tools/36.0.0'
    $platform = Join-Path (Resolve-Path -LiteralPath $Sdk).Path 'platforms/android-36/android.jar'
  } else {
    $tools = '.android-tools/tools/android-16'
    $platform = '.android-tools/platform/android-36/android.jar'
  }
  $java = Join-Path $Jdk 'bin/java.exe'
  $javac = Join-Path $Jdk 'bin/javac.exe'
  $keytool = Join-Path $Jdk 'bin/keytool.exe'
  $jar = Join-Path $Jdk 'bin/jar.exe'
  $aapt = Join-Path $tools 'aapt2.exe'
  $align = Join-Path $tools 'zipalign.exe'
  $d8 = Join-Path $tools 'lib/d8.jar'
  $signer = Join-Path $tools 'lib/apksigner.jar'
  $stub = Join-Path $tools 'core-lambda-stubs.jar'
  foreach ($path in @($java,$javac,$keytool,$jar,$aapt,$align,$d8,$signer,$platform,$stub)) {
    if (!(Test-Path -LiteralPath $path -PathType Leaf)) {throw "Missing Android build dependency: $path"}
  }
  Invoke-BuildStep 'node.exe' @('tools/build.mjs')
  $tmp = 'android/out/build-' + [guid]::NewGuid().ToString('N').Substring(0,10)
  foreach ($dir in @("$tmp/classes","$tmp/dex","$tmp/assets",'dist')) {
    New-Item $dir -ItemType Directory -Force | Out-Null
  }
  # Exact allowlist: the one compiled, self-contained document is the only asset.
  $utf8 = [Text.UTF8Encoding]::new($false)
  $html = [IO.File]::ReadAllText((Join-Path $repo 'index.html'), $utf8).Replace([string][char]13,'')
  if ($html -cmatch '(?i)\bsk-[a-z0-9_-]{16,}|github_pat_[a-z0-9_]+|-----BEGIN [\w ]*PRIVATE KEY') {throw 'Possible credential in web assets. Refusing to package.'}
  $scripts = [regex]::Matches($html,'(?s)<script>(.*?)</script>')
  if ($scripts.Count -ne 1) {throw 'Expected a single embedded script'}
  $sha = [Security.Cryptography.SHA256]::Create()
  $hash = [Convert]::ToBase64String($sha.ComputeHash($utf8.GetBytes($scripts[0].Groups[1].Value)))
  $sha.Dispose()
  $policy = 'package com.roicy.learn; final class AppPolicy { static final String SCRIPT="'+$hash+'"; }'
  [IO.File]::WriteAllText((Join-Path $repo "$tmp/AppPolicy.java"),$policy,$utf8)
  [IO.File]::WriteAllText((Join-Path $repo "$tmp/assets/index.html"),$html,$utf8)
  Invoke-BuildStep $aapt @('compile','--dir','android/res','-o',"$tmp/res.zip")
  Invoke-BuildStep $aapt @('link','-o',"$tmp/raw.apk",'-I',$platform,'--manifest','android/AndroidManifest.xml','-A',"$tmp/assets","$tmp/res.zip")
  $sources = @(Get-ChildItem 'android/src' -Recurse -File -Filter '*.java' | ForEach-Object {$_.FullName})
  $compileArgs = @('-encoding','UTF-8','-source','8','-target','8','-bootclasspath',"$platform;$stub",'-d',"$tmp/classes","$tmp/AppPolicy.java") + $sources
  Invoke-BuildStep $javac $compileArgs
  Invoke-BuildStep $jar @('cf',"$tmp/classes.jar",'-C',"$tmp/classes",'.')
  Invoke-BuildStep $java @('-cp',$d8,'com.android.tools.r8.D8','--release','--min-api','26','--lib',$platform,'--output',"$tmp/dex","$tmp/classes.jar")
  Invoke-BuildStep $jar @('uf',"$tmp/raw.apk",'-C',"$tmp/dex",'classes.dex')
  Invoke-BuildStep $align @('-f','-P','16','4',"$tmp/raw.apk","$tmp/aligned.apk")
  if ($UnsignedOnly) {
    Write-Output "Unsigned test package: $tmp/aligned.apk"
    return
  }
  # The APK update certificate is unique to the Windows user. It is not an API key.
  # Its PKCS#12 password is protected by Windows DPAPI and never passed on a command line.
  $keys = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'RoicyLetsLearn/signing'
  $store = Join-Path $keys 'release.p12'
  $lock = Join-Path $keys 'release.dpapi'
  $scope = [Security.Cryptography.DataProtectionScope]::CurrentUser
  New-Item -ItemType Directory -Force $keys | Out-Null
  if (!(Test-Path -LiteralPath $lock)) {
    if (Test-Path -LiteralPath $store) {throw 'A signing certificate exists but its DPAPI file is missing. Restore the original.'}
    $random = New-Object byte[] 36
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($random)
    $rng.Dispose()
    [IO.File]::WriteAllBytes($lock,[Security.Cryptography.ProtectedData]::Protect($random,$null,$scope))
    [Array]::Clear($random,0,$random.Length)
  }
  $plain = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($lock),$null,$scope)
  try {
    $env:ROICY_APK_SIGNING_PASS = [Convert]::ToBase64String($plain)
    if (!(Test-Path -LiteralPath $store)) {
      Invoke-BuildStep $keytool @('-genkeypair','-keystore',$store,'-storetype','PKCS12','-storepass:env','ROICY_APK_SIGNING_PASS','-alias','roicy-learn','-keyalg','RSA','-keysize','3072','-sigalg','SHA256withRSA','-validity','10950','-dname','CN=Roicy Lets Learn','-noprompt')
    }
    $version = (Get-Content package.json -Raw -Encoding utf8 | ConvertFrom-Json).version
    if ($version -notmatch '^[0-9]+\.[0-9]+\.[0-9]+$') {throw 'Invalid version'}
    $output = "dist/Roicy-lets-learn-v$version.apk"
    Invoke-BuildStep $java @('-jar',$signer,'sign','--ks',$store,'--ks-key-alias','roicy-learn','--ks-pass','env:ROICY_APK_SIGNING_PASS','--v1-signing-enabled','false','--v2-signing-enabled','true','--v3-signing-enabled','true','--v4-signing-enabled','false','--out',"$tmp/signed.apk","$tmp/aligned.apk")
  } finally {
    [Array]::Clear($plain,0,$plain.Length)
    Remove-Item Env:ROICY_APK_SIGNING_PASS -ErrorAction SilentlyContinue
  }
  Invoke-BuildStep $java @('-jar',$signer,'verify','--verbose','--print-certs',"$tmp/signed.apk")
  Invoke-BuildStep $align @('-c','-P','16','4',"$tmp/signed.apk")
  Copy-Item -LiteralPath "$tmp/signed.apk" -Destination $output -Force
  $digest = (Get-FileHash $output -Algorithm SHA256).Hash.ToLowerInvariant()
  Set-Content "$output.sha256" -Value ($digest+'  '+[IO.Path]::GetFileName($output)) -Encoding ascii
  Write-Output "$output  SHA-256 $digest"
} finally {
  Pop-Location
}
