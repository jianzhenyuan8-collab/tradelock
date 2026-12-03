#requires -Version 5.1
<#
TradeLock / TradeGuard — P3 read-only on-chain evidence verifier.

Usage:
  pwsh scripts/verify-onchain.ps1
  pwsh scripts/verify-onchain.ps1 -SepoliaRpc <url> -LasnaRpc <url>

Requires Foundry's `cast` on PATH. It never signs or broadcasts; every check is
an eth_call or eth_getTransactionReceipt against the public testnet RPCs.
The script exits 0 only when every expected state value and receipt matches
onchain.json.
#>
[CmdletBinding()]
param(
  [string]$SepoliaRpc = 'https://ethereum-sepolia-rpc.publicnode.com',
  [string]$LasnaRpc = 'https://lasna-rpc.rnk.dev/'
)

$ErrorActionPreference = 'Stop'
$script:Failures = 0
$script:Passes = 0

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$dataPath = Join-Path (Split-Path -Parent $here) 'scroll/v4-en/onchain.json'
if (-not (Test-Path -LiteralPath $dataPath)) {
  Write-Host "onchain.json not found at $dataPath" -ForegroundColor Red
  exit 2
}

$data = Get-Content -LiteralPath $dataPath -Raw -Encoding UTF8 | ConvertFrom-Json
$vault = $data.contracts.sepolia.vault
$risk = $data.contracts.sepolia.risk
$reactive = $data.contracts.lasna.reactive
$callback = $data.contracts.sepolia.callback
$expected = $data.expected

$castCommand = Get-Command cast -ErrorAction SilentlyContinue
if (-not $castCommand) {
  Write-Host 'cast was not found on PATH. Install Foundry and reopen the terminal.' -ForegroundColor Red
  exit 2
}
$cast = $castCommand.Source

function Invoke-Cast {
  param([string[]]$CastArgs)
  $output = & $cast @CastArgs 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw ($output -join "`n")
  }
  return ($output -join "`n")
}

function Invoke-Call {
  param(
    [string]$To,
    [string]$Signature,
    [string[]]$CallArgs,
    [string]$RpcUrl
  )
  $castArgs = @('call', $To, $Signature) + $CallArgs + @('--rpc-url', $RpcUrl, '--json')
  $parsed = Invoke-Cast $castArgs | ConvertFrom-Json
  Write-Output -NoEnumerate @($parsed)
}

function Check {
  param(
    [string]$Label,
    [object]$Actual,
    [object]$Expected
  )
  $actualText = "$Actual"
  $expectedText = "$Expected"
  if ($actualText -eq $expectedText) {
    $script:Passes++
    Write-Host "[PASS] $Label = $actualText" -ForegroundColor Green
  } else {
    $script:Failures++
    Write-Host "[FAIL] $Label = $actualText (expected $expectedText)" -ForegroundColor Red
  }
}

function Get-Explorer {
  param([string]$Chain)
  if ($Chain -eq 'lasna') { return $data.chains.lasna.explorer }
  return $data.chains.sepolia.explorer
}

function Get-Rpc {
  param([string]$Chain)
  if ($Chain -eq 'lasna') { return $LasnaRpc }
  return $SepoliaRpc
}

Write-Host ''
Write-Host 'TRADELOCK / TRADEGUARD — P3 ON-CHAIN EVIDENCE' -ForegroundColor Cyan
Write-Host "Run: $($data.meta.id) · $($data.meta.verified) · $($data.meta.date)" -ForegroundColor DarkGray
Write-Host 'Read-only: eth_call + eth_getTransactionReceipt, no key, no broadcast.' -ForegroundColor DarkGray
Write-Host ''

# Chain identity and head
$sepChain = [int](Invoke-Cast @('chain-id', '--rpc-url', $SepoliaRpc))
$lasChain = [int](Invoke-Cast @('chain-id', '--rpc-url', $LasnaRpc))
$sepBlock = [int](Invoke-Cast @('block-number', '--rpc-url', $SepoliaRpc))
$lasBlock = [int](Invoke-Cast @('block-number', '--rpc-url', $LasnaRpc))

Check 'Sepolia chain id' $sepChain $data.chains.sepolia.id
Check 'Lasna chain id' $lasChain $data.chains.lasna.id
Write-Host "       Sepolia head #$sepBlock · Lasna head #$lasBlock" -ForegroundColor DarkGray
Write-Host ''

# RiskManager state
$riskLocked = Invoke-Call $risk 'locked()(bool)' @() $SepoliaRpc
$riskStreak = Invoke-Call $risk 'consecutiveLosses()(uint256)' @() $SepoliaRpc
$riskLoss = Invoke-Call $risk 'lossToday()(uint256)' @() $SepoliaRpc
$riskOpens = Invoke-Call $risk 'opensToday()(uint256)' @() $SepoliaRpc
$riskDay = Invoke-Call $risk 'day()(uint256)' @() $SepoliaRpc

Check 'RiskManager.locked' ([bool]$riskLocked[0]) $expected.locked
Check 'RiskManager.opensToday' ([string]$riskOpens[0]) ([string]$expected.opensToday)
Check 'RiskManager.lossToday' ([string]$riskLoss[0]) ([string]$expected.lossToday)
Check 'RiskManager.consecutiveLosses' ([string]$riskStreak[0]) ([string]$expected.consecutiveLosses)
Check 'RiskManager.day' ([string]$riskDay[0]) ([string]$expected.day)

# Vault state
$free = Invoke-Call $vault 'freeUsdc()(uint256)' @() $SepoliaRpc
$active = Invoke-Call $vault 'activeCount()(uint256)' @() $SepoliaRpc
$nextId = Invoke-Call $vault 'nextPositionId()(uint256)' @() $SepoliaRpc
$spot = Invoke-Call $vault 'spotPriceE6()(uint256)' @() $SepoliaRpc

Check 'Vault.freeUsdc' ([string]$free[0]) ([string]$expected.freeUsdc)
Check 'Vault.activeCount' ([string]$active[0]) ([string]$expected.activeCount)
Check 'Vault.nextPositionId' ([string]$nextId[0]) ([string]$expected.nextPositionId)
Write-Host "       Vault.spotPriceE6 = $($spot[0]) (live pool price, informational)" -ForegroundColor DarkGray

$realized = [long]0
foreach ($expectedPosition in $expected.positions) {
  $id = [string]$expectedPosition.id
  $position = Invoke-Call $vault 'positions(uint256)(uint256,uint256,int256,bool)' @($id) $SepoliaRpc
  Check "positions($id).realizedPnl" ([string]$position[2]) ([string]$expectedPosition.pnl)
  Check "positions($id).active" ([bool]$position[3]) ([bool]$expectedPosition.active)
  $realized += [long]$position[2]
}
Check 'Vault realized (sum 1..4)' ([string]$realized) ([string]$expected.realized)

# Lasna binding
$recipient = Invoke-Call $reactive 'recipient()(address)' @() $LasnaRpc
Check 'Lasna Reactive.recipient' ([string]$recipient[0]).ToLower() ([string]$expected.lasnaRecipient).ToLower()

# The failed third open must have status 0
$failedTx = $data.transactions | Where-Object { $_.status -eq 0 } | Select-Object -First 1
if ($failedTx) {
  $failedReceipt = Invoke-Cast @('receipt', $failedTx.hash, '--rpc-url', $SepoliaRpc, '--json') | ConvertFrom-Json
  Check 'failed third open status' ([string]$failedReceipt.status) '0x0'
  Check 'failed third open gasUsed' ([string]([Convert]::ToInt32(($failedReceipt.gasUsed -replace '^0x', ''), 16))) '48925'
  Write-Host "       $($failedTx.label): $($failedTx.detail)" -ForegroundColor DarkGray
}

# Every evidence transaction must match its recorded status and block.
Write-Host ''
Write-Host 'Receipts' -ForegroundColor Cyan
foreach ($tx in $data.transactions) {
  $rpcUrl = Get-Rpc $tx.chain
  $receipt = Invoke-Cast @('receipt', $tx.hash, '--rpc-url', $rpcUrl, '--json') | ConvertFrom-Json
  $status = [Convert]::ToInt32(($receipt.status -replace '^0x', ''), 16)
  $receiptBlock = [Convert]::ToInt64(($receipt.blockNumber -replace '^0x', ''), 16)
  $expectedStatusText = if ([int]$tx.status -eq 0) { 'EXPECTED REVERT' } else { 'OK' }

  Check "$($tx.id) status ($expectedStatusText)" $status ([int]$tx.status)
  Check "$($tx.id) block" $receiptBlock ([int64]$tx.block)

  $explorer = Get-Explorer $tx.chain
  $short = $tx.hash.Substring(0, 10) + '...' + $tx.hash.Substring($tx.hash.Length - 6)
  Write-Host ("       {0,-58} {1}" -f $short, "$explorer/tx/$($tx.hash)") -ForegroundColor DarkGray
}

Write-Host ''
if ($script:Failures -gt 0) {
  Write-Host "RESULT: FAIL — $script:Failures mismatch(es), $script:Passes passed" -ForegroundColor Red
  Write-Host ''
  Write-Host 'CHAIN TRUTH: the deployed contract locks after TWO consecutive losses;' -ForegroundColor Yellow
  Write-Host 'the next (third) open is rejected by LossStreakLock(). The film''s fourth tap is narrative.' -ForegroundColor Yellow
  exit 1
}

Write-Host "RESULT: PASS — $script:Passes on-chain checks matched onchain.json" -ForegroundColor Green
Write-Host ''
Write-Host 'CHAIN TRUTH: the deployed contract locks after TWO consecutive losses;' -ForegroundColor Yellow
Write-Host 'the next (third) open is rejected by LossStreakLock(). The film''s fourth tap is narrative.' -ForegroundColor Yellow
Write-Host ''
Write-Host "Sepolia explorer: $($data.chains.sepolia.explorer)" -ForegroundColor DarkGray
Write-Host "Lasna explorer:   $($data.chains.lasna.explorer)" -ForegroundColor DarkGray
exit 0
