// A local stand-in for the Apps Script web app, for tests and browser
// checks only (never part of the page). It runs the real apps-script/Code.gs
// against an in-memory sheet and answers the way Apps Script does: the POST
// to …/exec gets a 302 to a one-time address, and a GET there returns the
// script's JSON. Both answers carry Access-Control-Allow-Origin: *.
//
// Paths (all end in /exec, like the real address):
//   /exec          the script as written
//   /slow/exec     the same, after `slowMs` (or ?ms=… on the address)
//   /drop/exec     the connection is cut: a network failure
//   /html/exec     a 200 HTML page, as a login or error page would be
//   /500/exec      a server error
//   /nocors/exec   the script, but without the CORS header: the browser
//                  cannot read the answer
//
// Run it by hand for a browser check:  node test/support/stand-in.js 46710
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { loadCodeGs } from './apps-script.js';

export function startStandIn({ port = 0, host = '127.0.0.1', slowMs = 1500 } = {}) {
  const script = loadCodeGs();
  const echoes = new Map();
  const log = [];
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    log.push({ method: req.method, path: url.pathname, type: req.headers['content-type'] ?? '' });
    const cors = url.pathname.startsWith('/nocors/') || url.searchParams.get('cors') === 'no' ? {} : { 'Access-Control-Allow-Origin': '*' };

    if (req.method === 'GET' && url.pathname === '/echo') {
      const key = url.searchParams.get('key');
      const text = echoes.get(key);
      echoes.delete(key);
      if (text === undefined) { res.writeHead(404, cors); res.end(); return; }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', ...cors });
      res.end(text);
      return;
    }
    if (req.method !== 'POST' || !url.pathname.endsWith('/exec')) {
      res.writeHead(405, cors);
      res.end();
      return;
    }
    const mode = url.pathname.slice(1, -'/exec'.length).replace(/\/$/, '');
    if (mode === 'drop') { req.socket.destroy(); return; }
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      if (mode === 'html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', ...cors });
        res.end('<!doctype html><title>Sign in</title><p>Sign in to continue</p>');
        return;
      }
      if (mode === '500') { res.writeHead(500, cors); res.end('Internal error'); return; }
      const answer = () => {
        const out = script.gs.doPost({ postData: { contents: body, length: body.length, type: req.headers['content-type'] ?? '', name: 'postData' } });
        const key = randomUUID();
        echoes.set(key, out.getContent());
        const back = mode === 'nocors' ? '&cors=no' : '';
        res.writeHead(302, { Location: `http://${req.headers.host}/echo?key=${key}${back}`, ...cors });
        res.end();
      };
      if (mode === 'slow') setTimeout(answer, Number(url.searchParams.get('ms')) || slowMs);
      else answer();
    });
  });
  return new Promise((resolve) => {
    server.listen(port, host, () => {
      const { port: p } = server.address();
      resolve({
        url: (mode = '') => `http://${host}:${p}/${mode ? `${mode}/` : ''}exec`,
        script,
        log,
        rows: () => (script.sheets.get('Replies')?.rows.slice(1) ?? []),
        close: () => new Promise((done) => { server.closeAllConnections(); server.close(done); }),
      });
    });
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const port = Number(process.argv[2] ?? 46710);
  const s = await startStandIn({ port, slowMs: Number(process.argv[3] ?? 4000) });
  console.log(`stand-in web app at ${s.url()}`);
  setInterval(() => {}, 1 << 30);
  process.on('SIGINT', () => { console.log(JSON.stringify(s.rows(), null, 1)); process.exit(0); });
}
