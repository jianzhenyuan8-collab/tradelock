export const vaultAbi = [
  'function owner() view returns (address)',
  'function usdc() view returns (address)',
  'function meme() view returns (address)',
  'function pair() view returns (address)',
  'function risk() view returns (address)',
  'function callback() view returns (address)',
  'function freeUsdc() view returns (uint256)',
  'function activeCount() view returns (uint256)',
  'function nextPositionId() view returns (uint256)',
  'function positions(uint256) view returns (uint256 remaining, uint256 costRemaining, int256 realizedPnl, bool active)',
  'function spotPriceE6() view returns (uint256)',
  'function quoteBuy(uint256) view returns (uint256)',
  'function quoteSell(uint256) view returns (uint256)',
  'function thresholdReached(uint256) view returns (bool stop, bool take)',
  'function TRADE_USDC() view returns (uint256)',
  'function STOP_BPS() view returns (uint256)',
  'function TAKE_BPS() view returns (uint256)',
  'function CALLBACK_SLIPPAGE_BPS() view returns (uint256)',
  'function deposit(uint256 amount)',
  'function withdraw(uint256 amount)',
  'function openPosition(uint256 minMemeOut) returns (uint256 id)',
  'function closePosition(uint256 id, uint256 minUsdcOut)',
  'function reducePosition(uint256 id, uint256 memeAmount, uint256 minUsdcOut)',
  'function withdrawPositionInKind(uint256 id)',
  'event PositionOpened(uint256 indexed positionId, uint256 costUsdc, uint256 memeAmount)',
  'event PositionReduced(uint256 indexed positionId, uint256 memeSold, uint256 usdcReceived, int256 realizedDelta)',
  'event PositionClosed(uint256 indexed positionId, int256 totalPnl)',
  'event InKindExit(uint256 indexed positionId, uint256 memeWithdrawn, uint256 costWrittenOff)',
];

export const riskAbi = [
  'function owner() view returns (address)',
  'function vault() view returns (address)',
  'function day() view returns (uint256)',
  'function opensToday() view returns (uint256)',
  'function lossToday() view returns (uint256)',
  'function consecutiveLosses() view returns (uint256)',
  'function locked() view returns (bool)',
  'function cooldown() view returns (uint256)',
  'function lockUntil() view returns (uint256)',
  'function MAX_OPENS_PER_DAY() view returns (uint256)',
  'function MAX_DAILY_LOSS() view returns (uint256)',
  'function PLANNED_STOP_LOSS() view returns (uint256)',
  'event Locked(uint256 streak)',
];

export const erc20Abi = [
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
  'function balanceOf(address account) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
];

export const pairAbi = [
  'function token0() view returns (address)',
  'function token1() view returns (address)',
  'function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)',
];

export const reactiveAbi = [
  'function vault() view returns (address)',
  'function pair() view returns (address)',
  'function recipient() view returns (address)',
  'function slotPlusOne(uint256 positionId) view returns (uint256)',
  'function watches(uint256 index) view returns (uint256 positionId, uint256 entryPriceE6)',
];

export const callbackAbi = [
  'function vault() view returns (address)',
  'function _SERVICE_PROVIDER() view returns (address)',
  'function _CALLBACK_SENDER() view returns (address)',
  'event ExitSucceeded(uint256 indexed positionId, uint256 livePriceE6, uint256 remaining)',
  'event ExitFailed(uint256 indexed positionId, uint256 livePriceE6, uint256 remaining, bytes reason)',
  'event ExitSkipped(uint256 indexed positionId, uint256 livePriceE6, uint256 remaining)',
];
