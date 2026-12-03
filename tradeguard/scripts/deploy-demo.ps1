#requires -Version 5.1
<#
    TradeGuard one-click fresh demo deployment.
    - Never reads the keystore password; Foundry prompts locally.
    - Does not overwrite old deployments or old evidence.
    - Default cooldown: 300 seconds (test). Use -Cooldown 86400 for production.
    - Writes a new dated folder under deployments/demo and frontend/.env.production.
#>
[CmdletBinding()]
param(
    [string]$Account = $env:TRADEGUARD_ACCOUNT,
    [int]$Cooldown = 300,
    [switch]$SkipTests,
    [switch]$SkipBalanceCheck,
    [switch]$NoFrontendEnv
)

$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$tradeguardDir = Split-Path -Parent $scriptDir
$repoDir = Split-Path -Parent $tradeguardDir
$frontendDir = Join-Path $repoDir 'frontend'
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$deployRoot = Join-Path $repoDir "deployments\demo\$timestamp"
$deployLog = Join-Path $deployRoot 'deploy.log'

function Fail([string]$Message) {
    Write-Host ""
    Write-Host "ERROR: $Message" -ForegroundColor Red
    Write-Host "No further transaction was sent." -ForegroundColor Yellow
    exit 1
}

function Get-AddressFromOutput([string]$Text, [string]$Key) {
    $pattern = '(?m)^\s*' + [regex]::Escape($Key) + '\s*=\s*(0x[0-9a-fA-F]{40})\s*$'
    $match = [regex]::Match($Text, $pattern)
    if (-not $match.Success) {
        $pattern2 = [regex]::Escape($Key) + '\s*=\s*(0x[0-9a-fA-F]{40})'
        $match = [regex]::Match($Text, $pattern2)
    }
    if (-not $match.Success) {
        Fail "Could not parse $Key from deploy output. See $deployLog"
    }
    return $match.Groups[1].Value
}

function Invoke-ForgeScript([string]$Label, [string]$Rpc, [string]$ScriptFile, [string]$LogFile) {
    Write-Host ""
    Write-Host "== $Label ==" -ForegroundColor Cyan
    # `--start-fresh` writes an ordinary "Archived ..." notice to stderr.
    # Do not let the script's global Stop preference turn that notice into a
    # terminating error before Foundry has even started broadcasting.
    $previousErrorAction = $ErrorActionPreference
    try {
        $ErrorActionPreference = 'Continue'
        $output = & forge script $ScriptFile --rpc-url $Rpc --account $env:TRADEGUARD_ACCOUNT --broadcast -vv --gas-estimate-multiplier 300 --slow --start-fresh 2>&1 | Tee-Object -FilePath $LogFile
        $code = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $previousErrorAction
    }
    if ($code -ne 0) {
        Fail "$Label failed with exit code $code. Review $LogFile"
    }
    return ($output | Out-String)
}

function Get-EtherBalance([string]$Address, [string]$Rpc) {
    $raw = (& cast balance $Address --ether --rpc-url $Rpc 2>&1 | Out-String).Trim()
    if ($LASTEXITCODE -ne 0) {
        Fail "Could not read balance for $Address on $Rpc. $raw"
    }
    $match = [regex]::Match($raw, '([0-9]+(?:\.[0-9]+)?)')
    if (-not $match.Success) {
        Fail "Could not parse balance output: $raw"
    }
    return [decimal]::Parse($match.Groups[1].Value, [System.Globalization.CultureInfo]::InvariantCulture)
}

if (-not (Get-Command forge -ErrorAction SilentlyContinue)) { Fail 'forge is not on PATH.' }
if (-not (Get-Command cast -ErrorAction SilentlyContinue)) { Fail 'cast is not on PATH.' }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Host 'WARN: node is not on PATH; frontend env will be written but not built.' -ForegroundColor Yellow }

if ($env:TRADEGUARD_PRIVATE_KEY) {
    Fail 'TRADEGUARD_PRIVATE_KEY is set. This script signs through --account; unset the private key to avoid signing from an unexpected address.'
}

if ([string]::IsNullOrWhiteSpace($env:TRADEGUARD_SEPOLIA_RPC)) {
    $env:TRADEGUARD_SEPOLIA_RPC = 'https://ethereum-sepolia-rpc.publicnode.com'
}
if ([string]::IsNullOrWhiteSpace($env:TRADEGUARD_LASNA_RPC)) {
    $env:TRADEGUARD_LASNA_RPC = 'https://lasna-rpc.rnk.dev/'
}
if ([string]::IsNullOrWhiteSpace($Account)) {
    Write-Host ''
    Write-Host 'Available Foundry keystores:' -ForegroundColor Cyan
    & cast wallet list
    $Account = Read-Host 'Keystore name'
}
if ([string]::IsNullOrWhiteSpace($Account)) { Fail 'No keystore selected.' }

$walletList = (& cast wallet list 2>&1 | Out-String)
if ($walletList -notmatch [regex]::Escape($Account)) {
    Write-Host $walletList
    Fail "Keystore '$Account' was not found. Use one of the names above or create one with: cast wallet import <name> --interactive"
}

$env:TRADEGUARD_ACCOUNT = $Account
$env:TRADEGUARD_COOLDOWN = [string]$Cooldown

Write-Host ''
Write-Host 'TradeGuard demo deployment' -ForegroundColor Green
Write-Host "TradeGuard dir : $tradeguardDir"
Write-Host "Keystore       : $env:TRADEGUARD_ACCOUNT"
Write-Host "Cooldown       : $env:TRADEGUARD_COOLDOWN seconds"
Write-Host "Sepolia RPC    : $env:TRADEGUARD_SEPOLIA_RPC"
Write-Host "Lasna RPC      : $env:TRADEGUARD_LASNA_RPC"
Write-Host ''
Write-Host 'Foundry will ask for the keystore password. The password is never read by this script.' -ForegroundColor Yellow

Push-Location $tradeguardDir
try {
    $sepoliaChain = (& cast chain-id --rpc-url $env:TRADEGUARD_SEPOLIA_RPC 2>&1 | Out-String).Trim()
    $lasnaChain = (& cast chain-id --rpc-url $env:TRADEGUARD_LASNA_RPC 2>&1 | Out-String).Trim()
    if ($sepoliaChain -ne '11155111') { Fail "Sepolia RPC returned chain $sepoliaChain, expected 11155111." }
    if ($lasnaChain -ne '5318007') { Fail "Lasna RPC returned chain $lasnaChain, expected 5318007." }

    Write-Host ''
    Write-Host 'Reading keystore public address (password prompt)...' -ForegroundColor Cyan
    $addressOutput = (& cast wallet address --account $env:TRADEGUARD_ACCOUNT 2>&1 | Out-String)
    if ($LASTEXITCODE -ne 0) { Fail "Could not read keystore address. $addressOutput" }
    $addressMatch = [regex]::Match($addressOutput, '0x[0-9a-fA-F]{40}')
    if (-not $addressMatch.Success) { Fail "Could not parse keystore address: $addressOutput" }
    $env:TRADEGUARD_USER = $addressMatch.Value

    Write-Host "Deployer       : $env:TRADEGUARD_USER" -ForegroundColor Green

    if (-not $SkipBalanceCheck) {
        $sepoliaBalance = Get-EtherBalance $env:TRADEGUARD_USER $env:TRADEGUARD_SEPOLIA_RPC
        $lasnaBalance = Get-EtherBalance $env:TRADEGUARD_USER $env:TRADEGUARD_LASNA_RPC
        Write-Host ("Sepolia ETH    : {0}" -f $sepoliaBalance)
        Write-Host ("Lasna REACT    : {0}" -f $lasnaBalance)
        if ($sepoliaBalance -lt [decimal]0.05) {
            Fail "Sepolia balance is below 0.05 ETH (core deploy + callback funding + gas). Fund $env:TRADEGUARD_USER first."
        }
        if ($lasnaBalance -lt [decimal]0.55) {
            Fail "Lasna balance is below 0.55 REACT (0.5 Reactive funding + gas). Fund $env:TRADEGUARD_USER first."
        }
    }

    New-Item -ItemType Directory -Force $deployRoot | Out-Null
    Set-Content -Path $deployLog -Value "TradeGuard demo deployment $timestamp" -Encoding UTF8

    if (-not $SkipTests) {
        Write-Host ''
        Write-Host '== forge test --summary ==' -ForegroundColor Cyan
        & forge test --summary 2>&1 | Tee-Object -FilePath (Join-Path $deployRoot 'forge-test.log')
        if ($LASTEXITCODE -ne 0) { Fail 'forge test failed. Deployment stopped.' }
    }

    $coreLog = Join-Path $deployRoot '01-sepolia-core.log'
    $coreOutput = Invoke-ForgeScript 'Sepolia core' $env:TRADEGUARD_SEPOLIA_RPC 'script/Deploy.s.sol:DeploySepoliaCore' $coreLog

    $env:TEST_USDC = Get-AddressFromOutput $coreOutput 'TEST_USDC'
    $env:TEST_MEME = Get-AddressFromOutput $coreOutput 'TEST_MEME'
    $env:TEST_V2_PAIR = Get-AddressFromOutput $coreOutput 'TEST_V2_PAIR'
    $env:RISK_MANAGER = Get-AddressFromOutput $coreOutput 'RISK_MANAGER'
    $env:TRADEGUARD_VAULT = Get-AddressFromOutput $coreOutput 'TRADEGUARD_VAULT'
    $coreBlock = (& cast block-number --rpc-url $env:TRADEGUARD_SEPOLIA_RPC 2>&1 | Out-String).Trim()
    if ($LASTEXITCODE -ne 0) { Fail "Could not read Sepolia block number: $coreBlock" }
    $coreBroadcast = Join-Path $tradeguardDir 'broadcast\Deploy.s.sol\11155111\run-latest.json'
    if (Test-Path $coreBroadcast) { Copy-Item $coreBroadcast (Join-Path $deployRoot 'sepolia-core-broadcast.json') -Force }

    $lasnaLog = Join-Path $deployRoot '02-lasna-reactive.log'
    $lasnaOutput = Invoke-ForgeScript 'Lasna Reactive' $env:TRADEGUARD_LASNA_RPC 'script/Deploy.s.sol:DeployLasnaReactive' $lasnaLog
    $env:TRADEGUARD_REACTIVE = Get-AddressFromOutput $lasnaOutput 'TRADEGUARD_REACTIVE'
    $reactiveBroadcast = Join-Path $tradeguardDir 'broadcast\Deploy.s.sol\5318007\run-latest.json'
    if (Test-Path $reactiveBroadcast) { Copy-Item $reactiveBroadcast (Join-Path $deployRoot 'lasna-reactive-broadcast.json') -Force }

    $callbackLog = Join-Path $deployRoot '03-sepolia-callback.log'
    $callbackOutput = Invoke-ForgeScript 'Sepolia Callback' $env:TRADEGUARD_SEPOLIA_RPC 'script/Deploy.s.sol:DeploySepoliaCallback' $callbackLog
    $env:TRADEGUARD_CALLBACK = Get-AddressFromOutput $callbackOutput 'TRADEGUARD_CALLBACK'
    $callbackBroadcast = Join-Path $tradeguardDir 'broadcast\Deploy.s.sol\11155111\run-latest.json'
    if (Test-Path $callbackBroadcast) { Copy-Item $callbackBroadcast (Join-Path $deployRoot 'sepolia-callback-broadcast.json') -Force }

    $activateLog = Join-Path $deployRoot '04-lasna-activate.log'
    Invoke-ForgeScript 'Activate Lasna Reactive' $env:TRADEGUARD_LASNA_RPC 'script/Deploy.s.sol:ActivateLasnaReactive' $activateLog | Out-Null
    $activateBroadcast = Join-Path $tradeguardDir 'broadcast\Deploy.s.sol\5318007\run-latest.json'
    if (Test-Path $activateBroadcast) { Copy-Item $activateBroadcast (Join-Path $deployRoot 'lasna-activate-broadcast.json') -Force }

    $summary = [ordered]@{
        generatedAt = (Get-Date).ToString('o')
        chainIds = @{ sepolia = 11155111; lasna = 5318007 }
        account = $env:TRADEGUARD_ACCOUNT
        user = $env:TRADEGUARD_USER
        cooldownSeconds = [int]$env:TRADEGUARD_COOLDOWN
        coreBlock = $coreBlock
        contracts = [ordered]@{
            testUsdc = $env:TEST_USDC
            testMeme = $env:TEST_MEME
            testV2Pair = $env:TEST_V2_PAIR
            riskManager = $env:RISK_MANAGER
            tradeGuardVault = $env:TRADEGUARD_VAULT
            tradeGuardReactive = $env:TRADEGUARD_REACTIVE
            tradeGuardCallback = $env:TRADEGUARD_CALLBACK
        }
    }
    $summary | ConvertTo-Json -Depth 6 | Set-Content -Path (Join-Path $deployRoot 'addresses.json') -Encoding UTF8

    $readme = @"
# TradeGuard demo deployment $timestamp

- Sepolia: 11155111
- Lasna: 5318007
- Deployer: $($env:TRADEGUARD_USER)
- Cooldown: $($env:TRADEGUARD_COOLDOWN) seconds

| Contract | Address |
| --- | --- |
| TEST_USDC | $($env:TEST_USDC) |
| TEST_MEME | $($env:TEST_MEME) |
| TEST_V2_PAIR | $($env:TEST_V2_PAIR) |
| RISK_MANAGER | $($env:RISK_MANAGER) |
| TRADEGUARD_VAULT | $($env:TRADEGUARD_VAULT) |
| TRADEGUARD_REACTIVE | $($env:TRADEGUARD_REACTIVE) |
| TRADEGUARD_CALLBACK | $($env:TRADEGUARD_CALLBACK) |

Broadcast receipts: `sepolia-broadcast.json`, `lasna-broadcast.json`.
Deploy logs: `deploy.log`, `01-...` through `04-...`.
"@
    Set-Content -Path (Join-Path $deployRoot 'README.md') -Value $readme -Encoding UTF8

    if (-not $NoFrontendEnv) {
        if (Test-Path $frontendDir) {
            $envFile = Join-Path $frontendDir '.env.production'
            if (Test-Path $envFile) {
                Copy-Item $envFile "$envFile.bak.$timestamp" -Force
            }
            $frontendEnv = @"
VITE_SEPOLIA_RPC=$($env:TRADEGUARD_SEPOLIA_RPC)
VITE_LASNA_RPC=$($env:TRADEGUARD_LASNA_RPC)
VITE_CHAIN_ID=11155111
VITE_VAULT=$($env:TRADEGUARD_VAULT)
VITE_RISK=$($env:RISK_MANAGER)
VITE_USDC=$($env:TEST_USDC)
VITE_MEME=$($env:TEST_MEME)
VITE_PAIR=$($env:TEST_V2_PAIR)
VITE_CALLBACK=$($env:TRADEGUARD_CALLBACK)
VITE_REACTIVE=$($env:TRADEGUARD_REACTIVE)
VITE_FROM_BLOCK=$coreBlock
"@
            Set-Content -Path $envFile -Value $frontendEnv -Encoding UTF8

            # Vite dev mode reads .env.development for the RPC proxy and .env.local
            # for the addresses. Write the addresses there too so `npm run dev`
            # uses the fresh instance, not the old locked deployment.
            $localEnvFile = Join-Path $frontendDir '.env.local'
            if (Test-Path $localEnvFile) {
                Copy-Item $localEnvFile "$localEnvFile.bak.$timestamp" -Force
            }
            $localEnv = @"
VITE_CHAIN_ID=11155111
VITE_VAULT=$($env:TRADEGUARD_VAULT)
VITE_RISK=$($env:RISK_MANAGER)
VITE_USDC=$($env:TEST_USDC)
VITE_MEME=$($env:TEST_MEME)
VITE_PAIR=$($env:TEST_V2_PAIR)
VITE_CALLBACK=$($env:TRADEGUARD_CALLBACK)
VITE_REACTIVE=$($env:TRADEGUARD_REACTIVE)
VITE_FROM_BLOCK=$coreBlock
"@
            Set-Content -Path $localEnvFile -Value $localEnv -Encoding UTF8
            Write-Host "Frontend env written: $envFile" -ForegroundColor Green
            Write-Host "Frontend dev env written: $localEnvFile" -ForegroundColor Green
        } else {
            Write-Host "WARN: frontend directory not found: $frontendDir" -ForegroundColor Yellow
        }
    }

    Write-Host ''
    Write-Host 'DEPLOYMENT COMPLETE' -ForegroundColor Green
    Write-Host "Evidence folder: $deployRoot"
    Write-Host "Vault          : $env:TRADEGUARD_VAULT"
    Write-Host "RiskManager    : $env:RISK_MANAGER"
    Write-Host "Reactive       : $env:TRADEGUARD_REACTIVE"
    Write-Host "Callback       : $env:TRADEGUARD_CALLBACK"
    Write-Host "Cooldown       : $env:TRADEGUARD_COOLDOWN seconds"
    Write-Host ''
    Write-Host 'Next:' -ForegroundColor Cyan
    Write-Host '  cd frontend'
    Write-Host '  npm.cmd run build'
    Write-Host '  npm.cmd run preview'
    Write-Host '  open http://127.0.0.1:4174/'
    Write-Host ''
    Write-Host 'The first open can succeed. After two losing final closes, wait for the cooldown; the separate daily loss budget can still reject a same-day open.' -ForegroundColor Yellow
} finally {
    Pop-Location
}
