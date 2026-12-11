// Local/LAN-only PROMAR visual demo server. No database, API or directory hosting.
const http = require('node:http');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const port = Number(process.argv[2] || 8085);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid local HTTP port');
const projectRoot = path.resolve(__dirname, '../..');
const maket = path.join(projectRoot, 'outputs', 'ofisiant-video-maket.html');
const simulator = path.join(projectRoot, 'outputs', 'pos-ekran-olculeri.html');
const posPolicy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'";
const simulatorPolicy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'";
const html = (file, policy) => ({ file, type: 'text/html; charset=utf-8', policy });
const simulatorPage = html(simulator, simulatorPolicy);
const posPage = html(maket, posPolicy);
const routes = new Map([
  ['/', simulatorPage],
  ['/index.html', simulatorPage],
  ['/pos-ekran-olculeri.html', simulatorPage],
  ['/pos', posPage],
  ['/ofisiant-video-maket.html', posPage],
  ['/work/waiter-video-design/promar-logo.svg', { file: path.join(projectRoot, 'work', 'waiter-video-design', 'promar-logo.svg'), type: 'image/svg+xml' }],
  ['/work/promar-brand/Inter-VariableFont_opsz,wght.ttf', { file: path.join(projectRoot, 'work', 'promar-brand', 'Inter-VariableFont_opsz,wght.ttf'), type: 'font/ttf' }],
]);
const ipv4Int = ip => ip.split('.').reduce((acc, octet) => ((acc << 8) | Number(octet)) >>> 0, 0);
const isPrivate = ip => /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2[0-9]|3[01])\.)/.test(ip);

function localInterfaces() {
  return Object.values(os.networkInterfaces()).flat().filter(n => n && n.family === 'IPv4' && !n.internal && isPrivate(n.address));
}
function isLocalClient(remote) {
  const ip = (remote || '').replace(/^::ffff:/, '');
  if (ip === '127.0.0.1' || ip === '::1') return true;
  if (!isPrivate(ip)) return false;
  return localInterfaces().some(n => (ipv4Int(ip) & ipv4Int(n.netmask)) === (ipv4Int(n.address) & ipv4Int(n.netmask)));
}

const server = http.createServer(async (req, res) => {
  const reply = (status, body, extra = {}) => {
    res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  if (!isLocalClient(req.socket.remoteAddress)) return reply(403, 'Yalnız lokal şəbəkə üçün.');
  if (!['GET', 'HEAD'].includes(req.method)) return reply(405, 'İcazə verilmir.', { Allow: 'GET, HEAD' });
  let pathname;
  try { pathname = decodeURIComponent((req.url || '').split('?')[0]); }
  catch { return reply(400, 'Yanlış ünvan.'); }
  if (pathname === '/favicon.ico') return reply(204, '');
  const route = routes.get(pathname);
  if (!route) return reply(404, 'Səhifə tapılmadı.');
  try {
    // Read on each request so the simulator and the direct POS always use the latest files.
    const body = await fs.readFile(route.file);
    reply(200, body, {
      'Content-Type': route.type,
      'Content-Length': body.length,
      'Referrer-Policy': 'no-referrer',
      ...(route.policy ? { 'Content-Security-Policy': route.policy } : {}),
    });
  } catch {
    reply(503, 'Maket faylı hazırda əlçatan deyil.');
  }
});

server.on('error', err => { console.error(`Local server: ${err.message}`); process.exitCode = 1; });
server.listen(port, '0.0.0.0', () => {
  console.log(`PROMAR simulator: http://localhost:${port}/`);
  console.log(`Direct POS: http://localhost:${port}/pos`);
  for (const iface of localInterfaces()) console.log(`LAN: http://${iface.address}:${port}/`);
});
