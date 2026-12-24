#!/usr/bin/env node
// server.mjs - the Code rain display: what the plan driver and Claude Code are
// doing on this PC, on a page at http://127.0.0.1:4791.
//
//   node .claude/scripts/ops-display/server.mjs                  live
//   node .claude/scripts/ops-display/server.mjs --demo <scene>   an invented scene (working, busy, needs, quiet)
//   node .claude/scripts/ops-display/server.mjs --once           print one reading as JSON and exit
//   ... --port <n>                                               another port
//
// start.cmd beside this file starts it and opens the page; README.md says the
// rest. It answers this PC only, reads and never writes, and runs no other
// program. It reads the disk only while a page is open.

import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeReader } from './reader.mjs';
import { SCENES, demoReader } from './demo.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const POLL_MS = 2000;
const args = process.argv.slice(2);
const valueOf = (name) => { const i = args.indexOf(name); return i === -1 ? null : args[i + 1] ?? ''; };
const port = Number(valueOf('--port') ?? 4791);
const demo = valueOf('--demo');
if (!Number.isInteger(port) || port < 1024 || port > 65535 || (demo !== null && !SCENES.includes(demo))) {
  console.error(`usage: server.mjs [--port <n>] [--demo ${SCENES.join('|')}] [--once]`);
  process.exit(2);
}
const read = demo === null ? makeReader() : demoReader(demo);

if (args.includes('--once')) {
  console.log(JSON.stringify(await read(), null, 1));
  process.exit(0);
}

const FILES = { '/': ['index.html', 'text/html; charset=utf-8'], '/rain.js': ['rain.js', 'text/javascript; charset=utf-8'], '/feed.js': ['feed.js', 'text/javascript; charset=utf-8'] };
const HOSTS = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
const pages = new Set();
let timer = null;
let reading = false;

async function poll() {
  if (reading || !pages.size) return;
  reading = true;
  try {
    const message = `data: ${JSON.stringify(await read())}\n\n`;
    for (const page of pages) page.write(message);
  } catch (err) {
    // Say nothing to the page: it reports the silence itself after a few seconds.
    console.error(`reading failed: ${err.message}`);
  } finally { reading = false; }
}

const server = createServer((req, res) => {
  const refuse = (code) => { res.writeHead(code, { 'content-type': 'text/plain' }); res.end(); };
  // The Host test keeps another website from reaching this through a name it points here.
  if (!HOSTS.has(req.headers.host ?? '')) return refuse(403);
  if (req.method !== 'GET') return refuse(405);
  const path = req.url.split('?')[0];
  if (path === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ops-display'); }
  if (path === '/events') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
    res.write('retry: 2000\n\n');
    pages.add(res);
    timer ??= setInterval(poll, POLL_MS);
    req.on('close', () => {
      pages.delete(res);
      if (!pages.size) { clearInterval(timer); timer = null; }
    });
    return poll();
  }
  const file = FILES[path];
  if (!file) return refuse(404);
  res.writeHead(200, { 'content-type': file[1], 'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; frame-ancestors 'none'" });
  res.end(readFileSync(join(HERE, file[0])));
});

server.on('error', async (err) => {
  if (err.code === 'EADDRINUSE') {
    const other = await fetch(`http://127.0.0.1:${port}/health`).then((r) => r.text()).catch(() => '');
    if (other === 'ops-display') { console.log(`Code rain is already running at http://127.0.0.1:${port}`); process.exit(0); }
    console.error(`Port ${port} is taken by another program. Start this with --port and another number.`);
  } else console.error(err.message);
  process.exit(1);
});
server.listen(port, '127.0.0.1', () => {
  console.log(`Code rain${demo ? ` (demo: ${demo}, invented data)` : ''} is at http://127.0.0.1:${port}\nClose this window to stop it.`);
});
