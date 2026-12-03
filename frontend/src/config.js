const env = import.meta.env;

// Addresses come from .env.production (committed; public testnet values only)
// or from the hosting environment. No silent fallback to an older deployment:
// a missing address surfaces a configuration error instead of plausible-but-wrong data.
const address = (key) => (env[`VITE_${key}`] || '').trim();

export const config = {
  chainId: Number(env.VITE_CHAIN_ID || 11155111),
  sepoliaRpc: (env.VITE_SEPOLIA_RPC || 'https://ethereum-sepolia-rpc.publicnode.com').trim(),
  lasnaRpc: (env.VITE_LASNA_RPC || 'https://lasna-rpc.rnk.dev').trim(),
  fromBlock: Number(env.VITE_FROM_BLOCK || 12264648),
  vault: address('VAULT'),
  risk: address('RISK'),
  usdc: address('USDC'),
  meme: address('MEME'),
  pair: address('PAIR'),
  callback: address('CALLBACK'),
  reactive: address('REACTIVE'),
  // Plan constants from TradeGuardVault / RiskManager source.
  tradeUsdc: 20_000_000n,
  stopBps: 9_000n,
  takeBps: 15_000n,
  bps: 10_000n,
  dailyOpens: 3n,
  dailyLossBudget: 5_000_000n,
  plannedStop: 2_000_000n,
};

if (!config.vault || !config.risk || !config.usdc || !config.meme || !config.pair) {
  // Surface a clear configuration error in the UI rather than showing fake numbers.
  console.error('TradeGuard frontend: missing contract address configuration');
}

export function rpcUrl(value) {
  if (!value) return '';
  if (value.startsWith('/')) return new URL(value, window.location.origin).toString();
  return value;
}

export const short = (value, head = 6, tail = 4) =>
  !value ? '—' : `${value.slice(0, head)}…${value.slice(-tail)}`;

export const fmtUsdc = (value, digits = 6) => {
  if (value === null || value === undefined) return '—';
  const n = Number(value) / 1e6;
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
};

export const fmtToken = (value, digits = 2) => {
  if (value === null || value === undefined) return '—';
  const n = Number(value) / 1e18;
  return n.toLocaleString('en-US', { maximumFractionDigits: digits });
};

export const fmtPrice = (value, digits = 6) => {
  if (value === null || value === undefined) return '—';
  return (Number(value) / 1e6).toFixed(digits);
};
