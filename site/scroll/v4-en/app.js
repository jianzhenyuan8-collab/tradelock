import {
  readLive,
  readReceipts,
  format6,
  formatSigned6,
} from '../../chain.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const el = {
  orb: $('#orb'),
  orbVideo: $('#bg-video'),
  orbBadge: $('#orb-badge span'),
  topLive: $('#toplive'),
  hudNum: $('#hud-num'),
  hudTitle: $('#hud-title'),
  hudBar: $('#hud-bar'),
  homeStatus: $('#home-status'),
  homeReason: $('#home-reason'),
  homeLive: $('#home-live'),
  homeOpens: $('#home-opens'),
  homeStreak: $('#home-streak'),
  homeStreakNote: $('#home-streak-note'),
  homeLoss: $('#home-loss'),
  homeVault: $('#home-vault'),
  homeOpenBar: $('#home-open-bar'),
  homeStreakBar: $('#home-streak-bar'),
  homeLossBar: $('#home-loss-bar'),
  homeReceipts: $('#home-receipts'),
  homeMatch: $('#home-match'),
  gateFootNote: $('.gate__foot-note'),
  homeRuleBars: $$('.gate__rules .ruleline > b'),
  positionActive: $('#position-active'),
  positionTabs: $$('.position-tab'),
  chart: $('#position-chart'),
  chartCaption: $('#chart-caption'),
  chartBlock: $('#chart-block'),
  posPnl: $('#pos-pnl'),
  posEntry: $('#pos-entry'),
  posExit: $('#pos-exit'),
  posReturn: $('#pos-return'),
  posSize: $('#pos-size'),
  posBands: $('#pos-bands'),
  posReason: $('#pos-reason'),
  posBlock: $('#pos-block'),
  posTx: $('#pos-tx'),
  relayStage: $('.relay-stage'),
  relayKicker: $('#relay-kicker'),
  relayTitle: $('#relay-title'),
  relayDesc: $('#relay-desc'),
  relaySource: $('#relay-source'),
  relayPnl: $('#relay-pnl'),
  relayStatus: $('#relay-status'),
  relayTx: $('#relay-tx'),
  relayCounter: $('#relay-counter'),
  relayPlay: $('#relay-play'),
  relayBeats: $$('[data-relay]'),
  relayStages: $$('.v3-stage'),
  routeNodes: $$('.route-node'),
  routeLinks: $$('.route-link'),
  routePool: $('#route-pool'),
  routeReactive: $('#route-reactive'),
  routeCallback: $('#route-callback'),
  routeVaultName: $('#route-vault-name'),
  routeVault: $('#route-vault'),
  evTotal: $('#ev-total'),
  evVerified: $('#ev-verified'),
  evRevert: $('#ev-revert'),
  evState: $('#ev-state'),
  evRpc: $('#ev-rpc'),
  ledgerBody: $('#ledger-body'),
  ledgerNote: $('#ledger-note'),
  ledgerFilters: $$('[data-filter]'),
  verifyLive: $('#verify-live'),
  verifyState: $('#verify-state'),
  verifyBlocks: $('#verify-blocks'),
  verifyCode: $('#verify-code'),
  copyCommand: $('#copy-command'),
  toast: $('#toast'),
};

const TX_LABELS = {
  'open-1': 'Open',
  'watch-1': 'Lasna watching',
  'tp-source': 'Pool price update',
  'tp-lasna': 'Cross-chain callback request',
  'tp-callback': 'Callback exit',
  'price-7k': 'Pool price update',
  'open-2': 'Open',
  'watch-2': 'Lasna watching',
  'price-10k': 'Pool price update',
  'open-3': 'Open',
  'watch-3': 'Lasna watching',
  'open-4': 'Open',
  'watch-4': 'Lasna watching',
  'price-9k': 'Pool price update',
  'loss-lasna': 'Cross-chain callback request',
  'loss-cb3': 'Callback stop-out',
  'loss-cb4': 'Loss-streak lock',
  'failed-open': 'Open rejected',
  'close-2': 'Manual close',
  'withdraw': 'Withdraw',
};

const POSITIONS = [
  {
    id: 1,
    entry: 0.1005,
    exit: 0.159366,
    tp: 0.15075,
    sl: 0.09045,
    pnl: 11.682129,
    type: 'Take-profit',
    label: 'Take-profit +50%',
    reason: '+50% take-profit',
    block: 12225674,
    openBlock: 12225665,
    txId: 'tp-callback',
  },
  {
    id: 2,
    entry: 0.07041,
    exit: 0.088787,
    tp: 0.105615,
    sl: 0.063369,
    pnl: 5.21552,
    type: 'Manual',
    label: 'Manual close after lock',
    reason: 'Manual close after lock',
    block: 12228818,
    openBlock: 12228068,
    txId: 'close-2',
  },
  {
    id: 3,
    entry: 0.1005,
    exit: 0.089643,
    tp: 0.15075,
    sl: 0.09045,
    pnl: -2.178803,
    type: 'Stop-loss',
    label: '−10% stop-loss',
    reason: '−10% stop-loss',
    block: 12228160,
    openBlock: 12228106,
    txId: 'loss-cb3',
  },
  {
    id: 4,
    entry: 0.100902,
    exit: 0.08929,
    tp: 0.151353,
    sl: 0.090812,
    pnl: -2.319821,
    type: 'Stop-loss',
    label: '−10% stop-loss',
    reason: '−10% stop-loss',
    block: 12228160,
    openBlock: 12228123,
    txId: 'loss-cb4',
  },
];

const RELAY = [
  {
    label: 'Take-profit',
    kicker: '01 / Position 1 · +50%',
    title: 'Position 1: +50% take-profit',
    desc: 'Pool price 0.160000 → Lasna watches → Sepolia callback rechecks → position 1 closes +11.682129.',
    source: '0.160000',
    result: '+11.682129',
    status: 'Closed',
    tone: 'good',
    txId: 'tp-callback',
    nodes: [
      { key: 'pool', text: '0.160000', state: 'on' },
      { key: 'reactive', text: 'Watching', state: 'on' },
      { key: 'callback', text: 'Closed', state: 'on' },
      { key: 'vault', name: 'Vault exit', text: '+11.682129', state: 'good' },
    ],
    links: [true, true, true],
  },
  {
    label: 'Two losses',
    kicker: '02 / Positions 3+4 · −10%',
    title: 'Positions 3/4: −10% stop-loss',
    desc: 'Pool price 0.090000 → two positions hit stop-loss; two consecutive losses (2/2) trigger the lock.',
    source: '0.090000',
    result: '−4.498624',
    status: 'Locked',
    tone: 'warn',
    txId: 'loss-cb4',
    nodes: [
      { key: 'pool', text: '0.090000', state: 'on' },
      { key: 'reactive', text: '2 positions', state: 'on' },
      { key: 'callback', text: '2 exits', state: 'on' },
      { key: 'vault', name: 'Risk lock', text: 'Locked', state: 'bad' },
    ],
    links: [true, true, true],
  },
  {
    label: 'Lock',
    kicker: '03 / Risk lock',
    title: 'Risk rules locked',
    desc: 'The lock only blocks new entries; existing positions can still be closed manually and are never force-liquidated.',
    source: '—',
    result: 'Locked',
    status: 'Locked',
    tone: 'warn',
    txId: 'loss-cb4',
    nodes: [
      { key: 'pool', text: '—', state: 'off' },
      { key: 'reactive', text: 'Holding', state: 'on' },
      { key: 'callback', text: 'Locked', state: 'on' },
      { key: 'vault', name: 'Risk lock', text: 'Locked', state: 'bad' },
    ],
    links: [false, true, true],
  },
  {
    label: 'Rejected',
    kicker: '04 / Third open',
    title: 'Third open: status 0',
    desc: 'The third open was rejected on-chain: validateOpen failed, LossStreakLock(), gas 48,925.',
    source: '—',
    result: 'Status 0',
    status: 'Rejected',
    tone: 'bad',
    txId: 'failed-open',
    nodes: [
      { key: 'pool', text: '—', state: 'off' },
      { key: 'reactive', text: '—', state: 'off' },
      { key: 'callback', text: 'Rejected', state: 'bad' },
      { key: 'vault', name: 'Risk lock', text: 'Status 0', state: 'bad' },
    ],
    links: [false, true, true],
  },
  {
    label: 'Exit',
    kicker: '05 / Position 2 · exit',
    title: 'Position 2 closes; Vault withdraws',
    desc: 'Position 2 closes +5.215520; Vault withdraws 112.399025.',
    source: '0.088787',
    result: '+5.215520',
    status: 'Withdrawn',
    tone: 'good',
    txId: 'withdraw',
    nodes: [
      { key: 'pool', text: '0.088787', state: 'on' },
      { key: 'reactive', text: '—', state: 'off' },
      { key: 'callback', text: 'Closed', state: 'on' },
      { key: 'vault', name: 'Vault', text: 'Withdrawn', state: 'good' },
    ],
    links: [false, true, true],
  },
];

const RELAY_STAGES = [
  { stage: 3, states: ['done', 'done', 'done', 'active'] },
  { stage: 3, states: ['done', 'done', 'done', 'warn'] },
  { stage: 3, states: ['future', 'future', 'future', 'warn'] },
  { stage: 2, states: ['done', 'done', 'error', 'future'] },
  { stage: 3, states: ['done', 'future', 'done', 'active'] },
];

const state = {
  data: null,
  live: null,
  match: null,
  mode: 'snapshot',
  chapter: 'home',
  position: 2,
  filter: 'all',
  receipts: new Map(),
  receiptState: 'loading',
  relayIndex: 0,
  relayTimer: null,
  relayPlayed: false,
  scrollRaf: 0,
  liveToastShown: false,
};

const pad = (n) => String(n).padStart(2, '0');
const price6 = (value) => Number(value).toFixed(6);
const pnl6 = (value) => formatSigned6(BigInt(Math.round(Number(value) * 1e6)));
const pnlPercent = (pnl) => `${pnl >= 0 ? '+' : ''}${((Number(pnl) / 20) * 100).toFixed(2)}%`;
const loss4 = (value) => `$${(Number(value) / 1e6).toFixed(4)}`;
const shortHash = (hash) => `${hash.slice(0, 8)}…${hash.slice(-4)}`;
const esc = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

function txById(id) {
  return state.data?.transactions.find((tx) => tx.id === id) || null;
}

function explorer(chain, hash) {
  const base = state.data?.chains?.[chain]?.explorer || 'https://sepolia.etherscan.io';
  return `${base}/tx/${hash}`;
}

function setText(node, text) {
  if (node) node.textContent = text;
}

function setLivePill(node, text, isSnapshot) {
  if (!node) return;
  node.classList.toggle('is-snapshot', isSnapshot);
  const label = node.querySelector('span');
  if (label) label.textContent = text;
  else node.textContent = text;
}

function setOrb(tone, label) {
  if (!el.orb) return;
  el.orb.dataset.tone = tone;
  if (el.orbBadge) el.orbBadge.textContent = label;
}

function pulseOrb() {
  if (!el.orb) return;
  el.orb.classList.remove('is-pulsing');
  void el.orb.offsetWidth;
  el.orb.classList.add('is-pulsing');
  setTimeout(() => el.orb.classList.remove('is-pulsing'), 1000);
}

let toastTimer = 0;
function toast(message, tone = '') {
  if (!el.toast) return;
  el.toast.textContent = message;
  el.toast.className = `toast is-visible${tone ? ` is-${tone}` : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.className = 'toast';
  }, 3000);
}

/* --------------------------------------------------------------------------
   Live RiskManager / Vault state
   -------------------------------------------------------------------------- */

function liveSnapshot() {
  const live = state.live;
  if (!live) return null;
  const risk = live.sepolia.risk;
  const vault = live.sepolia.vault;
  return {
    locked: risk.locked,
    opens: risk.opensToday,
    streak: risk.consecutiveLosses,
    loss: Number(risk.lossToday),
    realized: Number(vault.realized),
    vaultFree: Number(vault.freeUsdc),
    activeCount: vault.activeCount,
    day: risk.day,
    spot: Number(vault.spotPriceE6) / 1e6,
    priceBlock: live.sepolia.block,
    block: live.sepolia.block,
    lasnaBlock: live.lasna.block,
  };
}

function compareLive(live, expected) {
  const risk = live.sepolia.risk;
  const vault = live.sepolia.vault;
  const checks = [
    risk.locked === expected.locked,
    risk.opensToday === expected.opensToday,
    risk.lossToday === BigInt(expected.lossToday),
    risk.consecutiveLosses === expected.consecutiveLosses,
    risk.day === expected.day,
    vault.freeUsdc === BigInt(expected.freeUsdc),
    vault.activeCount === expected.activeCount,
    vault.nextPositionId === expected.nextPositionId,
    vault.realized === BigInt(expected.realized),
    live.lasna.reactive.recipient.toLowerCase() === expected.lasnaRecipient.toLowerCase(),
  ];

  for (const expectedPosition of expected.positions) {
    const actual = vault.positions.find((position) => position.id === expectedPosition.id);
    checks.push(Boolean(actual) && actual.pnl === BigInt(expectedPosition.pnl));
    checks.push(Boolean(actual) && actual.active === expectedPosition.active);
  }

  return {
    passed: checks.filter(Boolean).length,
    total: checks.length,
    ok: checks.every(Boolean),
  };
}

function renderHome() {
  if (!state.data) return;
  const snapshot = state.live ? liveSnapshot() : state.data.final;
  const isLive = Boolean(state.live);
  const locked = Boolean(snapshot.locked);

  if (el.homeStatus) {
    el.homeStatus.className = `pill ${locked ? 'pill--locked' : 'pill--good'}`;
    const label = el.homeStatus.querySelector('span');
    if (label) label.textContent = locked ? 'Locked' : 'Can open';
  }

  setText(el.homeReason, locked ? 'Two consecutive losses → permanent lock (P3 rule)' : 'Open is available');
  setLivePill(
    el.homeLive,
    isLive ? `Live · SEPOLIA #${snapshot.block}` : 'Snapshot · acceptance data',
    !isLive,
  );
  setText(el.homeOpens, `${snapshot.opens} / 3`);
  setText(el.homeStreak, `${snapshot.streak} / 2`);
  setText(el.homeStreakNote, locked ? 'Counter reset; lock still active' : 'A profitable close resets the counter');
  setText(el.homeLoss, loss4(snapshot.loss));
  setText(el.homeVault, format6(BigInt(snapshot.vaultFree)));

  setText(
    el.gateFootNote,
    `Withdrawn ${format6(BigInt(state.data.final.withdrawn ?? 112399025))} · ${snapshot.activeCount} active positions`,
  );

  if (el.topLive) {
    el.topLive.classList.toggle('is-snapshot', !isLive);
    const text = el.topLive.querySelector('span');
    if (text) text.textContent = isLive ? 'Live' : 'Snapshot';
  }

  if (el.positionActive) {
    const active = isLive ? state.live.sepolia.vault.activeCount : state.data.expected.activeCount;
    setText(el.positionActive, String(active));
  }

  if (state.chapter === 'home') {
    setOrb(locked ? 'locked' : 'good', locked ? 'Locked' : 'Can open');
  }

  updateReceiptSummary();
  renderVerifyHealth();
  renderEvidenceHeader();
}

function renderVerifyHealth() {
  const live = state.live;
  const match = state.match;
  if (live) {
    setLivePill(el.verifyLive, 'On-chain read OK', false);
    setText(el.verifyBlocks, `Sepolia #${live.sepolia.block} · Lasna #${live.lasna.block}`);
    if (match) {
      setText(
        el.verifyState,
        match.ok ? `${match.passed}/${match.total} checks match` : 'On-chain state differs',
      );
    }
    setLivePill(el.evRpc, 'Live', false);
    if (match) {
      setText(el.evState, match.ok ? `${match.passed}/${match.total}` : 'Difference');
    }
  } else {
    setLivePill(el.verifyLive, 'Snapshot', true);
    setText(el.verifyState, 'Snapshot data');
    setText(el.verifyBlocks, 'On-chain read unavailable; using acceptance snapshot');
    setLivePill(el.evRpc, 'Snapshot', true);
    setText(el.evState, 'Snapshot');
  }
}

function renderEvidenceHeader() {
  if (!state.data) return;
  setText(el.evTotal, String(state.data.transactions.length));
  setText(el.evRevert, '1');
  updateReceiptSummary();
}

async function loadLive() {
  if (!state.data) return;
  try {
    const live = await readLive(state.data);
    state.live = live;
    state.match = compareLive(live, state.data.expected);
    state.mode = 'live';
    renderHome();
  } catch {
    state.live = null;
    state.match = null;
    state.mode = 'snapshot';
    renderHome();
    if (!state.liveToastShown) {
      state.liveToastShown = true;
      toast('On-chain read unavailable; switched to acceptance snapshot. Snapshots are never presented as live chain data.', 'bad');
    }
  }
}

/* --------------------------------------------------------------------------
   Receipts
   -------------------------------------------------------------------------- */

function buildLedger() {
  if (!state.data || !el.ledgerBody) return;
  el.ledgerBody.innerHTML = '';

  for (const tx of state.data.transactions) {
    const beat = state.data.beats.find((item) => item.id === tx.beat);
    const row = document.createElement('a');
    row.className = 'ledger__row';
    row.dataset.txId = tx.id;
    row.dataset.chain = tx.chain;
    row.dataset.status = String(tx.status);
    row.href = explorer(tx.chain, tx.hash);
    row.target = '_blank';
    row.rel = 'noreferrer noopener';
    row.setAttribute('role', 'row');
    if (tx.status === 0) row.classList.add('is-failed');

    row.innerHTML = `
      <span class="ledger__block">#${tx.block}</span>
      <span class="ledger__chain" data-chain="${tx.chain === 'lasna' ? 'LASNA' : 'SEPOLIA'}">${tx.chain === 'lasna' ? 'LASNA' : 'SEPOLIA'}</span>
      <span class="ledger__action">
        <b>${esc(TX_LABELS[tx.id] || tx.label)}</b>
        <small>${esc(`${tx.label} · ${tx.detail}`)}</small>
      </span>
      <span class="ledger__status is-pending">…</span>
      <span class="ledger__hash">${shortHash(tx.hash)}</span>
    `;

    el.ledgerBody.append(row);
  }

  setText(el.ledgerNote, 'Sorted by block · click a row to open the explorer');
  updateReceiptRows();
}

function updateReceiptSummary() {
  if (!state.data) return;
  const total = state.data.transactions.length;
  const count = state.receipts.size;
  let summary = 'Checking';

  if (state.receiptState === 'done') summary = `${count}/${total}`;
  else if (state.receiptState === 'partial') summary = `${count}/${total}`;
  else if (state.receiptState === 'error') summary = 'Cached';

  setText(el.evVerified, summary);
}

function updateReceiptRows() {
  if (!state.data) return;

  for (const tx of state.data.transactions) {
    const row = el.ledgerBody?.querySelector(`[data-tx-id="${tx.id}"]`);
    if (!row) continue;
    const status = row.querySelector('.ledger__status');
    const block = row.querySelector('.ledger__block');
    const receipt = state.receipts.get(tx.hash);

    if (receipt) {
      if (block) block.textContent = `#${receipt.block}`;
      const matches = receipt.status === tx.status;
      if (matches) {
        status.textContent = tx.status === 0 ? 'Failed' : 'Success';
        status.className = `ledger__status ${tx.status === 0 ? 'is-failed' : 'is-ok'}`;
      } else {
        status.textContent = 'Mismatch';
        status.className = 'ledger__status is-failed';
      }
      row.classList.toggle('is-failed', !matches || tx.status === 0);
      status.title = `Block ${receipt.block} · gas ${receipt.gasUsed}`;
    } else if (state.receiptState === 'loading') {
      status.textContent = '…';
      status.className = 'ledger__status is-pending';
    } else {
      status.textContent = 'Cached';
      status.className = 'ledger__status is-pending';
      status.title = 'On-chain read unavailable; showing acceptance-record status';
    }
  }

  updateReceiptSummary();
  applyFilter(state.filter, false);
}

async function loadReceipts() {
  if (!state.data) return;
  state.receiptState = 'loading';
  updateReceiptSummary();

  const sepolia = state.data.transactions.filter((tx) => tx.chain === 'sepolia').map((tx) => tx.hash);
  const lasna = state.data.transactions.filter((tx) => tx.chain === 'lasna').map((tx) => tx.hash);
  const results = await Promise.allSettled([
    readReceipts('sepolia', sepolia),
    readReceipts('lasna', lasna),
  ]);

  let fulfilled = 0;
  for (const result of results) {
    if (result.status === 'fulfilled') {
      fulfilled += 1;
      for (const [hash, receipt] of result.value) {
        if (receipt) state.receipts.set(hash, receipt);
      }
    }
  }

  state.receiptState = fulfilled === results.length ? 'done' : fulfilled > 0 ? 'partial' : 'error';
  updateReceiptRows();
  updateReceiptSummary();
}

function applyFilter(filter, updateButtons = true) {
  state.filter = filter;
  const rows = $$('.ledger__row', el.ledgerBody);
  let visible = 0;

  for (const row of rows) {
    const isVisible =
      filter === 'all' ||
      (filter === 'sepolia' && row.dataset.chain === 'sepolia') ||
      (filter === 'lasna' && row.dataset.chain === 'lasna') ||
      (filter === 'reverted' && row.dataset.status === '0');
    row.classList.toggle('is-hidden', !isVisible);
    if (isVisible) visible += 1;
  }

  if (updateButtons) {
    for (const button of el.ledgerFilters) {
      button.classList.toggle('is-active', button.dataset.filter === filter);
    }
  }

  if (el.ledgerBody) {
    const existing = el.ledgerBody.querySelector('.ledger__empty');
    if (visible === 0) {
      if (!existing) {
        const empty = document.createElement('div');
        empty.className = 'ledger__empty';
        empty.textContent = 'No matching receipts';
        el.ledgerBody.append(empty);
      }
    } else if (existing) {
      existing.remove();
    }
  }

  setText(el.ledgerNote, `${visible} / ${state.data.transactions.length} · sorted by block`);
}

/* --------------------------------------------------------------------------
   Position monitor
   -------------------------------------------------------------------------- */

function renderPositionChart(position) {
  if (!state.data || !el.chart) return;
  const series = [...state.data.priceSeries].sort((a, b) => a.block - b.block);
  const W = 1000;
  const H = 360;
  const pad = { left: 58, right: 42, top: 30, bottom: 38 };
  const minBlock = series[0].block;
  const maxBlock = series[series.length - 1].block;
  const minPrice = 0.06;
  const maxPrice = 0.17;
  const x = (block) => pad.left + ((block - minBlock) / (maxBlock - minBlock || 1)) * (W - pad.left - pad.right);
  const y = (price) => pad.top + (1 - (price - minPrice) / (maxPrice - minPrice)) * (H - pad.top - pad.bottom);
  const points = series.map((point) => `${x(point.block).toFixed(2)},${y(point.spot).toFixed(2)}`);
  const line = points.map((point, index) => `${index ? 'L' : 'M'}${point}`).join(' ');
  const area = `${line} L${x(maxBlock).toFixed(2)},${H - pad.bottom} L${x(minBlock).toFixed(2)},${H - pad.bottom} Z`;
  const yTicks = [0.06, 0.08, 0.10, 0.12, 0.14, 0.16];
  const xTicks = [
    { block: minBlock, label: 'Open' },
    { block: 12228160, label: 'Lock' },
    { block: maxBlock, label: 'Close' },
  ];

  const others = POSITIONS.map((item) => {
    const isSelected = item.id === position.id;
    const color = item.pnl >= 0 ? '#067647' : '#b42318';
    return `<circle class="chart-marker ${isSelected ? 'is-selected selected-exit' : ''}"
      cx="${x(item.block).toFixed(2)}" cy="${y(item.exit).toFixed(2)}"
      r="${isSelected ? 5.2 : 3.1}" fill="${color}" stroke="${isSelected ? '#e9e7e1' : color}" stroke-width="${isSelected ? 1.4 : 0.8}" />`;
  }).join('');

  const entryY = y(position.entry);
  const tpY = y(position.tp);
  const slY = y(position.sl);
  const exitX = x(position.block);

  el.chart.innerHTML = `
    <defs>
      <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#b45309" stop-opacity="0.16" />
        <stop offset="100%" stop-color="#b45309" stop-opacity="0" />
      </linearGradient>
    </defs>
    ${yTicks.map((tick) => `
      <line class="grid-line" x1="${pad.left}" y1="${y(tick).toFixed(2)}" x2="${W - pad.right}" y2="${y(tick).toFixed(2)}" />
      <text class="axis-text" x="${pad.left - 9}" y="${(y(tick) + 4).toFixed(2)}" text-anchor="end">${tick.toFixed(2)}</text>
    `).join('')}
    <path class="chart-area" d="${area}" />
    <path class="chart-line" d="${line}" />
    ${xTicks.map((tick) => `
      <line class="axis-tick" x1="${x(tick.block).toFixed(2)}" y1="${pad.top}" x2="${x(tick.block).toFixed(2)}" y2="${H - pad.bottom + 4}" />
      <text class="axis-text" x="${x(tick.block).toFixed(2)}" y="${H - 12}" text-anchor="middle">${tick.label}</text>
    `).join('')}
    <line class="entry-line" x1="${pad.left}" y1="${entryY.toFixed(2)}" x2="${W - pad.right}" y2="${entryY.toFixed(2)}" />
    <line class="tp-line" x1="${pad.left}" y1="${tpY.toFixed(2)}" x2="${W - pad.right}" y2="${tpY.toFixed(2)}" />
    <line class="sl-line" x1="${pad.left}" y1="${slY.toFixed(2)}" x2="${W - pad.right}" y2="${slY.toFixed(2)}" />
    <text class="level-text level-text--entry" fill="#3f3f3f" x="${W - pad.right + 5}" y="${(entryY + 4).toFixed(2)}">Entry</text>
    <text class="level-text" fill="#067647" x="${W - pad.right + 5}" y="${(tpY + 4).toFixed(2)}">Take-profit</text>
    <text class="level-text" fill="#b42318" x="${W - pad.right + 5}" y="${(slY + 4).toFixed(2)}">Stop-loss</text>
    <line class="exit-line" x1="${exitX.toFixed(2)}" y1="${pad.top}" x2="${exitX.toFixed(2)}" y2="${H - pad.bottom}" />
    ${others}
    <circle class="entry-dot" cx="${x(position.openBlock).toFixed(2)}" cy="${entryY.toFixed(2)}" r="3.2" />
    <circle class="exit-dot" cx="${exitX.toFixed(2)}" cy="${y(position.exit).toFixed(2)}" r="4.4" />
  `;
}

function renderPosition(id) {
  const position = POSITIONS.find((item) => item.id === id) || POSITIONS[0];
  state.position = position.id;
  const tx = txById(position.txId);

  for (const tab of el.positionTabs) {
    const active = Number(tab.dataset.pos) === position.id;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  }

  renderPositionChart(position);
  setText(el.chartCaption, `Position ${pad(position.id)} · ${position.type}`);
  setText(el.chartBlock, `#${position.block}`);
  setText(el.posPnl, pnl6(position.pnl));
  setText(el.posEntry, price6(position.entry));
  setText(el.posExit, price6(position.exit));
  setText(el.posReturn, pnlPercent(position.pnl));
  setText(el.posSize, '20.000000 tUSDC');
  setText(el.posBands, `${price6(position.tp)} / ${price6(position.sl)}`);
  setText(el.posReason, position.reason);
  setText(el.posBlock, `#${position.block}`);
  el.posPnl.parentElement?.classList.toggle('is-down', position.pnl < 0);

  if (tx) {
    el.posTx.href = explorer(tx.chain, tx.hash);
    el.posTx.textContent = `View receipt ${shortHash(tx.hash)} ↗`;
  }

  if (state.chapter === 'position') {
    setOrb(position.pnl >= 0 ? 'good' : 'locked', `Position ${pad(position.id)}`);
  }
}

/* --------------------------------------------------------------------------
   Relay
   -------------------------------------------------------------------------- */

function renderRelay(index) {
  if (!el.relayStage) return;
  const beat = RELAY[index] || RELAY[0];
  state.relayIndex = index;

  for (const button of el.relayBeats) {
    const active = Number(button.dataset.relay) === index;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
  }

  setText(el.relayKicker, beat.kicker);
  setText(el.relayTitle, beat.title);
  setText(el.relayDesc, beat.desc);
  setText(el.relaySource, beat.source);
  setText(el.relayPnl, beat.result);
  setText(el.relayStatus, beat.status);
  setText(el.relayCounter, pad(index + 1));
  el.relayStage.dataset.beat = String(index + 1);

  for (const entry of beat.nodes) {
    const node = el.routeNodes.find((item) => item.dataset.node === entry.key);
    if (!node) continue;
    node.dataset.state = entry.state;
    node.classList.toggle('is-lit', entry.state !== 'off');
    const value = node.querySelector('em');
    if (value) value.textContent = entry.text;
    if (entry.key === 'vault' && entry.name) setText(el.routeVaultName, entry.name);
  }

  const flow = RELAY_STAGES[index] || RELAY_STAGES[0];
  el.relayStages.forEach((stage, i) => {
    stage.dataset.state = flow.states[i] || 'future';
    stage.classList.toggle('is-active', i === flow.stage);
  });

  el.routeLinks.forEach((link, i) => {
    link.classList.toggle('is-lit', Boolean(beat.links[i]));
  });

  const tx = txById(beat.txId);
  if (tx) {
    el.relayTx.href = explorer(tx.chain, tx.hash);
    el.relayTx.textContent = `View receipt ${shortHash(tx.hash)} ↗`;
  }

  if (state.chapter === 'relay') {
    setOrb(beat.tone, beat.status);
  }

  updateRelayPlay();
}

function updateRelayPlay() {
  if (!el.relayPlay) return;
  const playing = Boolean(state.relayTimer);
  el.relayPlay.classList.toggle('is-playing', playing);
  const label = el.relayPlay.querySelector('span');
  if (label) {
    label.textContent = playing ? 'Pause trace' : state.relayIndex >= RELAY.length - 1 ? 'Replay trace' : 'Play trace';
  }
}

function startRelay() {
  if (state.relayTimer) return;
  state.relayPlayed = true;
  if (state.relayIndex >= RELAY.length - 1) renderRelay(0);
  pulseOrb();
  state.relayTimer = setInterval(() => {
    if (state.relayIndex >= RELAY.length - 1) {
      stopRelay();
      return;
    }
    const next = state.relayIndex + 1;
    renderRelay(next);
    pulseOrb();
    if (next >= RELAY.length - 1) stopRelay();
  }, 1150);
  updateRelayPlay();
}

function stopRelay() {
  if (state.relayTimer) {
    clearInterval(state.relayTimer);
    state.relayTimer = null;
  }
  updateRelayPlay();
}

function maybeAutoRelay() {
  if (state.relayPlayed) return;
  state.relayPlayed = true;
  setTimeout(() => {
    if (state.chapter === 'relay' && !state.relayTimer) startRelay();
  }, 850);
}

/* --------------------------------------------------------------------------
   Chapter switching / scroll
   -------------------------------------------------------------------------- */

const chapters = $$('.chapter');
const pageLinks = $$('[data-page]');
const railLinks = $$('[data-rail]');
const jumpLinks = $$('[data-jump]');

function setChapter(id) {
  const section = document.getElementById(id);
  if (!section || !section.classList.contains('chapter')) return;
  const previous = state.chapter;
  const changed = previous !== id;
  state.chapter = id;
  document.body.dataset.chapter = id;

  chapters.forEach((chapter) => chapter.classList.toggle('is-active', chapter.id === id));
  pageLinks.forEach((link) => {
    const active = link.dataset.page === id;
    link.classList.toggle('is-active', active);
    link.setAttribute('aria-current', active ? 'page' : 'false');
  });
  railLinks.forEach((link) => {
    const active = link.dataset.rail === id;
    link.classList.toggle('is-active', active);
    link.setAttribute('aria-current', active ? 'location' : 'false');
  });
  jumpLinks.forEach((link) => {
    const active = link.dataset.jump === id;
    link.classList.toggle('is-active', active);
    link.setAttribute('aria-current', active ? 'location' : 'false');
  });
  setText(el.hudNum, pad(chapters.findIndex((chapter) => chapter.id === id) + 1));
  setText(el.hudTitle, section.dataset.title || '');

  const title = section.dataset.title || 'TradeLock';
  document.title = id === 'home' ? 'TradeLock — Trading discipline, five screens' : `${title} — TradeLock`;

  if (changed) {
    if (previous === 'relay') stopRelay();
    if (id === 'home') {
      const snapshot = state.live ? liveSnapshot() : state.data?.final;
      const locked = snapshot ? snapshot.locked : true;
      setOrb(locked ? 'locked' : 'good', locked ? 'Locked' : 'Can open');
    } else if (id === 'position') {
      renderPosition(state.position);
    } else if (id === 'relay') {
      renderRelay(state.relayIndex);
      maybeAutoRelay();
    } else if (id === 'evidence') {
      setOrb('proof', 'Evidence');
    } else if (id === 'verify') {
      setOrb('neutral', 'Verify');
    }
    history.replaceState(null, '', `#${id}`);
  }
}

function onScroll() {
  state.scrollRaf = 0;
  if (!chapters.length) return;
  const mid = window.innerHeight / 2;
  let best = chapters[0];
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const chapter of chapters) {
    const rect = chapter.getBoundingClientRect();
    const distance = Math.abs((rect.top + rect.bottom) / 2 - mid);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = chapter;
    }
  }

  setChapter(best.id);

  const max = document.documentElement.scrollHeight - window.innerHeight;
  const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  if (el.hudBar) el.hudBar.style.transform = `scaleX(${progress.toFixed(4)})`;
}

function queueScroll() {
  if (state.scrollRaf) return;
  state.scrollRaf = requestAnimationFrame(onScroll);
}

/* --------------------------------------------------------------------------
   Wiring
   -------------------------------------------------------------------------- */

function initInteractions() {
  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll);

  el.positionTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      renderPosition(Number(tab.dataset.pos));
    });
  });

  el.ledgerFilters.forEach((button) => {
    button.addEventListener('click', () => applyFilter(button.dataset.filter));
  });

  el.relayBeats.forEach((button) => {
    button.addEventListener('click', () => {
      stopRelay();
      renderRelay(Number(button.dataset.relay));
      state.relayPlayed = true;
    });
  });

  el.relayPlay?.addEventListener('click', () => {
    if (state.relayTimer) stopRelay();
    else startRelay();
  });

  el.copyCommand?.addEventListener('click', async () => {
    const command = el.verifyCode?.textContent?.trim() || '';
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      const helper = document.createElement('textarea');
      helper.value = command;
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.append(helper);
      helper.select();
      document.execCommand('copy');
      helper.remove();
    }
    const previous = el.copyCommand.textContent;
    el.copyCommand.textContent = 'Copied';
    toast('Command copied · no signing, no broadcast', 'good');
    setTimeout(() => {
      el.copyCommand.textContent = previous;
    }, 1800);
  });

  el.orbVideo?.addEventListener('error', () => el.orb?.classList.add('is-fallback'));
  setTimeout(() => {
    if (el.orbVideo && el.orbVideo.readyState < 2) el.orb?.classList.add('is-fallback');
  }, 8000);

  setInterval(() => {
    if (document.visibilityState === 'visible') loadLive();
  }, 20000);
}

async function boot() {
  initInteractions();

  try {
    const response = await fetch('./onchain.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`onchain.json ${response.status}`);
    state.data = await response.json();

    buildLedger();
    renderPosition(2);
    renderRelay(0);
    renderHome();
    renderVerifyHealth();
    renderEvidenceHeader();

    const hash = window.location.hash.replace('#', '');
    const initial = chapters.some((chapter) => chapter.id === hash) ? hash : 'home';
    document.body.classList.add('is-ready');
    setChapter(initial);
    if (initial !== 'home') {
      setTimeout(() => {
        document.getElementById(initial)?.scrollIntoView({ behavior: 'auto', block: 'start' });
      }, 20);
    }
    queueScroll();

    await Promise.allSettled([loadLive(), loadReceipts()]);
    queueScroll();
  } catch {
    el.topLive?.classList.add('is-snapshot');
    setLivePill(el.homeLive, 'Snapshot · data unavailable', true);
    toast('Data failed to load: serve the folder over HTTP (node site/serve.mjs from the repo root).', 'bad');
    document.body.classList.add('is-ready');
    setChapter('home');
  }
}

boot();
