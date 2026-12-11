const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { createHash, randomUUID, pbkdf2Sync, randomBytes } = require('node:crypto');
const { mkdtemp, readFile, rm, writeFile } = require('node:fs/promises');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { setTimeout: delay } = require('node:timers/promises');

const localKey = randomUUID();
const cloudKey = randomUUID();
const products = [
  { id: randomUUID(), name: 'A', category: 'Yemək', price: 1.10, sendToKitchen: true, active: true },
  { id: randomUUID(), name: 'B', category: 'Yemək', price: 2.25, sendToKitchen: true, active: true },
  { id: randomUUID(), name: 'C', category: 'Yemək', price: 3.30, sendToKitchen: true, active: true },
  { id: randomUUID(), name: 'D', category: 'Yemək', price: 4.45, sendToKitchen: true, active: true },
  { id: randomUUID(), name: 'Su', category: 'İçki', price: 0, sendToKitchen: false, active: true }
];

function hashSecret(secret, iterations = 50_000) {
  const salt = randomBytes(16);
  const hash = pbkdf2Sync(secret, salt, iterations, 32, 'sha256');
  return `pbkdf2-sha256$${iterations}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

const waiterRoleId = randomUUID();
const managerRoleId = randomUUID();
const staffSnapshot = {
  roles: [
    { id: waiterRoleId, name: 'Ofisiant', permissions: ['pos.hall', 'pos.order'] },
    { id: managerRoleId, name: 'Menecer', permissions: ['pos.hall', 'pos.order', 'pos.cancel_sent_item', 'pos.approve_cancel'] }
  ],
  users: [
    {
      userId: randomUUID(),
      employeeId: randomUUID(),
      employeeName: 'Leyla Həsənova',
      roleId: waiterRoleId,
      roleName: 'Ofisiant',
      pinHash: hashSecret('1234'),
      active: true
    },
    {
      userId: randomUUID(),
      employeeId: randomUUID(),
      employeeName: 'Rauf Menecer',
      roleId: managerRoleId,
      roleName: 'Menecer',
      pinHash: hashSecret('9876'),
      active: true
    }
  ]
};

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

function close(server) {
  return new Promise(resolve => server.close(resolve));
}

function capturePrinter(receipts) {
  return net.createServer(socket => {
    const chunks = [];
    socket.on('data', chunk => chunks.push(chunk));
    socket.on('end', () => receipts.push(Buffer.concat(chunks)));
  });
}

async function eventually(action, description) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    try {
      if (await action()) return;
    } catch {
      // The service may still be starting.
    }
    await delay(100);
  }
  throw new Error(`Timed out: ${description}`);
}

function finishProcess(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
  return new Promise(resolve => {
    child.once('exit', resolve);
    child.kill();
  });
}

async function main() {
  const testDirectory = await mkdtemp(path.join(os.tmpdir(), 'promar-pos-smoke-'));
  const kitchenReceipts = [];
  const billReceipts = [];
  const sales = new Map();
  const cancellations = new Map();
  const rejectedSaleIds = new Set();
  let cloudOnline = true;
  const kitchen = capturePrinter(kitchenReceipts);
  const bill = capturePrinter(billReceipts);
  const cloud = http.createServer(async (request, response) => {
    if (request.headers['x-promar-key'] !== cloudKey) {
      response.writeHead(401).end();
      return;
    }
    if (!cloudOnline) {
      response.writeHead(503).end();
      return;
    }
    if (request.method === 'GET' && request.url === '/api/catalog') {
      response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(products));
      return;
    }
    if (request.method === 'GET' && request.url === '/api/pos/staff') {
      response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(staffSnapshot));
      return;
    }
    if (request.method === 'POST' && request.url === '/api/sales') {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const sale = JSON.parse(Buffer.concat(chunks).toString());
      if (rejectedSaleIds.has(sale.id)) {
        response.writeHead(409, { 'Content-Type': 'application/json' }).end(JSON.stringify({ message: 'Conflict test' }));
        return;
      }
      sales.set(sale.id, sale);
      response.writeHead(201).end();
      return;
    }
    if (request.method === 'POST' && request.url === '/api/cancellations') {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const audit = JSON.parse(Buffer.concat(chunks).toString());
      cancellations.set(audit.id, audit);
      response.writeHead(201).end();
      return;
    }
    response.writeHead(404).end();
  });

  let processOutput = '';
  let child;
  try {
    const portProbe = net.createServer();
    const [kitchenPort, billPort, cloudPort, servicePort] = await Promise.all([
      listen(kitchen), listen(bill), listen(cloud), listen(portProbe)
    ]);
    await close(portProbe);
    const serviceUrl = `http://127.0.0.1:${servicePort}`;
    const dll = process.argv[3] || path.join(__dirname, 'bin', 'Debug', 'net10.0', 'Promar.Pos.Service.dll');
    const dotnet = process.argv[2] || 'dotnet';

    const externalConfigFile = path.join(testDirectory, 'pos-service.json');
    const customBackupDir = path.join(testDirectory, 'backups-custom');
    await writeFile(externalConfigFile, JSON.stringify({
      Pos: {
        Port: 1, // Must be overridden by Pos__Port environment variable
        BackupDirectory: customBackupDir,
        BackupRetentionDays: 14
      }
    }));

    async function start({ configurePrinters = true } = {}) {
      child = spawn(dotnet, [dll], {
        cwd: __dirname,
        windowsHide: true,
        env: {
          ...process.env,
          PROMAR_POS_CONFIG: externalConfigFile,
          Pos__Port: String(servicePort),
          Pos__DatabasePath: path.join(testDirectory, 'pos.sqlite3'),
          Pos__LocalKey: localKey,
          Pos__CloudUrl: `http://127.0.0.1:${cloudPort}`,
          Pos__CloudKey: cloudKey,
          Pos__SyncEverySeconds: '3600',
          Pos__KitchenPrinter__IpAddress: configurePrinters ? '127.0.0.1' : '',
          Pos__KitchenPrinter__Port: String(kitchenPort),
          Pos__BillPrinter__IpAddress: configurePrinters ? '127.0.0.1' : '',
          Pos__BillPrinter__Port: String(billPort)
        },
        stdio: ['ignore', 'pipe', 'pipe']
      });
      child.stdout.on('data', data => { processOutput += data.toString(); });
      child.stderr.on('data', data => { processOutput += data.toString(); });
      child.on('error', error => { processOutput += error.message; });
      await eventually(async () => (await fetch(`${serviceUrl}/api/health`)).ok, 'POS health');
    }

    async function api(url, { method = 'GET', body, code = 200, session, raw = false } = {}) {
      const headers = { 'X-Promar-Key': localKey, 'Content-Type': 'application/json' };
      if (session) headers['X-Promar-Session'] = session;
      const response = await fetch(serviceUrl + url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
      });
      const text = await response.text();
      assert.equal(response.status, code, `${method} ${url} ${text}`);
      const json = text ? JSON.parse(text) : undefined;
      return raw ? { json, response } : json;
    }

    let waiterSession = null;
    const post = (url, body, code, opts = {}) => api(url, { method: 'POST', body, code, session: waiterSession, ...opts });
    const change = (productId, delta, code) => post('/api/orders/1/items', { productId, delta }, code);
    await start();
    assert.equal((await fetch(`${serviceUrl}/api/catalog`)).status, 401);
    assert.equal((await fetch(`${serviceUrl}/api/catalog`, { headers: { 'X-Promar-Key': 'short' } })).status, 401);
    const initialSync = await post('/api/sync');
    assert.equal(initialSync.products, 5);
    assert.equal(initialSync.staff, 2);
    assert.equal((await api('/api/catalog')).length, 5);
    assert.deepEqual(await api('/api/auth/status'), { staffConfigured: true, activeStaffCount: 2 });
    const localStaff = await api('/api/staff');
    assert.equal(localStaff.length, 2);
    assert.equal(localStaff.some(u => u.employeeName === 'Leyla Həsənova'), true);
    assert.equal('pinHash' in localStaff[0], false);

    // Order mutations require waiter PIN session once staff is synced.
    await api('/api/orders/4/items', { method: 'POST', body: { productId: products[4].id, delta: 1 }, code: 401 });
    await api('/api/auth/pin', { method: 'POST', body: { pin: '0000' }, code: 401 });
    const pinLogin = await api('/api/auth/pin', { method: 'POST', body: { pin: '1234' }, code: 200 });
    assert.ok(pinLogin.token && pinLogin.user.employeeName === 'Leyla Həsənova');
    waiterSession = pinLogin.token;
    const me = await api('/api/auth/me', { session: waiterSession });
    assert.equal(me.userId, staffSnapshot.users[0].userId);

    // Syncing again must preserve the active waiter's session.
    await post('/api/sync');
    assert.equal((await api('/api/auth/me', { session: waiterSession })).userId, staffSnapshot.users[0].userId);

    // Zero-priced open order must report lineCount > 0 so tables with complimentary items stay open.
    await post('/api/orders/4/items', { productId: products[4].id, delta: 1 });
    const tablesWithZero = await api('/api/tables');
    const table4 = tablesWithZero.find(t => t.id === 4);
    const table5 = tablesWithZero.find(t => t.id === 5);
    assert.equal(table4.total, 0);
    assert.equal(table4.lineCount, 1);
    assert.equal(table5.lineCount, 0);
    await post('/api/orders/4/items', { productId: products[4].id, delta: -1 });
    assert.equal((await api('/api/tables')).find(t => t.id === 4).lineCount, 0);

    for (const product of products.slice(0, 3)) await change(product.id, 1);
    const first = await post('/api/orders/1/kitchen');
    assert.deepEqual(first.items, [{ name: 'A', quantity: 1 }, { name: 'B', quantity: 1 }, { name: 'C', quantity: 1 }]);
    assert.equal(first.status, 'queued');
    await change(products[0].id, 1);
    await change(products[3].id, 1);
    const simultaneous = await Promise.all([post('/api/orders/1/kitchen'), post('/api/orders/1/kitchen')]);
    assert.equal(simultaneous.filter(result => result.status === 'noChanges').length, 1);
    assert.deepEqual(simultaneous.find(result => result.status === 'queued').items, [{ name: 'A', quantity: 1 }, { name: 'D', quantity: 1 }]);
    const order = await api('/api/orders/1');
    assert.equal(order.total, 12.20);
    assert.deepEqual(order.lines.map(line => [line.name, line.quantity, line.sentQuantity]), [['A', 2, 2], ['B', 1, 1], ['C', 1, 1], ['D', 1, 1]]);
    await change(products[0].id, -1, 409);
    await post('/api/orders/1/bill');
    await eventually(() => kitchenReceipts.length === 2 && billReceipts.length === 1, 'both print destinations');
    for (const receipt of [...kitchenReceipts, ...billReceipts]) {
      assert.deepEqual([...receipt.subarray(0, 2)], [0x1b, 0x40]);
      assert.deepEqual([...receipt.subarray(-4)], [0x1d, 0x56, 0x42, 0]);
    }
    const additional = kitchenReceipts[1].toString('ascii');
    assert.match(additional, /A +\+1 eded/);
    assert.match(additional, /D +1 eded/);
    assert.doesNotMatch(additional, /[BC] +\+?1 eded/);
    assert.match(billReceipts[0].toString('ascii'), /12,20 AZN/);

    cloudOnline = false;
    // Offline PIN login & lock (logout) must work without cloud connectivity.
    const offlineLogin = await api('/api/auth/pin', { method: 'POST', body: { pin: '1234' }, code: 200 });
    assert.equal(offlineLogin.user.employeeName, 'Leyla Həsənova');
    await api('/api/auth/logout', { method: 'POST', session: offlineLogin.token, code: 204 });
    await api('/api/auth/me', { session: offlineLogin.token, code: 401 });

    const payment = { paymentMethod: 'card', operationId: randomUUID() };
    const closed = await post('/api/orders/1/checkout', payment);
    assert.equal(closed.waiterId, staffSnapshot.users[0].userId);
    assert.equal(closed.waiterName, 'Leyla Həsənova');
    assert.deepEqual(await post('/api/orders/1/checkout', payment), closed);
    assert.equal((await post('/api/sync')).status, 'pending');
    assert.equal((await api('/api/sales/sync-issues')).length, 0);
    assert.equal(sales.size, 0);
    await finishProcess(child);

    // Recreate a durable claim left by a service crash, on this isolated test database only.
    const database = new DatabaseSync(path.join(testDirectory, 'pos.sqlite3'));
    try {
      assert.equal(database.prepare("UPDATE print_jobs SET status = 'printing' WHERE id = ?").run(first.jobId).changes, 1);
    } finally {
      database.close();
    }

    await start();
    assert.deepEqual(await post('/api/orders/1/checkout', payment), closed);
    assert.equal((await api('/api/orders/1')).lines.length, 0);
    assert.equal((await api('/api/catalog')).length, 5);
    assert.equal((await api('/api/print-jobs')).find(job => job.id === first.jobId).status, 'uncertain');
    await post(`/api/print-jobs/${first.jobId}/retry`, undefined, 409);
    await post(`/api/print-jobs/${first.jobId}/reprint`, { confirmed: false }, 400);
    await post(`/api/print-jobs/${first.jobId}/reprint`, { confirmed: true });
    await eventually(() => kitchenReceipts.length === 3, 'confirmed reprint of uncertain job');
    assert.equal((await api('/api/print-jobs')).find(job => job.id === first.jobId).status, 'sent');
    await post(`/api/print-jobs/${first.jobId}/resolve`, undefined, 409);

    cloudOnline = true;
    await post('/api/sync');
    assert.deepEqual(sales.get(payment.operationId), closed);
    assert.equal((await post('/api/sync')).salesForwarded, 0);
    assert.equal(sales.size, 1);
    assert.equal(kitchenReceipts.length, 3);

    // Unconfigured printer must store jobs as 'unconfigured' and never spontaneously print after printer setup.
    await finishProcess(child);
    await start({ configurePrinters: false });
    await post('/api/orders/6/items', { productId: products[0].id, delta: 1 });
    const unconfiguredKitchen = await post('/api/orders/6/kitchen');
    assert.equal(unconfiguredKitchen.status, 'printerUnavailable');
    assert.equal((await api('/api/print-jobs')).find(job => job.id === unconfiguredKitchen.jobId).status, 'unconfigured');
    await finishProcess(child);
    await start({ configurePrinters: true });
    await delay(1500);
    assert.equal(kitchenReceipts.length, 3, 'historical unconfigured print job must not auto-print later');
    await post(`/api/print-jobs/${unconfiguredKitchen.jobId}/resolve`);
    assert.equal((await api('/api/print-jobs')).find(job => job.id === unconfiguredKitchen.jobId).status, 'resolved');

    // Poison-pill sale (409) must be quarantined without blocking subsequent healthy sales.
    const badSaleId = randomUUID();
    const goodSaleId = randomUUID();
    rejectedSaleIds.add(badSaleId);
    await post('/api/orders/2/items', { productId: products[0].id, delta: 1 });
    await post('/api/orders/2/checkout', { paymentMethod: 'cash', operationId: badSaleId });
    await post('/api/orders/3/items', { productId: products[1].id, delta: 1 });
    await post('/api/orders/3/checkout', { paymentMethod: 'card', operationId: goodSaleId });

    const partialSync = await post('/api/sync');
    assert.equal(partialSync.status, 'pending');
    assert.equal(partialSync.salesForwarded, 1);
    assert.equal(partialSync.syncIssues, 1);
    assert.ok(sales.has(goodSaleId), 'healthy sale must sync despite earlier 409');
    assert.ok(!sales.has(badSaleId), 'rejected sale must stay quarantined');

    const issues = await api('/api/sales/sync-issues');
    assert.equal(issues.length, 1);
    assert.equal(issues[0].id, badSaleId);
    assert.equal(issues[0].errorCode, 409);
    assert.equal(issues[0].errorMessage, 'Conflict test');
    await post(`/api/sales/${goodSaleId}/retry-sync`, undefined, 409);

    rejectedSaleIds.delete(badSaleId);
    await post(`/api/sales/${badSaleId}/retry-sync`);
    const recoveredSync = await post('/api/sync');
    assert.equal(recoveredSync.status, 'synced');
    assert.equal(recoveredSync.salesForwarded, 1);
    assert.equal(recoveredSync.syncIssues, 0);
    assert.ok(sales.has(badSaleId));
    assert.equal((await api('/api/sales/sync-issues')).length, 0);

    // P2-4: Sent-item cancellation authorization, manager PIN override, kitchen cancellation slip, and audit sync.
    await post('/api/orders/7/items', { productId: products[0].id, delta: 2 });
    await post('/api/orders/7/items', { productId: products[1].id, delta: 1 });
    await post('/api/orders/7/kitchen');
    await eventually(() => kitchenReceipts.length === 4, 'table 7 kitchen slip');

    // Waiter without pos.cancel_sent_item must get 403 without manager PIN or with wrong/unprivileged PIN.
    await post(`/api/orders/7/items/${products[0].id}/cancel`, { quantity: 1, reason: 'Müştəri imtina etdi' }, 403);
    await post(`/api/orders/7/items/${products[0].id}/cancel`, { quantity: 1, reason: 'Müştəri imtina etdi', managerPin: '1234' }, 403);
    await post(`/api/orders/7/items/${products[0].id}/cancel`, { quantity: 1, reason: 'Müştəri imtina etdi', managerPin: '0000' }, 403);
    await post(`/api/orders/7/items/${products[0].id}/cancel`, { quantity: 1, reason: '', managerPin: '9876' }, 400);

    // Valid manager PIN (9876) approves sent-item cancellation, emits kitchen cancellation slip and records audit.
    const itemCancelOp = randomUUID();
    const itemCancel = await post(`/api/orders/7/items/${products[0].id}/cancel`, {
      quantity: 1, reason: 'Müştəri imtina etdi', managerPin: '9876', operationId: itemCancelOp
    });
    assert.equal(itemCancel.audit.id, itemCancelOp);
    assert.equal(itemCancel.audit.actorName, 'Leyla Həsənova');
    assert.equal(itemCancel.audit.approverName, 'Rauf Menecer');
    assert.equal(itemCancel.audit.totalAmount, 1.10);
    assert.equal(itemCancel.kitchenPrint.status, 'queued');
    assert.equal(itemCancel.order.lines.find(l => l.productId === products[0].id).quantity, 1);
    assert.equal(itemCancel.order.lines.find(l => l.productId === products[0].id).sentQuantity, 1);
    await eventually(() => kitchenReceipts.length === 5, 'kitchen cancellation slip printed');
    const cancelSlip = kitchenReceipts[4].toString('ascii');
    assert.match(cancelSlip, /Metbex legvi/i);
    assert.match(cancelSlip, /Tesdiq: Rauf Menecer/);
    assert.match(cancelSlip, /Sebeb: Musteri imtina etdi/);
    assert.match(cancelSlip, /A +-1 eded/);

    // Authorized manager logs in and cancels remaining order without needing separate managerPin.
    const managerPinLogin = await api('/api/auth/pin', { method: 'POST', body: { pin: '9876' } });
    const orderCancel = await api('/api/orders/7/cancel-order', {
      method: 'POST', session: managerPinLogin.token, body: { reason: 'Masa dəyişdi' }
    });
    assert.equal(orderCancel.audit.kind, 'order');
    assert.equal(orderCancel.audit.approverUserId, null);
    assert.equal(orderCancel.order.lines.length, 0);
    await eventually(() => kitchenReceipts.length === 6, 'whole-order cancellation slip printed');
    assert.match(kitchenReceipts[5].toString('ascii'), /Sifaris legvi/i);

    const localCancels = await api('/api/cancellations');
    assert.equal(localCancels.length, 2);
    const cancelSync = await post('/api/sync');
    assert.equal(cancelSync.status, 'synced');
    assert.equal(cancelSync.cancellationsForwarded, 2);
    assert.equal(cancellations.size, 2);

    // P3-3: Online WAL-safe SQLite backup (configured via PROMAR_POS_CONFIG) + integrity & SHA-256 verification.
    const backup = await api('/api/backup', { method: 'POST' });
    assert.ok(backup.fileName.startsWith('pos-backup-') && backup.fileName.endsWith('.sqlite3'));
    assert.equal(path.dirname(backup.fullPath), customBackupDir);
    assert.ok(backup.sizeBytes > 0);
    const backupBytes = await readFile(backup.fullPath);
    const actualSha = createHash('sha256').update(backupBytes).digest('hex');
    assert.equal(backup.sha256, actualSha);
    const sidecarText = await readFile(`${backup.fullPath}.sha256`, 'utf8');
    assert.equal(sidecarText.trim(), `${actualSha}  ${backup.fileName}`);
    const backupDb = new DatabaseSync(backup.fullPath, { readOnly: true });
    try {
      assert.equal(backupDb.prepare('PRAGMA integrity_check;').get().integrity_check, 'ok');
      assert.ok(backupDb.prepare('SELECT COUNT(*) AS c FROM sales;').get().c >= 3);
      assert.equal(backupDb.prepare('SELECT COUNT(*) AS c FROM cancellations;').get().c, 2);
    } finally {
      backupDb.close();
    }

    // PIN rate limiter must block after 6 consecutive wrong attempts (429).
    for (let i = 0; i < 6; i++) {
      await api('/api/auth/pin', { method: 'POST', body: { pin: '9999' }, code: 401 });
    }
    const pinBlocked = await api('/api/auth/pin', { method: 'POST', body: { pin: '1234' }, code: 429, raw: true });
    assert.ok(Number(pinBlocked.response.headers.get('retry-after')) >= 1);

    console.log('PASS: SQLite restart, offline checkout, idempotent sync, poison-pill quarantine/retry, online SQLite backup, A/B/C → A +1 and D, separate ESC/POS streams, interrupted print remains uncertain.');
  } catch (error) {
    console.error(processOutput);
    throw error;
  } finally {
    await finishProcess(child);
    await Promise.all([close(kitchen), close(bill), close(cloud)]);
    await rm(testDirectory, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
