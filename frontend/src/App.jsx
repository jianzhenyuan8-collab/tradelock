import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BrowserProvider,
  Contract,
  JsonRpcProvider,
  formatUnits,
  parseUnits,
} from 'ethers';
import { callbackAbi, erc20Abi, pairAbi, reactiveAbi, riskAbi, vaultAbi } from './abi';
import { config, fmtPrice, fmtToken, fmtUsdc, rpcUrl, short } from './config';

const ZERO = '0x0000000000000000000000000000000000000000';
const TRADE = config.tradeUsdc;
const DAY_LIMIT = config.dailyOpens;
const LOSS_BUDGET = config.dailyLossBudget;
const PLANNED_STOP = config.plannedStop;

function asBig(value) {
  return value ?? 0n;
}

function pnlClass(value) {
  if (value > 0n) return 'positive';
  if (value < 0n) return 'negative';
  return 'neutral';
}

export default function App() {
  const [account, setAccount] = useState(null);
  const [signer, setSigner] = useState(null);
  const [walletChain, setWalletChain] = useState(null);
  const [data, setData] = useState(null);
  const [positions, setPositions] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [callbackLogs, setCallbackLogs] = useState([]);
  const [callbackLogError, setCallbackLogError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [depositAmount, setDepositAmount] = useState('100');
  const [withdrawAmount, setWithdrawAmount] = useState('');

  const provider = useMemo(
    () => new JsonRpcProvider(rpcUrl(config.sepoliaRpc), config.chainId, { staticNetwork: true }),
    []
  );
  const lasnaProvider = useMemo(
    () => new JsonRpcProvider(rpcUrl(config.lasnaRpc), null, { staticNetwork: false }),
    []
  );

  const connect = async () => {
    if (!window.ethereum) {
      setError('No browser wallet detected. Install MetaMask or a compatible wallet.');
      return;
    }
    try {
      setBusy('connect');
      setError('');
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const browser = new BrowserProvider(window.ethereum);
      const network = await browser.getNetwork();
      if (Number(network.chainId) !== config.chainId) {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: `0x${config.chainId.toString(16)}` }],
          });
        } catch (switchError) {
          if (switchError?.code === 4902) {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [
                {
                  chainId: `0x${config.chainId.toString(16)}`,
                  chainName: 'Sepolia',
                  nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
                  rpcUrls: ['https://ethereum-sepolia-rpc.publicnode.com'],
                  blockExplorerUrls: ['https://sepolia.etherscan.io'],
                },
              ],
            });
          } else {
            throw switchError;
          }
        }
      }
      setAccount(accounts[0]);
      setSigner(await browser.getSigner());
      setWalletChain(config.chainId);
    } catch (err) {
      setError(err?.shortMessage || err?.message || 'Wallet connection failed');
    } finally {
      setBusy('');
    }
  };

  const load = useCallback(async () => {
    if (!config.vault || !config.risk) {
      setError('Frontend is missing contract addresses. Check .env.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const vault = new Contract(config.vault, vaultAbi, provider);
      const risk = new Contract(config.risk, riskAbi, provider);
      const usdc = new Contract(config.usdc, erc20Abi, provider);
      const meme = new Contract(config.meme, erc20Abi, provider);
      const pair = new Contract(config.pair, pairAbi, provider);

      const [owner, freeUsdc, nextPositionId, activeCount, spotPriceE6, usdcSymbol, memeSymbol, reserves] =
        await Promise.all([
          vault.owner(),
          vault.freeUsdc(),
          vault.nextPositionId(),
          vault.activeCount(),
          vault.spotPriceE6(),
          usdc.symbol(),
          meme.symbol(),
          pair.getReserves(),
        ]);

      const [locked, opensToday, lossToday, consecutiveLosses, day, walletUsdc] = await Promise.all([
        risk.locked(),
        risk.opensToday(),
        risk.lossToday(),
        risk.consecutiveLosses(),
        risk.day(),
        account ? usdc.balanceOf(account) : Promise.resolve(null),
      ]);

      // RiskManager stores opensToday/lossToday until _rollDay() runs on the
      // next open/exit. On a new UTC day the contract would reset them, but
      // this UI must preview that reset instead of blocking the open forever.
      const currentUtcDay = Math.floor(Date.now() / 1000 / 86_400);
      const dayRolled = Number(day) !== currentUtcDay;
      const effectiveOpensToday = dayRolled ? 0n : opensToday;
      const effectiveLossToday = dayRolled ? 0n : lossToday;
      const effectiveConsecutiveLosses = dayRolled && !locked ? 0n : consecutiveLosses;

      // Older deployments have a permanent bool lock and no cooldown getters.
      // Keep the wallet UI usable against them, but show the legacy state honestly.
      let cooldown = null;
      let lockUntil = null;
      try {
        const [cooldownValue, lockUntilValue] = await Promise.all([risk.cooldown(), risk.lockUntil()]);
        cooldown = cooldownValue;
        lockUntil = lockUntilValue;
      } catch {
        cooldown = null;
        lockUntil = null;
      }

      const next = Number(nextPositionId);
      const ids = Array.from({ length: Math.max(0, next - 1) }, (_, index) => index + 1);
      const positionResults = await Promise.all(
        ids.map(async (id) => {
          const position = await vault.positions(id);
          if (!position.active) {
            return {
              id,
              active: false,
              remaining: position.remaining,
              cost: position.costRemaining,
              realized: position.realizedPnl,
              value: 0n,
              unrealized: 0n,
              stop: false,
              take: false,
              watch: null,
              watchError: '',
            };
          }
          const threshold = await vault.thresholdReached(id);
          let watch = null;
          let watchError = '';
          if (config.reactive) {
            try {
              const reactive = new Contract(config.reactive, reactiveAbi, lasnaProvider);
              const slot = await reactive.slotPlusOne(id);
              watch = slot > 0n ? Number(slot) : 0;
            } catch (err) {
              watchError = err?.shortMessage || err?.message || 'Lasna read failed';
            }
          }
          const value = (position.remaining * spotPriceE6) / 10n ** 18n;
          return {
            id,
            active: true,
            remaining: position.remaining,
            cost: position.costRemaining,
            realized: position.realizedPnl,
            value,
            unrealized: value - position.costRemaining,
            stop: threshold.stop,
            take: threshold.take,
            watch,
            watchError,
          };
        })
      );
      const nextPositions = positionResults
        .filter(Boolean)
        .sort((a, b) => (b.active === a.active ? b.id - a.id : b.active ? 1 : -1));

      setPositions(nextPositions);
      setLastUpdated(new Date());
      setData({
        owner,
        freeUsdc,
        nextPositionId,
        activeCount,
        spotPriceE6,
        usdcSymbol,
        memeSymbol,
        reserves,
        locked,
        opensToday,
        lossToday,
        consecutiveLosses,
        day,
        walletUsdc,
        cooldown,
        lockUntil,
        dayRolled,
        effectiveOpensToday,
        effectiveLossToday,
        effectiveConsecutiveLosses,
      });

      // Callback status is evidence, not decoration. If the public RPC cannot
      // scan the range, the UI says so instead of inventing an event.
      if (config.callback && config.callback !== ZERO) {
        try {
          const callback = new Contract(config.callback, callbackAbi, provider);
          const logs = await provider.getLogs({
            address: config.callback,
            fromBlock: config.fromBlock,
            toBlock: 'latest',
          });
          const parsed = logs
            .map((log) => {
              try {
                const event = callback.interface.parseLog(log);
                return {
                  name: event.name,
                  positionId: event.args.positionId?.toString(),
                  priceE6: event.args.livePriceE6?.toString(),
                  remaining: event.args.remaining?.toString(),
                  blockNumber: log.blockNumber,
                  transactionHash: log.transactionHash,
                };
              } catch {
                return null;
              }
            })
            .filter(Boolean)
            .sort((a, b) => b.blockNumber - a.blockNumber)
            .slice(0, 10);
          setCallbackLogs(parsed);
          setCallbackLogError('');
        } catch (err) {
          setCallbackLogs([]);
          setCallbackLogError(err?.shortMessage || err?.message || 'callback log scan failed');
        }
      }
    } catch (err) {
      setError(err?.shortMessage || err?.message || 'On-chain read failed');
    } finally {
      setLoading(false);
    }
  }, [account, lasnaProvider, provider]);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, 8_000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!window.ethereum) return undefined;
    const onAccounts = (accounts) => {
      setAccount(accounts[0] || null);
      setSigner(null);
    };
    const onChain = (chainId) => setWalletChain(Number(chainId));
    window.ethereum.on?.('accountsChanged', onAccounts);
    window.ethereum.on?.('chainChanged', onChain);
    return () => {
      window.ethereum.removeListener?.('accountsChanged', onAccounts);
      window.ethereum.removeListener?.('chainChanged', onChain);
    };
  }, []);

  const isOwner = Boolean(account && data?.owner && account.toLowerCase() === data.owner.toLowerCase());
  const noData = !data;
  const todayOpens = data?.effectiveOpensToday ?? data?.opensToday;
  const todayLoss = data?.effectiveLossToday ?? data?.lossToday;
  const canOpen =
    isOwner &&
    Boolean(data) &&
    !data.locked &&
    todayOpens < DAY_LIMIT &&
    todayLoss + PLANNED_STOP <= LOSS_BUDGET &&
    data.freeUsdc >= TRADE;

  const reasonForDisabledOpen = () => {
    if (!account) return 'Connect your wallet to open a position';
    if (!isOwner) return 'This wallet is not the Vault owner';
    if (!data) return 'Waiting for on-chain state';
    if (data.locked) return 'RiskManager cooldown: new opens are paused';
    if (todayOpens >= DAY_LIMIT) return 'Daily open limit reached';
    if (todayLoss + PLANNED_STOP > LOSS_BUDGET) return 'Daily loss budget exhausted';
    if (data.freeUsdc < TRADE) return 'Not enough free USDC in the Vault';
    return '';
  };

  const run = async (label, action) => {
    if (!signer) {
      setError('Connect your wallet first');
      return;
    }
    setBusy(label);
    setError('');
    setNotice('');
    try {
      const tx = await action();
      setNotice(`${label} submitted: ${tx.hash.slice(0, 12)}…`);
      await tx.wait();
      setNotice(`${label} confirmed`);
      await load();
    } catch (err) {
      setError(err?.shortMessage || err?.message || `${label} failed`);
    } finally {
      setBusy('');
    }
  };

  const deposit = () => {
    if (!isOwner) return;
    const amount = parseUnits(depositAmount || '0', 6);
    if (amount <= 0n) return;
    run('Deposit', async () => {
      const usdc = new Contract(config.usdc, erc20Abi, signer);
      const vault = new Contract(config.vault, vaultAbi, signer);
      const approve = await usdc.approve(config.vault, amount);
      await approve.wait();
      return vault.deposit(amount);
    });
  };

  const withdraw = () => {
    if (!isOwner) return;
    const amount = parseUnits(withdrawAmount || '0', 6);
    if (amount <= 0n) return;
    run('Withdraw', async () => {
      const vault = new Contract(config.vault, vaultAbi, signer);
      return vault.withdraw(amount);
    });
  };

  const open = () => {
    if (!canOpen) return;
    run('Open position', async () => {
      const vaultRead = new Contract(config.vault, vaultAbi, provider);
      const quote = await vaultRead.quoteBuy(TRADE);
      const minOut = (quote * 99n) / 100n;
      const vault = new Contract(config.vault, vaultAbi, signer);
      return vault.openPosition(minOut);
    });
  };

  const close = (id, remaining) => {
    if (!isOwner) return;
    run(`Close #${id}`, async () => {
      const vaultRead = new Contract(config.vault, vaultAbi, provider);
      const quote = await vaultRead.quoteSell(remaining);
      const minOut = (quote * 97n) / 100n;
      const vault = new Contract(config.vault, vaultAbi, signer);
      return vault.closePosition(id, minOut);
    });
  };

  const inKind = (id) => {
    if (!isOwner) return;
    run(`In-kind #${id}`, async () => {
      const vault = new Contract(config.vault, vaultAbi, signer);
      return vault.withdrawPositionInKind(id);
    });
  };

  const remainingOpen = data ? Number(DAY_LIMIT - todayOpens) : null;
  const cooldownRemaining = data?.lockUntil
    ? Math.max(0, Number(data.lockUntil) - Math.floor(Date.now() / 1000))
    : null;
  const cooldownActive = Boolean(data?.locked && cooldownRemaining > 0);
  const status = cooldownActive ? 'COOLDOWN' : data?.locked ? 'LOCKED' : data ? 'ARMED' : 'SYNCING';
  const formatRemaining = (seconds) => {
    if (!seconds || seconds <= 0) return '0m';
    const h = Math.floor(seconds / 3600);
    const m = Math.ceil((seconds % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };
  const callbackFor = (id) => callbackLogs.find((log) => log.positionId === String(id));

  const statusLabel = !data
    ? 'Reading on-chain state…'
    : cooldownActive
      ? `Cooldown: ${formatRemaining(cooldownRemaining)} remaining. Existing positions can still exit.`
      : data.locked
        ? 'Legacy deployment is permanently locked; the new deployment uses a cooldown.'
        : data.dayRolled
          ? 'New UTC day: the next open resets daily opens and loss budget.'
          : 'Rules active: 3 opens/day, 2-loss cooldown, 5 USDC budget.';

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden="true">TL</span>
          <div>
            <strong>TradeLock</strong>
            <small>PLAN-ENFORCED TESTNET</small>
          </div>
        </div>
        <div className="top-actions">
          <a className="showcase-link" href="/scroll/v4-en/">Showcase ↗</a>
          <span className={`network ${walletChain === config.chainId ? 'ok' : ''}`}>
            Sepolia · {config.chainId}
          </span>
          {account ? (
            <span className="wallet">{short(account)}</span>
          ) : (
            <button className="button button--dark" onClick={connect} disabled={busy === 'connect'}>
              {busy === 'connect' ? 'Connecting…' : 'Connect wallet'}
            </button>
          )}
        </div>
      </header>

      <main className="page">
        <section className="hero">
          <span className="hero-orb" aria-hidden="true" />
          <div>
            <span className="eyebrow">ACCOUNT / PLAN / POSITIONS</span>
            <h1>Your plan, <em>enforced on-chain.</em></h1>
            <p className="lede">
              Funds sit in a controlled Vault. Every open goes through RiskManager; when locked, new opens fail while existing positions and exits stay open.
            </p>
          </div>
          <div className={`status-card ${data?.locked ? 'locked' : data ? 'armed' : ''}`}>
            <div className="status-top">
              <span className="status-dot" />
              <span>{status}</span>
              <span className="status-chain">SEPOLIA</span>
            </div>
            <strong>{statusLabel}</strong>
            <div className="status-meta">
              <span>Vault {short(config.vault)}</span>
              <span>{data ? `${data.activeCount.toString()} active` : '—'}</span>
            </div>
          </div>
        </section>

        {error && (
          <div className="banner banner--error" role="alert">
            {error}
          </div>
        )}
        {notice && <div className="banner banner--notice">{notice}</div>}
        {loading && !data && <div className="banner">Reading on-chain state…</div>}

        <section className="grid">
          <article className="card account-card">
            <div className="card-head">
              <div>
                <span className="eyebrow">A. ACCOUNT</span>
                <h2>Account & Vault</h2>
              </div>
              <span className={`chip ${isOwner ? 'chip--ok' : ''}`}>
                {isOwner ? 'OWNER' : account ? 'READ ONLY' : 'NOT CONNECTED'}
              </span>
            </div>

            <div className="rows">
              <div className="row"><span>Vault</span><code>{short(config.vault, 8, 6)}</code></div>
              <div className="row"><span>Owner</span><code>{data ? short(data.owner, 8, 6) : '—'}</code></div>
              <div className="row"><span>Vault available USDC</span><b>{fmtUsdc(data?.freeUsdc)}</b></div>
              <div className="row"><span>Wallet USDC</span><b>{fmtUsdc(data?.walletUsdc)}</b></div>
            </div>

            <div className="field-row">
              <label>
                <span>Deposit tUSDC</span>
                <input
                  inputMode="decimal"
                  value={depositAmount}
                  onChange={(event) => setDepositAmount(event.target.value)}
                  disabled={!isOwner || Boolean(busy)}
                />
              </label>
              <button className="button" onClick={deposit} disabled={!isOwner || Boolean(busy)}>
                {busy === 'Deposit' ? 'Submitting…' : 'Deposit'}
              </button>
            </div>
            <div className="field-row">
              <label>
                <span>Withdraw free tUSDC</span>
                <input
                  inputMode="decimal"
                  value={withdrawAmount}
                  onChange={(event) => setWithdrawAmount(event.target.value)}
                  placeholder={data ? formatUnits(data.freeUsdc, 6) : '0'}
                  disabled={!isOwner || Boolean(busy)}
                />
              </label>
              <button className="button" onClick={withdraw} disabled={!isOwner || Boolean(busy)}>
                {busy === 'Withdraw' ? 'Submitting…' : 'Withdraw'}
              </button>
            </div>
            {!account && <p className="hint">Connect a wallet to write. This page still reads directly from the chain.</p>}
            {account && !isOwner && <p className="hint">This wallet is not the Vault owner. All writes are disabled.</p>}
          </article>

          <article className="card plan-card">
            <div className="card-head">
              <div>
                <span className="eyebrow">B. TRADE PLAN</span>
                <h2>Trade plan</h2>
              </div>
              <span className={`chip ${data?.locked ? 'chip--danger' : data ? 'chip--ok' : ''}`}>
                {cooldownActive ? 'COOLDOWN' : data?.locked ? 'LOCKED' : data ? 'ACTIVE' : 'SYNCING'}
              </span>
            </div>

            <div className="plan-facts">
              <div><span>Single entry</span><b>{fmtUsdc(TRADE, 0)} tUSDC</b></div>
              <div><span>Stop / Take</span><b>90% / 150%</b></div>
              <div><span>Daily opens</span><b>{data ? `${todayOpens.toString()} / ${DAY_LIMIT.toString()}` : '—'}</b></div>
              <div><span>Loss budget</span><b>{data ? `${fmtUsdc(todayLoss, 2)} / ${fmtUsdc(LOSS_BUDGET, 0)}` : '—'}</b></div>
              <div><span>Cooldown</span><b>{data?.cooldown ? formatRemaining(Number(data.cooldown)) : data ? 'legacy' : '—'}</b></div>
            </div>

            {data?.dayRolled && (
              <p className="plan-reset">
                A new UTC day has started. The first open runs _rollDay and resets today's open count and loss budget; realized losses from yesterday stay in position history.
              </p>
            )}

            <div className="plan-token">
              <div>
                <span className="eyebrow">FIXED TEST PAIR</span>
                <strong>{data ? `${data.memeSymbol} / ${data.usdcSymbol}` : 'tMEME / tUSDC'}</strong>
              </div>
              <span className="tiny">not Uniswap · test pool</span>
            </div>

            <button className="button button--primary button--wide" onClick={open} disabled={!canOpen || Boolean(busy)}>
              {busy === 'Open position' ? 'Submitting…' : 'Open 20 tUSDC position'}
            </button>
            {!canOpen && <p className="hint">{reasonForDisabledOpen()}</p>}
            {canOpen && data?.dayRolled && (
              <p className="hint">
                New UTC day: this open runs RiskManager._rollDay() before checking the reset counts and budget.
              </p>
            )}
            {canOpen && !data?.dayRolled && (
              <p className="hint">
                Calls <code>Vault.openPosition(minMemeOut)</code>; minMemeOut is 99% of the current quote.
              </p>
            )}
            <div className="risk-line">
              <span className={data?.locked ? 'dot dot--danger' : 'dot dot--ok'} />
              <span>
                {cooldownActive
                  ? `Cooldown: ${formatRemaining(cooldownRemaining)} remaining; exits stay available.`
                  : data?.locked
                    ? 'Legacy deployment: permanent lock; the new cooldown contract requires a fresh deployment.'
                    : 'If two closed positions lose, new opens pause for the configured cooldown.'}
              </span>
            </div>
          </article>
        </section>

        <section className="card monitor-card">
          <div className="card-head">
            <div>
              <span className="eyebrow">C. POSITION MONITOR</span>
              <h2>Position monitor</h2>
            </div>
            <div className="monitor-meta">
              <span>spot {data ? fmtPrice(data.spotPriceE6) : '—'} USDC/tMEME</span>
              <span>
                {data
                  ? `${data.activeCount.toString()} active · ${positions.length} total`
                  : '—'}
              </span>
              <button className="monitor-refresh" type="button" onClick={load} disabled={loading}>
                {loading ? 'Refreshing…' : 'Refresh'}
              </button>
              <span className="monitor-updated">
                {lastUpdated
                  ? `Updated ${lastUpdated.toLocaleTimeString('en-US', { hour12: false })}`
                  : '—'}
              </span>
            </div>
          </div>

          <div className="risk-strip">
            <div><span>Locked</span><b>{data ? String(data.locked) : '—'}</b></div>
            <div>
              <span>Cooldown</span>
              <b>
                {cooldownActive
                  ? formatRemaining(cooldownRemaining)
                  : data?.cooldown
                    ? `Setting ${formatRemaining(Number(data.cooldown))}`
                    : data
                      ? 'legacy'
                      : '—'}
              </b>
            </div>
            <div><span>Consecutive losses</span><b>{data ? (data.effectiveConsecutiveLosses ?? data.consecutiveLosses).toString() : '—'}</b></div>
            <div><span>Opens left today</span><b>{remainingOpen === null ? '—' : Math.max(0, remainingOpen)}</b></div>
            <div><span>Vault free</span><b>{fmtUsdc(data?.freeUsdc, 2)}</b></div>
            <div><span>Reactive</span><b>{config.reactive ? short(config.reactive) : '—'}</b></div>
          </div>

          {positions.length === 0 ? (
            <div className="empty">
              <b>No positions yet</b>
              <span>Opened positions appear here. Closed positions stay in history and refresh from chain every 8 seconds.</span>
            </div>
          ) : (
            <div className="positions">
              {positions.map((position) => {
                const entryPrice = position.remaining > 0n
                  ? (position.cost * 10n ** 18n) / position.remaining
                  : 0n;
                const callback = callbackFor(position.id);
                return (
                  <article
                    className={`position ${position.active ? '' : 'is-closed'} ${position.take ? 'is-take' : position.stop ? 'is-stop' : ''}`}
                    key={position.id}
                  >
                    <div className="position-head">
                      <div>
                        <span className="eyebrow">POSITION #{String(position.id).padStart(2, '0')}</span>
                        <strong>
                          {position.active ? `${fmtToken(position.remaining)} tMEME` : 'Closed'}
                        </strong>
                      </div>
                      <span className="chip">
                        {position.active
                          ? position.take
                            ? 'TAKE'
                            : position.stop
                              ? 'STOP'
                              : 'OPEN'
                          : 'CLOSED'}
                      </span>
                    </div>
                    <div className="position-grid">
                      <div><span>Cost</span><b>{position.active ? fmtUsdc(position.cost) : '—'}</b></div>
                      <div><span>Current value</span><b>{position.active ? fmtUsdc(position.value) : '—'}</b></div>
                      <div><span>Entry</span><b>{position.active ? fmtPrice(entryPrice) : '—'}</b></div>
                      <div><span>Current</span><b>{fmtPrice(data.spotPriceE6)}</b></div>
                      <div>
                        <span>{position.active ? 'Unrealized' : 'Realized'}</span>
                        <b className={pnlClass(position.active ? position.unrealized : position.realized)}>
                          {fmtUsdc(position.active ? position.unrealized : position.realized)}
                        </b>
                      </div>
                      <div>
                        <span>Stop / take</span>
                        <b>
                          {position.active
                            ? `${fmtUsdc((position.cost * 9000n) / 10000n, 2)} / ${fmtUsdc((position.cost * 15000n) / 10000n, 2)}`
                            : '—'}
                        </b>
                      </div>
                    </div>
                    <div className="position-foot">
                      <span className="watch">
                        <i className={position.active && position.watch > 0 ? 'dot dot--ok' : 'dot'} />
                        {position.active
                          ? position.watch > 0
                            ? `Reactive watch slot ${position.watch}`
                            : position.watchError
                              ? 'Lasna read unavailable'
                              : 'No reactive watch'
                          : 'Watch removed after close'}
                      </span>
                      <span className="callback">
                        {callback
                          ? `Callback ${callback.name} @ ${callback.blockNumber}`
                          : callbackLogError
                            ? 'Callback log unavailable'
                            : 'No callback event found'}
                      </span>
                    </div>
                    {position.active ? (
                      <div className="position-actions">
                        <button
                          className="button button--dark"
                          onClick={() => close(position.id, position.remaining)}
                          disabled={!isOwner || Boolean(busy)}
                        >
                          {busy === `Close #${position.id}` ? 'Submitting…' : 'Close at market'}
                        </button>
                        <button
                          className="button button--ghost"
                          onClick={() => inKind(position.id)}
                          disabled={!isOwner || Boolean(busy)}
                        >
                          Emergency in-kind
                        </button>
                      </div>
                    ) : (
                      <div className="position-settled">
                        Settled on-chain · realized {fmtUsdc(position.realized)}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          <div className="events">
            <div className="events-head">
              <span className="eyebrow">CALLBACK EVIDENCE</span>
              <span>{callbackLogError ? 'RPC range unavailable' : `${callbackLogs.length} recent event(s)`}</span>
            </div>
            {callbackLogs.length === 0 ? (
              <p className="hint">
                {callbackLogError
                  ? `Cannot read callback logs: ${callbackLogError}`
                  : 'No callback events found for this deployment.'}
              </p>
            ) : (
              <ul>
                {callbackLogs.slice(0, 5).map((log) => (
                  <li key={`${log.transactionHash}-${log.name}-${log.positionId}`}>
                    <b>{log.name}</b>
                    <span>#{log.positionId}</span>
                    <code>{short(log.transactionHash, 8, 6)}</code>
                    <span>block {log.blockNumber}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <footer className="footer">
          <div>
            <strong>Testnet only.</strong> tUSDC / tMEME have no value. The test pool is rebalanced by an admin and is not Uniswap.
          </div>
          <div>
            This only constrains funds and entries inside the Vault, not the user's other wallets. Price is spot, not a production oracle.
          </div>
          <div className="footer-brand">TradeLock · powered by TradeGuard contracts</div>
        </footer>
      </main>
    </div>
  );
}
