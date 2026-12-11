// Independent, loopback-only PROMAR back-office design preview.
// Static files only; no production authentication, data or API.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const port = Number(process.argv[2] || 8086);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid local HTTP port');
const project = path.resolve(__dirname, '../..');
const policy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const route = (file, type) => ({ file, type });
const index = route(path.join(__dirname, 'index.html'), 'text/html; charset=utf-8');
const routes = new Map([
  ['/', index],
  ['/index.html', index],
  ['/style.css', route(path.join(__dirname, 'style.css'), 'text/css; charset=utf-8')],
  ['/interaction.js', route(path.join(__dirname, 'interaction.js'), 'text/javascript; charset=utf-8')],
  ['/assets/promar-logo.svg', route(path.join(project, 'work/waiter-video-design/promar-logo.svg'), 'image/svg+xml')],
  ['/assets/Inter-VariableFont_opsz,wght.ttf', route(path.join(project, 'work/promar-brand/Inter-VariableFont_opsz,wght.ttf'), 'font/ttf')],
  ['/assets/Inter-OFL.txt', route(path.join(project, 'work/promar-brand/Inter-OFL.txt'), 'text/plain; charset=utf-8')],
]);

const server = http.createServer(async (req, res) => {
  const reply = (status, body, extra = {}) => {
    res.writeHead(status, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': policy,
      ...extra,
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  if (!['GET', 'HEAD'].includes(req.method)) return reply(405, 'İcazə verilmir.', { Allow: 'GET, HEAD' });
  let pathname;
  try { pathname = decodeURIComponent((req.url || '').split('?')[0]); }
  catch { return reply(400, 'Yanlış ünvan.'); }
  if (pathname === '/favicon.ico') return reply(204, '');
  const entry = routes.get(pathname);
  if (!entry) return reply(404, 'Səhifə tapılmadı.');
  try {
    const body = await fs.readFile(entry.file);
    reply(200, body, { 'Content-Type': entry.type, 'Content-Length': body.length });
  } catch {
    reply(503, 'Back-office maketi hazırda əlçatan deyil.');
  }
});

server.on('error', err => { console.error(`Back-office server: ${err.message}`); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log(`PROMAR Back-office: http://localhost:${port}/`));
