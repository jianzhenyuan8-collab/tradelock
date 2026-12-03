/**
 * TradeLock — static server + read-only RPC proxy.
 *
 *   node serve.mjs            → http://127.0.0.1:8124/
 *   SEPOLIA_RPC=... LASNA_RPC=... node serve.mjs
 *
 * The proxy exists because public testnet RPCs do not guarantee CORS. It
 * forwards only read methods: this page never signs or broadcasts anything.
 */

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT) || 8124;

const RPC = {
  sepolia: process.env.SEPOLIA_RPC || 'https://ethereum-sepolia-rpc.publicnode.com',
  lasna: process.env.LASNA_RPC || 'https://lasna-rpc.rnk.dev/',
};

const READ_METHODS = new Set([
  'eth_chainId',
  'eth_blockNumber',
  'eth_call',
  'eth_getLogs',
  'eth_getTransactionReceipt',
  'eth_getTransactionByHash',
  'eth_getCode',
  'eth_getBalance',
  'eth_gasPrice',
  'net_version',
]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.ps1': 'text/plain; charset=utf-8',
};

function sendJson(response, status, body) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
  });
  response.end(payload);
}

async function readBody(request, limit = 512 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) throw new Error('request too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function handleRpc(request, response, chain) {
  const upstream = RPC[chain];
  if (!upstream) return sendJson(response, 404, { error: 'unknown chain' });

  let payload;
  try {
    payload = JSON.parse(await readBody(request));
  } catch {
    return sendJson(response, 400, { error: 'invalid JSON' });
  }

  const entries = Array.isArray(payload) ? payload : [payload];
  if (!entries.length) return sendJson(response, 400, { error: 'empty request' });

  for (const entry of entries) {
    if (!entry || typeof entry.method !== 'string' || !READ_METHODS.has(entry.method)) {
      return sendJson(response, 403, {
        error: `read-only proxy: method not allowed (${entry?.method || 'unknown'})`,
      });
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25_000);

  try {
    const upstreamResponse = await fetch(upstream, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'TradeLock-read-only/1.0',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const text = await upstreamResponse.text();
    response.writeHead(upstreamResponse.status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    response.end(text);
  } catch (error) {
    sendJson(response, 502, {
      error: `upstream ${chain} RPC failed: ${error.name === 'AbortError' ? 'timeout' : error.message}`,
    });
  } finally {
    clearTimeout(timer);
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('bad request');
    return;
  }

  if (request.method === 'POST' && (pathname === '/rpc/sepolia' || pathname === '/rpc/lasna')) {
    await handleRpc(request, response, pathname.split('/').pop());
    return;
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('method not allowed');
    return;
  }

  try {
    if (pathname === '/') pathname = '/index.html';
    else if (pathname.endsWith('/')) pathname += 'index.html';
    else if (!extname(pathname)) pathname += '/index.html';
    const filePath = normalize(join(root, pathname));
    if (!filePath.startsWith(root)) throw new Error('outside root');

    const body = await readFile(filePath);
    const type = MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream';

    response.writeHead(200, {
      'Content-Type': type,
      'Content-Length': body.length,
      'Cache-Control': 'no-store',
    });

    if (request.method === 'HEAD') response.end();
    else response.end(body);
  } catch {
    response.writeHead(404, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    response.end('not found');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`TradeLock evidence page → http://127.0.0.1:${port}/`);
  console.log(`  Sepolia RPC proxy: ${RPC.sepolia}`);
  console.log(`  Lasna   RPC proxy: ${RPC.lasna}`);
});
