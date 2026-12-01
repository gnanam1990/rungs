# Run both Rungs interfaces with the seeded local development chain on Windows.
param([int]$Port = 4618)
$ErrorActionPreference = 'Stop'
$repoDir = Split-Path -Parent $PSScriptRoot
$origin = "http://127.0.0.1:$Port"
$previewDist = Join-Path $repoDir 'dist/review-web'
Set-Location -LiteralPath $repoDir

if ([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains $Port) {
    $state = Invoke-RestMethod "$origin/v1/config" -TimeoutSec 3
    if ($state.chainId -ne 31337 -or $state.repo -ne 'https://github.com/gnanam1990/rungs') { throw "Port $Port is already in use." }
    Write-Output "Already running: $origin/?theme=passport and $origin/?theme=vault"
    return
}
if (-not (Test-Path 'apps/keeper/node_modules/tsx/dist/cli.mjs')) {
    pnpm.cmd install --frozen-lockfile
    if ($LASTEXITCODE) { throw 'Workspace dependency installation failed.' }
}
if (-not (Test-Path 'contracts/out/MockUSDT.sol/MockUSDT.json')) {
    git submodule update --init --depth 1
    if ($LASTEXITCODE) { throw 'Contract dependency checkout failed.' }
    $forge = Get-Command forge.exe -ErrorAction SilentlyContinue
    $forgePath = if ($forge) { $forge.Source } else { Join-Path $env:USERPROFILE '.foundry/bin/forge.exe' }
    & $forgePath build --root contracts
    if ($LASTEXITCODE) { throw 'Contract build failed.' }
}
$env:KEEPER_PORT = "$Port"
$env:PUBLIC_KEEPER_URL = $origin
$env:WEB_ORIGIN = $origin
$env:WEB_DIST = $previewDist
$env:VITE_KEEPER_URL = $origin
# First seeded holder in the repository's Anvil fixture (dewi).
$env:VITE_SAMPLE_HOLDER = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'
pnpm.cmd --filter '@rungs/web' exec vite build --outDir $previewDist
if ($LASTEXITCODE) { throw 'Interface build failed.' }
Write-Output "Passport: $origin/?theme=passport"
Write-Output "Vault:    $origin/?theme=vault"
Set-Location -LiteralPath (Join-Path $repoDir 'apps/keeper')
node node_modules/tsx/dist/cli.mjs scripts/dev-local.ts
exit $LASTEXITCODE
