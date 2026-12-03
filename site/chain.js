/**
 * TradeLock — read-only on-chain client.
 *
 * Reads go straight to public testnet RPCs (CORS-enabled). Override with
 * `window.TRADELOCK_RPC = { sepolia: '...', lasna: '...' }` before this module
 * loads if you need a private endpoint or a local proxy. No private key, no writes.
 */

const SELECTOR = {
  // RiskManager
  locked: '0xcf309012',
  consecutiveLosses: '0xfac9a114',
  lossToday: '0x68fde64f',
  opensToday: '0xfea9f725',
  day: '0x7b76ac91',
  maxOpensPerDay: '0xdc898b82',
  maxDailyLoss: '0x63e5c357',
  plannedStopLoss: '0xaf7b36e7',
  // Vault
  freeUsdc: '0xb7cd4efe',
  activeCount: '0x4331ed1f',
  nextPositionId: '0x899346c7',
  positions: '0x99fbab88',
  spotPriceE6: '0xdc747ca5',
  pair: '0xa8aa1b31',
  usdc: '0x3e413bee',
  meme: '0x44097c48',
  callback: '0x083b2732',
  owner: '0x8da5cb5b',
  vault: '0xfbfa77cf',
  // Pool / ERC20 / Reactive
  getReserves: '0x0902f1ac',
  balanceOf: '0x70a08231',
  recipient: '0x66d003ac',
  slotPlusOne: '0xf371d31e',
};

const TOPIC = {
  positionOpened: '0xb5c6d325fecc9dd93a11d3d819a72b1fc8b53f42401ea12aa57abdf1e9ad0ba0',
  positionClosed: '0x33fe89afd23cab21b9e7372fefbd5f105f651931b65a97a5164898f3a723c48d',
  positionReduced: '0xdd336c670d6fa365e61ec87b4ca07000706c5715cbb66d63af0c26da65d6b544',
  withdrawn: '0x430648de173157e069201c943adb2d4e340e7cf5b27b1b09c9cb852f03d63b56',
  deposited: '0x2a89b2e3d580398d6dc2db5e0f336b52602bbaa51afa9bb5cdf59239cf0d2bea',
  locked: '0x032bc66be43dbccb7487781d168eb7bda224628a3b2c3388bdf69b532a3a1611',
  exitRecorded: '0x01304dde0c6a077f22fc88990f72927bc5bebc1a24094c9edb1bf75f631d2c63',
  exitSucceeded: '0x3c789a4f6c05c45b0d3ef348ac941248a869724fc55fb686f8992ef9540ee8c2',
  exitSkipped: '0xc80caa3b894ed0a126f2e952aa16e1c5367434bfc99487232e78aad3716cdfdb',
  exitFailed: '0x983567058888e50a453374b62276b3db8d3dcf52c76d0decfd3203001834ec9b',
  callbackRequested: '0x7429f9d5f0a46167756717fbf41729eea8541016941c496cbf6be528ea894dde',
  sync: '0x1c411e9a96e071241c2f21f7726b17ae89e3cab4c78be50e062b03a9fffbbad1',
};

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

const hexWord = (value) => {
  if (typeof value === 'bigint') return value.toString(16).padStart(64, '0');
  return BigInt(value).toString(16).padStart(64, '0');
};

const encodeAddress = (address) => address.toLowerCase().replace(/^0x/, '').padStart(64, '0');

const wordAt = (data, index) => {
  const body = data.startsWith('0x') ? data.slice(2) : data;
  const chunk = body.slice(index * 64, index * 64 + 64);
  if (!chunk) return 0n;
  return BigInt(`0x${chunk}`);
};

const signedAt = (data, index) => {
  const value = wordAt(data, index);
  return value >= 1n << 255n ? value - (1n << 256n) : value;
};

const addressFromWord = (data, index) => {
  const raw = wordAt(data, index).toString(16).padStart(64, '0');
  return `0x${raw.slice(24)}`;
};

const boolFromWord = (data, index) => wordAt(data, index) !== 0n;

const RPC_URLS = {
  sepolia: [
    'https://ethereum-sepolia-rpc.publicnode.com',
    'https://1rpc.io/sepolia',
    'https://sepolia.gateway.tenderly.co',
  ],
  lasna: ['https://lasna-rpc.rnk.dev/'],
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function postJson(chain, payload) {
  const override = globalThis.TRADELOCK_RPC && globalThis.TRADELOCK_RPC[chain];
  const endpoints = override
    ? (Array.isArray(override) ? override : [override])
    : (RPC_URLS[chain] || []);
  if (!endpoints.length) throw new Error(`No RPC endpoint configured for ${chain}`);

  let lastError;
  for (const endpoint of endpoints) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const detail = (await response.text()).slice(0, 240);
          throw new Error(`RPC ${chain} ${response.status} at ${endpoint}: ${detail}`);
        }

        return await response.json();
      } catch (error) {
        lastError = error;
        if (attempt === 0) await sleep(500);
      }
    }
  }

  throw lastError || new Error(`RPC ${chain} unavailable`);
}

async function batch(chain, calls, chunkSize = 3) {
  const results = [];
  for (let offset = 0; offset < calls.length; offset += chunkSize) {
    const chunk = calls.slice(offset, offset + chunkSize);
    const payload = chunk.map((call, index) => ({
      jsonrpc: '2.0',
      id: offset + index + 1,
      method: call.method,
      params: call.params,
    }));

    const json = await postJson(chain, payload);
    const list = Array.isArray(json) ? json : [json];
    const byId = new Map(list.map((item) => [item.id, item]));

    for (let index = 0; index < chunk.length; index += 1) {
      const item = byId.get(offset + index + 1);
      if (!item) throw new Error(`missing batch response ${offset + index + 1} on ${chain}`);
      if (item.error) throw new Error(`${chain} ${chunk[index].method}: ${item.error.message || JSON.stringify(item.error)}`);
      results.push(item.result);
    }

    // Public testnet RPCs rate-limit bursts; keep chunks small and spaced.
    if (offset + chunkSize < calls.length) await sleep(150);
  }
  return results;
}

const argHex = (arg) => {
  if (typeof arg === 'string' && arg.startsWith('0x')) {
    const clean = arg.slice(2);
    if (/^[0-9a-fA-F]{40}$/.test(clean)) return clean.padStart(64, '0');
    return clean.padStart(64, '0');
  }
  return hexWord(arg);
};

const ethCall = (to, selector, args = []) => ({
  method: 'eth_call',
  params: [
    {
      to,
      data: selector + args.map(argHex).join(''),
    },
    'latest',
  ],
});

const hexBlock = (block) => `0x${block.toString(16)}`;

export async function readLive(config) {
  const { sepolia, lasna } = config.contracts;
  const addresses = config.contracts;

  const sepoliaCalls = [
    { method: 'eth_chainId', params: [] },
    { method: 'eth_blockNumber', params: [] },
    ethCall(sepolia.risk, SELECTOR.locked),
    ethCall(sepolia.risk, SELECTOR.consecutiveLosses),
    ethCall(sepolia.risk, SELECTOR.lossToday),
    ethCall(sepolia.risk, SELECTOR.opensToday),
    ethCall(sepolia.risk, SELECTOR.day),
    ethCall(sepolia.risk, SELECTOR.maxOpensPerDay),
    ethCall(sepolia.risk, SELECTOR.maxDailyLoss),
    ethCall(sepolia.risk, SELECTOR.plannedStopLoss),
    ethCall(sepolia.vault, SELECTOR.freeUsdc),
    ethCall(sepolia.vault, SELECTOR.activeCount),
    ethCall(sepolia.vault, SELECTOR.nextPositionId),
    ethCall(sepolia.vault, SELECTOR.spotPriceE6),
    ethCall(sepolia.vault, SELECTOR.pair),
    ethCall(sepolia.vault, SELECTOR.usdc),
    ethCall(sepolia.vault, SELECTOR.meme),
    ethCall(sepolia.vault, SELECTOR.callback),
    ethCall(sepolia.vault, SELECTOR.owner),
    ...[1, 2, 3, 4, 5].map((id) => ethCall(sepolia.vault, SELECTOR.positions, [id])),
    ethCall(sepolia.pool, SELECTOR.getReserves),
    ethCall(sepolia.usdc, SELECTOR.balanceOf, [addresses.operator]),
    ethCall(sepolia.usdc, SELECTOR.balanceOf, [sepolia.vault]),
    ethCall(sepolia.meme, SELECTOR.balanceOf, [addresses.operator]),
    ethCall(sepolia.meme, SELECTOR.balanceOf, [sepolia.vault]),
  ];

  const lasnaCalls = [
    { method: 'eth_chainId', params: [] },
    { method: 'eth_blockNumber', params: [] },
    ethCall(lasna.reactive, SELECTOR.recipient),
    ethCall(lasna.reactive, SELECTOR.vault),
    ethCall(lasna.reactive, SELECTOR.pair),
    ...[1, 2, 3, 4].map((id) => ethCall(lasna.reactive, SELECTOR.slotPlusOne, [id])),
  ];

  const [sepoliaResults, lasnaResults] = await Promise.all([
    batch('sepolia', sepoliaCalls),
    batch('lasna', lasnaCalls),
  ]);

  const positions = [1, 2, 3, 4, 5].map((id, index) => {
    const data = sepoliaResults[19 + index];
    return {
      id,
      remaining: wordAt(data, 0),
      cost: wordAt(data, 1),
      pnl: signedAt(data, 2),
      active: boolFromWord(data, 3),
    };
  });

  const reserves = sepoliaResults[24];
  const reserve0 = wordAt(reserves, 0);
  const reserve1 = wordAt(reserves, 1);
  const realized = positions
    .filter((position) => position.id <= 4)
    .reduce((sum, position) => sum + position.pnl, 0n);

  return {
    fetchedAt: new Date().toISOString(),
    sepolia: {
      chainId: Number(BigInt(sepoliaResults[0])),
      block: Number(BigInt(sepoliaResults[1])),
      risk: {
        locked: boolFromWord(sepoliaResults[2], 0),
        consecutiveLosses: Number(wordAt(sepoliaResults[3], 0)),
        lossToday: wordAt(sepoliaResults[4], 0),
        opensToday: Number(wordAt(sepoliaResults[5], 0)),
        day: Number(wordAt(sepoliaResults[6], 0)),
        maxOpensPerDay: Number(wordAt(sepoliaResults[7], 0)),
        maxDailyLoss: wordAt(sepoliaResults[8], 0),
        plannedStopLoss: wordAt(sepoliaResults[9], 0),
      },
      vault: {
        freeUsdc: wordAt(sepoliaResults[10], 0),
        activeCount: Number(wordAt(sepoliaResults[11], 0)),
        nextPositionId: Number(wordAt(sepoliaResults[12], 0)),
        spotPriceE6: wordAt(sepoliaResults[13], 0),
        pair: addressFromWord(sepoliaResults[14], 0),
        usdc: addressFromWord(sepoliaResults[15], 0),
        meme: addressFromWord(sepoliaResults[16], 0),
        callback: addressFromWord(sepoliaResults[17], 0),
        owner: addressFromWord(sepoliaResults[18], 0),
        positions,
        realized,
      },
      pool: {
        reserve0,
        reserve1,
        spotE6: reserve1 === 0n ? 0n : (reserve0 * 10n ** 18n) / reserve1,
      },
      balances: {
        operatorUsdc: wordAt(sepoliaResults[25], 0),
        vaultUsdc: wordAt(sepoliaResults[26], 0),
        operatorMeme: wordAt(sepoliaResults[27], 0),
        vaultMeme: wordAt(sepoliaResults[28], 0),
      },
    },
    lasna: {
      chainId: Number(BigInt(lasnaResults[0])),
      block: Number(BigInt(lasnaResults[1])),
      reactive: {
        recipient: addressFromWord(lasnaResults[2], 0),
        vault: addressFromWord(lasnaResults[3], 0),
        pair: addressFromWord(lasnaResults[4], 0),
        slots: [1, 2, 3, 4].map((id, index) => ({
          id,
          slot: Number(wordAt(lasnaResults[5 + index], 0)),
        })),
      },
    },
  };
}

export async function readSepoliaLogs(config) {
  const deployment = config.deployment.sepolia;
  const { sepolia } = config.contracts;

  const requests = [
    {
      method: 'eth_getLogs',
      params: [{ address: sepolia.vault, fromBlock: hexBlock(deployment), toBlock: 'latest' }],
    },
    {
      method: 'eth_getLogs',
      params: [{ address: sepolia.risk, fromBlock: hexBlock(deployment), toBlock: 'latest' }],
    },
    {
      method: 'eth_getLogs',
      params: [{ address: sepolia.callback, fromBlock: hexBlock(deployment), toBlock: 'latest' }],
    },
    {
      method: 'eth_getLogs',
      params: [
        {
          address: sepolia.pool,
          fromBlock: hexBlock(deployment),
          toBlock: 'latest',
          topics: [TOPIC.sync],
        },
      ],
    },
  ];

  const [vaultLogs, riskLogs, callbackLogs, syncLogs] = await batch('sepolia', requests, 2);

  const syncs = syncLogs
    .map((log) => {
      const reserve0 = wordAt(log.data, 0);
      const reserve1 = wordAt(log.data, 1);
      return {
        block: Number(BigInt(log.blockNumber)),
        logIndex: Number(BigInt(log.logIndex)),
        reserve0,
        reserve1,
        spotE6: reserve1 === 0n ? 0n : (reserve0 * 10n ** 18n) / reserve1,
      };
    })
    .sort((a, b) => a.block - b.block || a.logIndex - b.logIndex);

  const vaultEvents = vaultLogs
    .map((log) => {
      const topic = log.topics[0];
      const block = Number(BigInt(log.blockNumber));
      const logIndex = Number(BigInt(log.logIndex));
      if (topic === TOPIC.positionOpened) {
        return {
          block,
          logIndex,
          chain: 'VAULT',
          title: 'PositionOpened',
          detail: `仓位 ${Number(BigInt(log.topics[1]))} · ${(Number(wordAt(log.data, 0)) / 1e6).toFixed(6)} tUSDC`,
          hash: log.transactionHash,
          tone: 'info',
        };
      }
      if (topic === TOPIC.positionClosed) {
        const pnl = signedAt(log.data, 0);
        return {
          block,
          logIndex,
          chain: 'VAULT',
          title: 'PositionClosed',
          detail: `仓位 ${Number(BigInt(log.topics[1]))} · ${formatSigned6(pnl)} tUSDC`,
          hash: log.transactionHash,
          tone: pnl >= 0n ? 'good' : 'bad',
        };
      }
      if (topic === TOPIC.withdrawn) {
        return {
          block,
          logIndex,
          chain: 'VAULT',
          title: 'Vault.withdraw',
          detail: `${format6(wordAt(log.data, 0))} tUSDC → 操作钱包`,
          hash: log.transactionHash,
          tone: 'good',
        };
      }
      if (topic === TOPIC.deposited) {
        return {
          block,
          logIndex,
          chain: 'VAULT',
          title: 'Vault.deposit',
          detail: `${format6(wordAt(log.data, 0))} tUSDC`,
          hash: log.transactionHash,
          tone: 'info',
        };
      }
      return null;
    })
    .filter(Boolean);

  const riskEvents = riskLogs
    .map((log) => {
      const topic = log.topics[0];
      const block = Number(BigInt(log.blockNumber));
      const logIndex = Number(BigInt(log.logIndex));
      if (topic === TOPIC.locked) {
        return {
          block,
          logIndex,
          chain: 'RISK',
          title: 'RiskManager.lock',
          detail: `连续亏损 ${Number(wordAt(log.data, 0))} 笔 · 新开仓禁用`,
          hash: log.transactionHash,
          tone: 'bad',
        };
      }
      if (topic === TOPIC.exitRecorded) {
        const delta = signedAt(log.data, 0);
        return {
          block,
          logIndex,
          chain: 'RISK',
          title: 'RiskManager.recordExit',
          detail: `${formatSigned6(delta)} tUSDC · 当日累计亏损 ${format6(wordAt(log.data, 3))}`,
          hash: log.transactionHash,
          tone: delta >= 0n ? 'good' : 'bad',
        };
      }
      return null;
    })
    .filter(Boolean);

  const callbackEvents = callbackLogs
    .map((log) => {
      const topic = log.topics[0];
      const block = Number(BigInt(log.blockNumber));
      const logIndex = Number(BigInt(log.logIndex));
      if (topic === TOPIC.exitSucceeded) {
        return {
          block,
          logIndex,
          chain: 'CALLBACK',
          title: 'ExitSucceeded',
          detail: `仓位 ${Number(BigInt(log.topics[1]))} · 实时价 ${formatPriceE6(wordAt(log.data, 0))}`,
          hash: log.transactionHash,
          tone: 'good',
        };
      }
      if (topic === TOPIC.exitSkipped) {
        return {
          block,
          logIndex,
          chain: 'CALLBACK',
          title: 'ExitSkipped',
          detail: `仓位 ${Number(BigInt(log.topics[1]))} · 已关闭/未触发`,
          hash: log.transactionHash,
          tone: 'info',
        };
      }
      if (topic === TOPIC.exitFailed) {
        return {
          block,
          logIndex,
          chain: 'CALLBACK',
          title: 'ExitFailed',
          detail: `仓位 ${Number(BigInt(log.topics[1]))} · revert`,
          hash: log.transactionHash,
          tone: 'bad',
        };
      }
      return null;
    })
    .filter(Boolean);

  const events = [...vaultEvents, ...riskEvents, ...callbackEvents].sort(
    (a, b) => a.block - b.block || a.logIndex - b.logIndex,
  );

  const markers = vaultEvents
    .filter((event) => event.title === 'PositionClosed')
    .map((event) => {
      const nearest = syncs.filter((sync) => sync.block <= event.block).at(-1);
      return {
        block: event.block,
        position: Number(event.detail.match(/仓位 (\d+)/)?.[1] || 0),
        spotE6: nearest?.spotE6 || 0n,
        detail: event.detail,
        tone: event.tone,
      };
    });

  return {
    syncs,
    events,
    markers,
    latest: events.at(-1) || null,
  };
}

export async function readReceipts(chain, hashes) {
  if (!hashes.length) return new Map();
  const calls = hashes.map((hash) => ({ method: 'eth_getTransactionReceipt', params: [hash] }));
  const results = await batch(chain, calls);
  const receipts = new Map();
  hashes.forEach((hash, index) => {
    const result = results[index];
    if (!result) {
      receipts.set(hash, null);
      return;
    }
    receipts.set(hash, {
      status: Number(BigInt(result.status)),
      block: Number(BigInt(result.blockNumber)),
      gasUsed: Number(BigInt(result.gasUsed)),
      from: result.from,
      to: result.to,
      logs: result.logs?.length || 0,
    });
  });
  return receipts;
}

export function format6(value) {
  const raw = typeof value === 'bigint' ? value : BigInt(value);
  const negative = raw < 0n;
  const abs = negative ? -raw : raw;
  const whole = abs / 10n ** 6n;
  const fraction = (abs % 10n ** 6n).toString().padStart(6, '0');
  return `${negative ? '−' : ''}${whole.toLocaleString('en-US')}.${fraction}`;
}

export function formatSigned6(value) {
  const raw = typeof value === 'bigint' ? value : BigInt(value);
  if (raw === 0n) return '0.000000';
  return `${raw > 0n ? '+' : '−'}${format6(raw).replace('−', '')}`;
}

export function formatPriceE6(value) {
  const raw = typeof value === 'bigint' ? value : BigInt(value);
  return (Number(raw) / 1e6).toFixed(6);
}

export const topics = TOPIC;
export const selectors = SELECTOR;
export const zeroAddress = ZERO_ADDRESS;
