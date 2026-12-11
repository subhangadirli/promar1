const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomBytes, randomUUID } = require('node:crypto');
const { existsSync } = require('node:fs');
const { mkdir, mkdtemp, rm } = require('node:fs/promises');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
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

    async function api(baseUrl, url, { method = 'GET', key, token, session, cookie, headers: extraHeaders, body, code = 200, raw = false } = {}) {
      const headers = { 'Content-Type': 'application/json', ...(extraHeaders || {}) };
      if (key) headers['X-Promar-Key'] = key;
      if (token) headers.Authorization = `Bearer ${token}`;
      if (session) headers['X-Promar-Session'] = session;
      if (cookie) headers.Cookie = cookie;
      const response = await fetch(baseUrl + url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      const text = await response.text();
      assert.equal(response.status, code, `${method} ${baseUrl}${url} -> expected ${code}, got ${response.status}: ${text}`);
      const json = text ? JSON.parse(text) : undefined;
      return raw ? { json, response } : json;
    }

    await startCloud();

    // 1. Health, auth status, unknown API route, and optional SPA static serving.
    assert.deepEqual(await api(cloudUrl, '/api/health'), { status: 'ok' });
    assert.deepEqual(await api(cloudUrl, '/api/auth/status'), { setupRequired: true });
    await api(cloudUrl, '/api/auth/me', { code: 401 });
    await api(cloudUrl, '/api/auth/setup', {
      method: 'POST', code: 401,
      body: { employeeName: 'Unauthorized', login: 'badadmin', password: 'Password12345!' }
    });
    const bootstrapRes = await api(cloudUrl, '/api/auth/setup', {
      method: 'POST', key: adminKey, code: 201, raw: true,
      body: { employeeName: 'Sistem Administratoru', login: 'admin', password: 'AdminPassword123!' }
    });
    const adminSession = bootstrapRes.json;
    assert.ok(adminSession.token && adminSession.user.login === 'admin');
    assert.ok(adminSession.user.permissions.includes('bo.employees'));
    const adminSetCookie = bootstrapRes.response.headers.get('set-cookie') || '';
    assert.match(adminSetCookie, /promar_session=/);
    assert.match(adminSetCookie, /httponly/i);
    assert.match(adminSetCookie, /samesite=strict/i);
    assert.deepEqual(await api(cloudUrl, '/api/auth/status'), { setupRequired: false });
    await api(cloudUrl, '/api/auth/setup', {
      method: 'POST', key: adminKey, code: 409,
      body: { employeeName: 'Second Admin', login: 'admin2', password: 'AdminPassword123!' }
    });
    const me = await api(cloudUrl, '/api/auth/me', { token: adminSession.token });
    assert.equal(me.login, 'admin');
    const adminToken = adminSession.token;
    await api(cloudUrl, '/api/nonexistent', { token: adminToken, code: 404 });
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

    // 3b. Personnel & Roles CRUD, validation, secret hashing, and POS staff snapshot.
    const allPermissions = await api(cloudUrl, '/api/permissions', { key: adminKey });
    assert.ok(allPermissions.includes('pos.cancel_sent_item'));
    assert.ok(allPermissions.includes('pos.approve_cancel'));
    assert.ok(allPermissions.includes('bo.employees'));

    await api(cloudUrl, '/api/roles', { method: 'POST', key: posKey, body: { name: 'X', permissions: [] }, code: 401 });
    await api(cloudUrl, '/api/roles', { method: 'POST', key: adminKey, body: { name: 'Bad', permissions: ['invalid.key'] }, code: 400 });

    const waiterRole = await api(cloudUrl, '/api/roles', {
      method: 'POST', key: adminKey, code: 201,
      body: { name: 'Ofisiant', permissions: ['pos.hall', 'pos.order'] }
    });
    const managerRole = await api(cloudUrl, '/api/roles', {
      method: 'POST', key: adminKey, code: 201,
      body: { name: 'Menecer', permissions: ['pos.hall', 'pos.order', 'pos.cancel_sent_item', 'pos.approve_cancel', 'bo.products', 'bo.employees', 'bo.users', 'bo.roles'] }
    });
    await api(cloudUrl, '/api/roles', { method: 'POST', key: adminKey, body: { name: 'ofisiant', permissions: [] }, code: 409 });

    const empWaiter = await api(cloudUrl, '/api/employees', {
      method: 'POST', key: adminKey, code: 201,
      body: { name: 'Elvin Məmmədov', job: 'Ofisiant', department: 'Zal', phone: '+994501112233', active: true }
    });
    const empManager = await api(cloudUrl, '/api/employees', {
      method: 'POST', key: adminKey, code: 201,
      body: { name: 'Nigar Əliyeva', job: 'Menecer', department: 'İdarəetmə', phone: '+994502223344', active: true }
    });
    const empAccountant = await api(cloudUrl, '/api/employees', {
      method: 'POST', key: adminKey, code: 201,
      body: { name: 'Rəşad Kərimov', job: 'Mühasib', department: 'İdarəetmə', phone: '', active: true }
    });
    assert.ok(empWaiter.serial >= 1 && empManager.serial > empWaiter.serial);

    await api(cloudUrl, '/api/users', {
      method: 'POST', key: adminKey, code: 400,
      body: { employeeId: empWaiter.id, roleId: waiterRole.id, accessMode: 'pos', pin: '12ab', active: true }
    });
    await api(cloudUrl, '/api/users', {
      method: 'POST', key: adminKey, code: 400,
      body: { employeeId: empAccountant.id, roleId: managerRole.id, accessMode: 'backoffice', login: 'bo_only', password: 'short', active: true }
    });

    const userWaiter = await api(cloudUrl, '/api/users', {
      method: 'POST', key: adminKey, code: 201,
      body: { employeeId: empWaiter.id, roleId: waiterRole.id, accessMode: 'pos', pin: '1234', active: true }
    });
    assert.equal(userWaiter.hasPin, true);
    assert.equal(userWaiter.hasPassword, false);
    assert.equal(userWaiter.login, '');
    assert.doesNotMatch(JSON.stringify(userWaiter), /1234|pinHash|passwordHash/i);

    await api(cloudUrl, '/api/users', {
      method: 'POST', key: adminKey, code: 409,
      body: { employeeId: empManager.id, roleId: managerRole.id, accessMode: 'both', login: 'manager1', password: 'ManagerPassword1!', pin: '1234', active: true }
    });

    const userManager = await api(cloudUrl, '/api/users', {
      method: 'POST', key: adminKey, code: 201,
      body: { employeeId: empManager.id, roleId: managerRole.id, accessMode: 'both', login: 'manager1', password: 'ManagerPassword1!', pin: '9876', active: true }
    });
    assert.equal(userManager.hasPin, true);
    assert.equal(userManager.hasPassword, true);
    assert.doesNotMatch(JSON.stringify(userManager), /9876|ManagerPassword1!|pinHash|passwordHash/i);

    const userBackOfficeOnly = await api(cloudUrl, '/api/users', {
      method: 'POST', token: adminToken, code: 201,
      body: { employeeId: empAccountant.id, roleId: managerRole.id, accessMode: 'backoffice', login: 'accountant', password: 'AccountantPassword1!', active: true }
    });
    assert.equal(userBackOfficeOnly.hasPin, false);
    assert.equal(userBackOfficeOnly.hasPassword, true);

    // 3c. Back-office login, cookie CSRF guard, role permission enforcement (403), logout, and rate-limiting.
    const limitedRole = await api(cloudUrl, '/api/roles', {
      method: 'POST', token: adminToken, code: 201,
      body: { name: 'Kataloq Baxıcısı', permissions: ['bo.products'] }
    });
    const empViewer = await api(cloudUrl, '/api/employees', {
      method: 'POST', token: adminToken, code: 201,
      body: { name: 'Aysel Vəliyeva', job: 'Operator', department: 'İdarəetmə', phone: '', active: true }
    });
    const userViewer = await api(cloudUrl, '/api/users', {
      method: 'POST', token: adminToken, code: 201,
      body: { employeeId: empViewer.id, roleId: limitedRole.id, accessMode: 'backoffice', login: 'viewer', password: 'ViewerPassword1!', active: true }
    });
    assert.equal(userViewer.login, 'viewer');

    await api(cloudUrl, '/api/auth/login', { method: 'POST', code: 401, body: { login: 'viewer', password: 'WrongPassword1!' } });
    const viewerLogin = await api(cloudUrl, '/api/auth/login', {
      method: 'POST', code: 200, raw: true,
      body: { login: 'viewer', password: 'ViewerPassword1!' }
    });
    const viewerToken = viewerLogin.json.token;
    const viewerCookie = (viewerLogin.response.headers.get('set-cookie') || '').split(';')[0];
    assert.ok(viewerCookie.startsWith('promar_session='));

    // Viewer has bo.products (allowed), but lacks bo.employees / bo.users / bo.roles / bo.report-sales (403 Forbidden!).
    assert.equal((await api(cloudUrl, '/api/catalog', { token: viewerToken })).length, 3);
    await api(cloudUrl, '/api/employees', { token: viewerToken, code: 403 });
    await api(cloudUrl, '/api/users', { token: viewerToken, code: 403 });
    await api(cloudUrl, '/api/roles', { token: viewerToken, code: 403 });
    await api(cloudUrl, '/api/sales', { token: viewerToken, code: 403 });

    // Cookie-authenticated mutation without X-Promar-Client header must be rejected with 403 (CSRF guard).
    await api(cloudUrl, '/api/products', {
      method: 'POST', cookie: viewerCookie, code: 403,
      body: { name: 'CSRF Test', category: 'Test', price: 1, sendToKitchen: false, active: true }
    });

    // Logout immediately invalidates session token.
    await api(cloudUrl, '/api/auth/logout', { method: 'POST', token: viewerToken, code: 204 });
    await api(cloudUrl, '/api/catalog', { token: viewerToken, code: 401 });

    // Deactivating a user revokes active sessions immediately.
    const managerLogin = await api(cloudUrl, '/api/auth/login', {
      method: 'POST', code: 200,
      body: { login: 'manager1', password: 'ManagerPassword1!' }
    });
    assert.equal((await api(cloudUrl, '/api/employees', { token: managerLogin.token })).length, 5);
    await api(cloudUrl, `/api/users/${userManager.id}`, {
      method: 'PUT', token: adminToken, code: 200,
      body: { employeeId: empManager.id, roleId: managerRole.id, accessMode: 'both', login: 'manager1', active: false }
    });
    await api(cloudUrl, '/api/employees', { token: managerLogin.token, code: 401 });
    await api(cloudUrl, `/api/users/${userManager.id}`, {
      method: 'PUT', token: adminToken, code: 200,
      body: { employeeId: empManager.id, roleId: managerRole.id, accessMode: 'both', login: 'manager1', active: true }
    });

    // Brute-force login rate limiter blocks after 10 consecutive failures with 429.
    for (let i = 0; i < 10; i++) {
      await api(cloudUrl, '/api/auth/login', { method: 'POST', code: 401, body: { login: 'nonexistent_user', password: 'WrongPassword1!' } });
    }
    const blockedRes = await api(cloudUrl, '/api/auth/login', {
      method: 'POST', code: 429, raw: true,
      body: { login: 'nonexistent_user', password: 'WrongPassword1!' }
    });
    assert.ok(Number(blockedRes.response.headers.get('retry-after')) >= 1);

    await api(cloudUrl, `/api/users/${userViewer.id}`, { method: 'DELETE', token: adminToken, code: 204 });
    await api(cloudUrl, `/api/employees/${empViewer.id}`, { method: 'DELETE', token: adminToken, code: 204 });
    await api(cloudUrl, `/api/roles/${limitedRole.id}`, { method: 'DELETE', token: adminToken, code: 204 });

    // Keep existing secrets when omitted on update, and protect referenced rows on delete.
    const updatedWaiter = await api(cloudUrl, `/api/users/${userWaiter.id}`, {
      method: 'PUT', key: adminKey, code: 200,
      body: { employeeId: empWaiter.id, roleId: waiterRole.id, accessMode: 'pos', active: true }
    });
    assert.equal(updatedWaiter.hasPin, true);
    await api(cloudUrl, `/api/employees/${empWaiter.id}`, { method: 'DELETE', key: adminKey, code: 409 });
    await api(cloudUrl, `/api/roles/${waiterRole.id}`, { method: 'DELETE', key: adminKey, code: 409 });

    await api(cloudUrl, '/api/pos/staff', { key: adminKey, code: 401 });
    const posStaffSnapshot = await api(cloudUrl, '/api/pos/staff', { key: posKey });
    assert.equal(posStaffSnapshot.roles.length, 3); // Administrator + Ofisiant + Menecer
    assert.equal(posStaffSnapshot.users.length, 2, 'backoffice-only user must not sync to POS');
    assert.ok(posStaffSnapshot.users.every(u => u.pinHash.startsWith('pbkdf2-sha256$')));
    assert.doesNotMatch(JSON.stringify(posStaffSnapshot), /1234|9876|ManagerPassword1!|AccountantPassword1!|passwordHash/i);

    // 4. Live POS Service syncs catalog + staff from Cloud API, creates order, prints, checks out, and syncs sale back to PostgreSQL.
    await startPos();
    const firstSync = await api(posUrl, '/api/sync', { method: 'POST', key: localKey });
    assert.deepEqual(firstSync, { status: 'synced', products: 3, salesForwarded: 0, syncIssues: 0, staff: 2, cancellationsForwarded: 0 });
    const posCatalog = await api(posUrl, '/api/catalog', { key: localKey });
    assert.equal(posCatalog.length, 3);
    const posStaff = await api(posUrl, '/api/staff', { key: localKey });
    assert.equal(posStaff.length, 2);
    assert.equal(posStaff.some(u => u.employeeName === 'Nigar Əliyeva' && u.permissions.includes('pos.approve_cancel')), true);
    assert.doesNotMatch(JSON.stringify(posStaff), /pinHash|pbkdf2|1234|9876/i);

    // Verify SQLite stores only PBKDF2 hashes, never plaintext PINs.
    const posDb = new DatabaseSync(path.join(testDirectory, 'pos.sqlite3'));
    try {
      const storedPins = posDb.prepare('SELECT pin_hash FROM pos_users').all();
      assert.equal(storedPins.length, 2);
      assert.ok(storedPins.every(row => row.pin_hash.startsWith('pbkdf2-sha256$') && !row.pin_hash.includes('1234') && !row.pin_hash.includes('9876')));
    } finally {
      posDb.close();
    }

    // 4b. POS waiter PIN login, table attribution, order, kitchen print, checkout, and waiterId cloud sync.
    await api(posUrl, '/api/orders/3/items', { method: 'POST', key: localKey, body: { productId: kabab.id, delta: 1 }, code: 401 });
    const waiterPin = await api(posUrl, '/api/auth/pin', { method: 'POST', key: localKey, body: { pin: '1234' } });
    assert.equal(waiterPin.user.userId, userWaiter.id);
    assert.equal(waiterPin.user.employeeName, 'Elvin Məmmədov');
    const posSession = waiterPin.token;

    await api(posUrl, '/api/orders/3/items', { method: 'POST', key: localKey, session: posSession, body: { productId: kabab.id, delta: 2 } });
    await api(posUrl, '/api/orders/3/items', { method: 'POST', key: localKey, session: posSession, body: { productId: ayran.id, delta: 1 } });
    const table3 = (await api(posUrl, '/api/tables', { key: localKey, session: posSession })).find(t => t.id === 3);
    assert.equal(table3.waiterId, userWaiter.id);
    assert.equal(table3.waiterName, 'Elvin Məmmədov');

    const kitchenJob = await api(posUrl, '/api/orders/3/kitchen', { method: 'POST', key: localKey, session: posSession });
    assert.equal(kitchenJob.status, 'queued');
    assert.deepEqual(kitchenJob.items, [{ name: 'Lülə kabab', quantity: 2 }]);
    await eventually(() => kitchenReceipts.length === 1, 'kitchen receipt printed');
    assert.match(kitchenReceipts[0].toString('ascii'), /Ofisiant: Elvin/);

    const operationId = randomUUID();
    const sale = await api(posUrl, '/api/orders/3/checkout', {
      method: 'POST', key: localKey, session: posSession, body: { paymentMethod: 'card', operationId }
    });
    assert.equal(sale.total, 23.00);
    assert.equal(sale.waiterId, userWaiter.id);
    assert.equal(sale.waiterName, 'Elvin Məmmədov');

    const secondSync = await api(posUrl, '/api/sync', { method: 'POST', key: localKey });
    assert.deepEqual(secondSync, { status: 'synced', products: 3, salesForwarded: 1, syncIssues: 0, staff: 2, cancellationsForwarded: 0 });

    const cloudSales = await api(cloudUrl, '/api/sales', { token: adminToken });
    assert.equal(cloudSales.length, 1);
    assert.equal(cloudSales[0].id, operationId);
    assert.equal(cloudSales[0].tableId, 3);
    assert.equal(cloudSales[0].total, 23.00);
    assert.equal(cloudSales[0].paymentMethod, 'card');
    assert.equal(cloudSales[0].waiterId, userWaiter.id);
    assert.equal(cloudSales[0].waiterName, 'Elvin Məmmədov');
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
    await api(posUrl, '/api/orders/4/items', { method: 'POST', key: localKey, session: posSession, body: { productId: kabab.id, delta: 1 } });
    await api(posUrl, '/api/orders/4/checkout', { method: 'POST', key: localKey, session: posSession, body: { paymentMethod: 'card', operationId: conflictId } });
    await api(posUrl, '/api/orders/5/items', { method: 'POST', key: localKey, session: posSession, body: { productId: çay.id, delta: 1 } });
    await api(posUrl, '/api/orders/5/checkout', { method: 'POST', key: localKey, session: posSession, body: { paymentMethod: 'cash', operationId: healthyId } });

    const conflictSync = await api(posUrl, '/api/sync', { method: 'POST', key: localKey });
    assert.deepEqual(conflictSync, { status: 'pending', products: 3, salesForwarded: 1, syncIssues: 1, staff: 2, cancellationsForwarded: 0 });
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

    // 5d. P2-4: Sent-item cancellation with manager PIN approval, whole-order cancellation, kitchen slip, and PostgreSQL audit sync.
    await api(posUrl, '/api/orders/8/items', { method: 'POST', key: localKey, session: posSession, body: { productId: kabab.id, delta: 2 } });
    await api(posUrl, '/api/orders/8/items', { method: 'POST', key: localKey, session: posSession, body: { productId: ayran.id, delta: 1 } });
    await api(posUrl, '/api/orders/8/kitchen', { method: 'POST', key: localKey, session: posSession });
    await eventually(() => kitchenReceipts.length === 2, 'table 8 kitchen receipt');

    // Waiter (Elvin, no pos.cancel_sent_item) fails without manager PIN (403) and succeeds with Nigar's manager PIN (9876).
    await api(posUrl, `/api/orders/8/items/${kabab.id}/cancel`, {
      method: 'POST', key: localKey, session: posSession, code: 403,
      body: { quantity: 1, reason: 'Müştəri imtina etdi' }
    });
    const cancelledLine = await api(posUrl, `/api/orders/8/items/${kabab.id}/cancel`, {
      method: 'POST', key: localKey, session: posSession, code: 200,
      body: { quantity: 1, reason: 'Müştəri imtina etdi', managerPin: '9876' }
    });
    assert.equal(cancelledLine.audit.actorUserId, userWaiter.id);
    assert.equal(cancelledLine.audit.approverUserId, userManager.id);
    assert.equal(cancelledLine.audit.approverName, 'Nigar Əliyeva');
    assert.equal(cancelledLine.audit.totalAmount, 10.50);
    await eventually(() => kitchenReceipts.length === 3, 'table 8 kitchen cancellation receipt');
    assert.match(kitchenReceipts[2].toString('ascii'), /Metbex legvi/i);
    assert.match(kitchenReceipts[2].toString('ascii'), /Tesdiq: Nigar/);

    const managerPosPin = await api(posUrl, '/api/auth/pin', { method: 'POST', key: localKey, body: { pin: '9876' } });
    const cancelledOrder = await api(posUrl, '/api/orders/8/cancel-order', {
      method: 'POST', key: localKey, session: managerPosPin.token, code: 200,
      body: { reason: 'Qonaq getdi' }
    });
    assert.equal(cancelledOrder.audit.kind, 'order');
    assert.equal(cancelledOrder.audit.approverUserId, null);
    assert.equal(cancelledOrder.order.lines.length, 0);
    await eventually(() => kitchenReceipts.length === 4, 'table 8 order cancellation receipt');

    const auditSync = await api(posUrl, '/api/sync', { method: 'POST', key: localKey });
    assert.equal(auditSync.cancellationsForwarded, 2);

    const cloudCancels = await api(cloudUrl, '/api/cancellations', { token: adminToken });
    assert.equal(cloudCancels.length, 2);
    assert.ok(cloudCancels.some(c => c.id === cancelledLine.audit.id && c.approverName === 'Nigar Əliyeva'));
    assert.ok(cloudCancels.some(c => c.id === cancelledOrder.audit.id && c.kind === 'order'));

    // Cloud cancellations idempotency (200 duplicate) and conflict (409).
    const dupCancel = await api(cloudUrl, '/api/cancellations', {
      method: 'POST', key: posKey, code: 200, body: cancelledLine.audit
    });
    assert.deepEqual(dupCancel, { id: cancelledLine.audit.id, duplicate: true });
    await api(cloudUrl, '/api/cancellations', {
      method: 'POST', key: posKey, code: 409,
      body: { ...cancelledLine.audit, reason: 'Dəyişdirilmiş səbəb' }
    });

    // 5e. P4-1: Extended product fields (serial, artikul, type, unit, warehouse, printer, photo, recipe), soft-delete & group CRUD/reorder.
    const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0S8AAAAASUVORK5CYII=';
    await api(cloudUrl, '/api/products', {
      method: 'POST', token: adminToken, code: 400,
      body: { name: 'Bad Photo', category: 'Test', price: 1, sendToKitchen: false, active: true, photo: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }
    });
    const emptyGroup = await api(cloudUrl, '/api/product-groups', {
      method: 'POST', token: adminToken, code: 201,
      body: { name: 'P4 Şorbalar', printer: 'kitchen' }
    });
    assert.equal(emptyGroup.name, 'P4 Şorbalar');
    assert.equal(emptyGroup.printer, 'kitchen');
    assert.equal(emptyGroup.productCount, 0);

    const richProd = await api(cloudUrl, '/api/products', {
      method: 'POST', token: adminToken, code: 201,
      body: {
        name: 'Düşbərə', category: 'P4 Şorbalar', price: 7.50, sendToKitchen: true, active: true,
        artikul: 'SRB-001', productType: 'İstehsal', unit: 'porsiya', warehouse: 'Mətbəx anbarı',
        printer: 'kitchen', photo: tinyPng,
        recipe: [{ name: 'Quzu əti', unit: 'qram', brutto: '120', netto: '100' }]
      }
    });
    assert.ok(richProd.serial >= 4);
    assert.equal(richProd.artikul, 'SRB-001');
    assert.equal(richProd.productType, 'İstehsal');
    assert.equal(richProd.hasPhoto, true);
    assert.equal(richProd.photo, tinyPng);
    assert.equal(richProd.recipe.length, 1);

    // /api/catalog omits base64 photo by default (keeps POS sync lightweight), while /api/products/{id} returns full photo.
    const catalogSlim = await api(cloudUrl, '/api/catalog', { token: adminToken });
    const slimRich = catalogSlim.find(p => p.id === richProd.id);
    assert.equal(slimRich.hasPhoto, true);
    assert.equal(slimRich.photo, null);
    const fullRich = await api(cloudUrl, `/api/products/${richProd.id}`, { token: adminToken });
    assert.equal(fullRich.photo, tinyPng);

    // Non-empty group cannot be deleted (409), renaming group updates its products atomically, reordering persists.
    await api(cloudUrl, `/api/product-groups/${emptyGroup.id}`, { method: 'DELETE', token: adminToken, code: 409 });
    const renamedGroup = await api(cloudUrl, `/api/product-groups/${emptyGroup.id}`, {
      method: 'PUT', token: adminToken, code: 200,
      body: { name: 'P4 İsti Şorbalar', printer: 'bar' }
    });
    assert.equal(renamedGroup.name, 'P4 İsti Şorbalar');
    assert.equal(renamedGroup.productCount, 1);
    assert.equal((await api(cloudUrl, `/api/products/${richProd.id}`, { token: adminToken })).category, 'P4 İsti Şorbalar');

    const groupsBeforeOrder = await api(cloudUrl, '/api/product-groups', { token: adminToken });
    const reversedIds = [...groupsBeforeOrder].reverse().map(g => g.id);
    const groupsAfterOrder = await api(cloudUrl, '/api/product-groups/order', {
      method: 'PUT', token: adminToken, code: 200, body: { ids: reversedIds }
    });
    assert.deepEqual(groupsAfterOrder.map(g => g.id), reversedIds);

    // Deleting product tombstones it (serial never reused) and makes group empty so it can now be deleted.
    await api(cloudUrl, `/api/products/${richProd.id}`, { method: 'DELETE', token: adminToken, code: 204 });
    await api(cloudUrl, `/api/products/${richProd.id}`, { token: adminToken, code: 404 });
    await api(cloudUrl, `/api/product-groups/${emptyGroup.id}`, { method: 'DELETE', token: adminToken, code: 204 });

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
