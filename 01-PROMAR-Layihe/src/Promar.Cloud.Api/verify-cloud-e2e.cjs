const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomBytes, randomUUID } = require('node:crypto');
const { existsSync } = require('node:fs');
const { mkdir, mkdtemp, rm } = require('node:fs/promises');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

function pickPort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(error => (error ? reject(error) : resolve(port)));
    });
  });
}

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

function runCommand(command, args, env = process.env) {
  return new Promise((resolve, reject) => {
    let output = '';
    const child = spawn(command, args, { env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', chunk => { output += chunk.toString(); });
    child.stderr.on('data', chunk => { output += chunk.toString(); });
    child.once('error', reject);
    child.once('exit', code => {
      if (code === 0) resolve(output);
      else reject(new Error(`${command} ${args.join(' ')} exited with ${code}:\n${output}`));
    });
  });
}

async function eventually(action, description, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if (await action()) return;
    } catch {
      // Process may still be starting.
    }
    await delay(120);
  }
  throw new Error(`Timed out: ${description}`);
}

function finishProcess(child, signal = 'SIGTERM') {
  if (!child || child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
  return new Promise(resolve => {
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch { /* ignore */ }
    }, 5000);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
    child.kill(signal);
  });
}

async function startTempPostgres(baseDir, logs) {
  const pgData = path.join(baseDir, 'pgdata');
  const pgSock = path.join(baseDir, 'pgsock');
  await mkdir(pgSock, { recursive: true });
  await runCommand('initdb', ['-D', pgData, '-U', 'promar_test', '--auth=trust', '--encoding=UTF8', '--no-locale']);
  const pgPort = await pickPort();
  const child = spawn('postgres', [
    '-D', pgData,
    '-h', '127.0.0.1',
    '-p', String(pgPort),
    '-k', pgSock,
    '-c', 'listen_addresses=127.0.0.1',
    '-c', 'max_connections=20',
    '-c', 'fsync=off'
  ], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', chunk => logs.push(`[pg] ${chunk}`));
  child.stderr.on('data', chunk => logs.push(`[pg] ${chunk}`));

  await eventually(async () => {
    await runCommand('psql', ['-h', '127.0.0.1', '-p', String(pgPort), '-U', 'promar_test', '-d', 'postgres', '-c', 'SELECT 1;']);
    return true;
  }, 'PostgreSQL startup');

  await runCommand('psql', ['-h', '127.0.0.1', '-p', String(pgPort), '-U', 'promar_test', '-d', 'postgres', '-c', 'CREATE DATABASE promar_e2e;']);
  return {
    child,
    connectionString: `Host=127.0.0.1;Port=${pgPort};Username=promar_test;Database=promar_e2e`
  };
}

async function main() {
  const testDirectory = await mkdtemp(path.join(os.tmpdir(), 'promar-cloud-e2e-'));
  const logs = [];
  const adminKey = randomBytes(24).toString('hex');
  const posKey = randomBytes(24).toString('hex');
  const localKey = randomBytes(24).toString('hex');
  const dotnet = process.argv[2] || 'dotnet';
  const cloudDll = process.argv[3] || path.join(__dirname, 'bin', 'Debug', 'net10.0', 'Promar.Cloud.Api.dll');
  const posDll = process.argv[4] || path.resolve(__dirname, '..', 'Promar.Pos.Service', 'bin', 'Debug', 'net10.0', 'Promar.Pos.Service.dll');
  const backOfficeDist = path.resolve(__dirname, '..', 'Promar.BackOffice', 'dist');
  const hasBackOfficeDist = existsSync(path.join(backOfficeDist, 'index.html'));

  const kitchenReceipts = [];
  const kitchen = capturePrinter(kitchenReceipts);
  let pgChild;
  let cloudChild;
  let posChild;

  try {
    let connectionString = process.env.PROMAR_TEST_PG_CONN;
    if (!connectionString) {
      const pg = await startTempPostgres(testDirectory, logs);
      pgChild = pg.child;
      connectionString = pg.connectionString;
    }

    const [cloudPort, posPort, kitchenPort] = await Promise.all([
      pickPort(), pickPort(), listen(kitchen)
    ]);
    const cloudUrl = `http://127.0.0.1:${cloudPort}`;
    const posUrl = `http://127.0.0.1:${posPort}`;

    // Verify Production guard rejects identical/short keys.
    const badStart = spawn(dotnet, [cloudDll, '--urls', cloudUrl], {
      cwd: __dirname,
      windowsHide: true,
      env: {
        ...process.env,
        ASPNETCORE_ENVIRONMENT: 'Production',
        ConnectionStrings__Promar: connectionString,
        Cloud__AdminKey: 'too-short',
        Cloud__PosKey: 'too-short'
      },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const badExitCode = await new Promise(resolve => badStart.once('exit', resolve));
    assert.notEqual(badExitCode, 0, 'Production mode must reject short/identical keys');

    async function startCloud() {
      const args = [cloudDll, '--urls', cloudUrl];
      if (hasBackOfficeDist) args.push('--webroot', backOfficeDist);
      cloudChild = spawn(dotnet, args, {
        cwd: __dirname,
        windowsHide: true,
        env: {
          ...process.env,
          ASPNETCORE_ENVIRONMENT: 'Production',
          ConnectionStrings__Promar: connectionString,
          Cloud__AdminKey: adminKey,
          Cloud__PosKey: posKey
        },
        stdio: ['ignore', 'pipe', 'pipe']
      });
      cloudChild.stdout.on('data', chunk => logs.push(`[cloud] ${chunk}`));
      cloudChild.stderr.on('data', chunk => logs.push(`[cloud] ${chunk}`));
      await eventually(async () => (await fetch(`${cloudUrl}/api/health`)).ok, 'Cloud API health');
    }

    async function startPos() {
      posChild = spawn(dotnet, [posDll], {
        cwd: path.dirname(posDll),
        windowsHide: true,
        env: {
          ...process.env,
          Pos__Port: String(posPort),
          Pos__DatabasePath: path.join(testDirectory, 'pos.sqlite3'),
          Pos__LocalKey: localKey,
          Pos__CloudUrl: cloudUrl,
          Pos__CloudKey: posKey,
          Pos__SyncEverySeconds: '3600',
          Pos__KitchenPrinter__IpAddress: '127.0.0.1',
          Pos__KitchenPrinter__Port: String(kitchenPort)
        },
        stdio: ['ignore', 'pipe', 'pipe']
      });
      posChild.stdout.on('data', chunk => logs.push(`[pos] ${chunk}`));
      posChild.stderr.on('data', chunk => logs.push(`[pos] ${chunk}`));
      await eventually(async () => (await fetch(`${posUrl}/api/health`)).ok, 'POS Service health');
    }

    async function api(baseUrl, url, { method = 'GET', key, body, code = 200 } = {}) {
      const headers = { 'Content-Type': 'application/json' };
      if (key) headers['X-Promar-Key'] = key;
      const response = await fetch(baseUrl + url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      const text = await response.text();
      assert.equal(response.status, code, `${method} ${baseUrl}${url} -> expected ${code}, got ${response.status}: ${text}`);
      return text ? JSON.parse(text) : undefined;
    }

    await startCloud();

    // 1. Health, unknown API route, and optional SPA static serving.
    assert.deepEqual(await api(cloudUrl, '/api/health'), { status: 'ok' });
    await api(cloudUrl, '/api/nonexistent', { key: adminKey, code: 404 });
    if (hasBackOfficeDist) {
      const rootRes = await fetch(`${cloudUrl}/`);
      assert.equal(rootRes.status, 200);
      const html = await rootRes.text();
      assert.match(html, /PROMAR Back-office/);
      const scriptMatch = html.match(/src="(\/assets\/[^"]+\.js)"/);
      const styleMatch = html.match(/href="(\/assets\/[^"]+\.css)"/);
      assert.ok(scriptMatch && styleMatch, 'index.html must reference built JS and CSS assets');
      assert.equal((await fetch(`${cloudUrl}${scriptMatch[1]}`)).status, 200);
      assert.equal((await fetch(`${cloudUrl}${styleMatch[1]}`)).status, 200);
      assert.equal((await fetch(`${cloudUrl}/sales`)).status, 200);
    }

    // 2. Role & key authorization checks.
    await api(cloudUrl, '/api/catalog', { code: 401 });
    await api(cloudUrl, '/api/catalog', { key: 'wrong-key', code: 401 });
    await api(cloudUrl, '/api/products', { method: 'POST', key: posKey, body: { name: 'X', category: 'Y', price: 1, sendToKitchen: true, active: true }, code: 401 });
    await api(cloudUrl, '/api/sales', { key: posKey, code: 401 });
    await api(cloudUrl, '/api/sales', { method: 'POST', key: adminKey, body: { id: randomUUID(), tableId: 1, closedAt: new Date().toISOString(), total: 1, paymentMethod: 'cash', lines: [] }, code: 401 });

    // 3. Product validation & CRUD in PostgreSQL.
    await api(cloudUrl, '/api/products', { method: 'POST', key: adminKey, body: { name: '', category: 'Yemək', price: 5, sendToKitchen: true, active: true }, code: 400 });
    await api(cloudUrl, '/api/products', { method: 'POST', key: adminKey, body: { name: 'A'.repeat(141), category: 'Yemək', price: 5, sendToKitchen: true, active: true }, code: 400 });
    await api(cloudUrl, '/api/products', { method: 'POST', key: adminKey, body: { name: 'Kabab', category: 'Yemək', price: 5.123, sendToKitchen: true, active: true }, code: 400 });
    await api(cloudUrl, `/api/products/${randomUUID()}`, { method: 'PUT', key: adminKey, body: { name: 'Yoxdur', category: 'Yemək', price: 5, sendToKitchen: true, active: true }, code: 404 });

    const kabab = await api(cloudUrl, '/api/products', {
      method: 'POST', key: adminKey, code: 201,
      body: { name: 'Lülə kabab', category: 'İsti yeməklər', price: 9.50, sendToKitchen: true, active: true }
    });
    const ayran = await api(cloudUrl, '/api/products', {
      method: 'POST', key: adminKey, code: 201,
      body: { name: 'Ayran', category: 'İçkilər', price: 2.00, sendToKitchen: false, active: true }
    });
    const çay = await api(cloudUrl, '/api/products', {
      method: 'POST', key: adminKey, code: 201,
      body: { name: 'Çay', category: 'İçkilər', price: 3.00, sendToKitchen: false, active: true }
    });

    const updatedKabab = await api(cloudUrl, `/api/products/${kabab.id}`, {
      method: 'PUT', key: adminKey, code: 200,
      body: { name: 'Lülə kabab', category: 'İsti yeməklər', price: 10.50, sendToKitchen: true, active: true }
    });
    assert.equal(updatedKabab.price, 10.50);

    const cloudCatalog = await api(cloudUrl, '/api/catalog', { key: posKey });
    assert.equal(cloudCatalog.length, 3);
    assert.equal(cloudCatalog.find(p => p.id === kabab.id).price, 10.50);

    // 4. Live POS Service syncs catalog from Cloud API, creates order, prints, checks out, and syncs sale back to PostgreSQL.
    await startPos();
    const firstSync = await api(posUrl, '/api/sync', { method: 'POST', key: localKey });
    assert.deepEqual(firstSync, { status: 'synced', products: 3, salesForwarded: 0, syncIssues: 0 });
    const posCatalog = await api(posUrl, '/api/catalog', { key: localKey });
    assert.equal(posCatalog.length, 3);

    await api(posUrl, '/api/orders/3/items', { method: 'POST', key: localKey, body: { productId: kabab.id, delta: 2 } });
    await api(posUrl, '/api/orders/3/items', { method: 'POST', key: localKey, body: { productId: ayran.id, delta: 1 } });
    const kitchenJob = await api(posUrl, '/api/orders/3/kitchen', { method: 'POST', key: localKey });
    assert.equal(kitchenJob.status, 'queued');
    assert.deepEqual(kitchenJob.items, [{ name: 'Lülə kabab', quantity: 2 }]);
    await eventually(() => kitchenReceipts.length === 1, 'kitchen receipt printed');

    const operationId = randomUUID();
    const sale = await api(posUrl, '/api/orders/3/checkout', {
      method: 'POST', key: localKey, body: { paymentMethod: 'card', operationId }
    });
    assert.equal(sale.total, 23.00);

    const secondSync = await api(posUrl, '/api/sync', { method: 'POST', key: localKey });
    assert.deepEqual(secondSync, { status: 'synced', products: 3, salesForwarded: 1, syncIssues: 0 });

    const cloudSales = await api(cloudUrl, '/api/sales', { key: adminKey });
    assert.equal(cloudSales.length, 1);
    assert.equal(cloudSales[0].id, operationId);
    assert.equal(cloudSales[0].tableId, 3);
    assert.equal(cloudSales[0].total, 23.00);
    assert.equal(cloudSales[0].paymentMethod, 'card');
    assert.equal(cloudSales[0].lines.length, 2);

    // 5. Idempotency (200 duplicate) & Conflict (409) & Invalid Total (400) directly on Cloud API.
    const dup = await api(cloudUrl, '/api/sales', { method: 'POST', key: posKey, body: sale, code: 200 });
    assert.deepEqual(dup, { id: operationId, duplicate: true });
    assert.equal((await api(cloudUrl, '/api/sales', { key: adminKey })).length, 1);

    await api(cloudUrl, '/api/sales', {
      method: 'POST', key: posKey, code: 409,
      body: { ...sale, paymentMethod: 'cash' }
    });
    await api(cloudUrl, '/api/sales', {
      method: 'POST', key: posKey, code: 400,
      body: { ...sale, id: randomUUID(), total: 999.99 }
    });

    // 5b. Real 409 conflict on POS sync must not block a subsequent healthy sale from reaching PostgreSQL.
    const conflictId = randomUUID();
    const healthyId = randomUUID();
    await api(cloudUrl, '/api/sales', {
      method: 'POST', key: posKey, code: 201,
      body: {
        id: conflictId,
        tableId: 4,
        closedAt: new Date().toISOString(),
        total: 2.00,
        paymentMethod: 'cash',
        lines: [{ productId: ayran.id, name: ayran.name, quantity: 1, unitPrice: 2.00 }]
      }
    });
    await api(posUrl, '/api/orders/4/items', { method: 'POST', key: localKey, body: { productId: kabab.id, delta: 1 } });
    await api(posUrl, '/api/orders/4/checkout', { method: 'POST', key: localKey, body: { paymentMethod: 'card', operationId: conflictId } });
    await api(posUrl, '/api/orders/5/items', { method: 'POST', key: localKey, body: { productId: çay.id, delta: 1 } });
    await api(posUrl, '/api/orders/5/checkout', { method: 'POST', key: localKey, body: { paymentMethod: 'cash', operationId: healthyId } });

    const conflictSync = await api(posUrl, '/api/sync', { method: 'POST', key: localKey });
    assert.deepEqual(conflictSync, { status: 'pending', products: 3, salesForwarded: 1, syncIssues: 1 });
    const posSyncIssues = await api(posUrl, '/api/sales/sync-issues', { key: localKey });
    assert.equal(posSyncIssues.length, 1);
    assert.equal(posSyncIssues[0].id, conflictId);
    assert.equal(posSyncIssues[0].errorCode, 409);

    const salesAfterConflict = await api(cloudUrl, '/api/sales', { key: adminKey });
    assert.equal(salesAfterConflict.length, 3);
    assert.ok(salesAfterConflict.some(s => s.id === healthyId), 'healthy sale must reach PostgreSQL despite earlier 409');

    // 5c. Sales pagination, date filtering, and invalid query validation.
    const page1 = await api(cloudUrl, '/api/sales?limit=1&offset=0', { key: adminKey });
    const page2 = await api(cloudUrl, '/api/sales?limit=1&offset=1', { key: adminKey });
    assert.equal(page1.length, 1);
    assert.equal(page2.length, 1);
    assert.notEqual(page1[0].id, page2[0].id);

    const pastIso = encodeURIComponent(new Date(Date.now() - 60_000).toISOString());
    const futureIso = encodeURIComponent(new Date(Date.now() + 60_000).toISOString());
    const farFutureIso = encodeURIComponent(new Date(Date.now() + 120_000).toISOString());
    assert.equal((await api(cloudUrl, `/api/sales?from=${pastIso}&to=${futureIso}`, { key: adminKey })).length, 3);
    assert.equal((await api(cloudUrl, `/api/sales?from=${futureIso}&to=${farFutureIso}`, { key: adminKey })).length, 0);

    await api(cloudUrl, '/api/sales?limit=0', { key: adminKey, code: 400 });
    await api(cloudUrl, '/api/sales?limit=1001', { key: adminKey, code: 400 });
    await api(cloudUrl, '/api/sales?offset=-1', { key: adminKey, code: 400 });
    await api(cloudUrl, `/api/sales?from=${futureIso}&to=${pastIso}`, { key: adminKey, code: 400 });

    // 6. Restart Cloud API against same PostgreSQL DB to verify schema idempotency & persistence.
    await finishProcess(cloudChild);
    cloudChild = undefined;
    await startCloud();
    assert.equal((await api(cloudUrl, '/api/catalog', { key: adminKey })).length, 3);
    assert.equal((await api(cloudUrl, '/api/sales', { key: adminKey })).length, 3);
    assert.equal(çay.name, 'Çay');

    console.log(`PASS: Cloud API + PostgreSQL + POS Service E2E (auth, CRUD, catalog sync, kitchen print, sale upload, 200 duplicate, 409 conflict, restart${hasBackOfficeDist ? ', Back-office static SPA' : ''}).`);
  } catch (error) {
    console.error(logs.join(''));
    throw error;
  } finally {
    await finishProcess(posChild);
    await finishProcess(cloudChild);
    await finishProcess(pgChild, 'SIGINT');
    await close(kitchen);
    await rm(testDirectory, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
