const env = import.meta.env;

const DEFAULTS = {
  vault: '0x6006d3a6a3fd973A01665374797498615F90FC49',
  risk: '0x8a8DD298F0167b368792E98D710b2E5ecC1f84AE',
  usdc: '0xE7734D7812a6A44A8F50656F7fAC7d24E9eA880b',
  meme: '0x3010077E0ddcdaDd7C2dBA47e453529F1d9F8083',
  pair: '0x310ec3712542f47b3dc0FCf28203329d754cc041',
  callback: '0x079B95Ed4721fCAccB327d71a4fa51FcCed5A080',
  reactive: '0x87CAb0b71dbE4514e9232a2494fC1B2fb9de24dF',
};

const address = (key) => (env[`VITE_${key}`] || DEFAULTS[key.toLowerCase()] || '').trim();

export const config = {
  chainId: Number(env.VITE_CHAIN_ID || 11155111),
  sepoliaRpc: (env.VITE_SEPOLIA_RPC || 'https://ethereum-sepolia-rpc.publicnode.com').trim(),
  lasnaRpc: (env.VITE_LASNA_RPC || 'https://lasna-rpc.rnk.dev').trim(),
  fromBlock: Number(env.VITE_FROM_BLOCK || 12225614),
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
