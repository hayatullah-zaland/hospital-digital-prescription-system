import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { initializeAdmin } from '../services/initialAdmin.js';

// جلا موقتي DB کاروو؛ د کاروونکي .env او عادي ډیټابېس نه لولو.
let folder, mongo, server, baseUrl, mongoUri;
const password = 'FictionalDeployPass123!';
const environmentKeys = ['NODE_ENV', 'JWT_SECRET', 'BOOTSTRAP_ADMIN_NAME', 'BOOTSTRAP_ADMIN_EMAIL', 'BOOTSTRAP_ADMIN_PASSWORD'];
const previous = {};

before(async () => {
  for (const key of environmentKeys) previous[key] = process.env[key];
  process.env.NODE_ENV = 'production';
  process.env.JWT_SECRET = 'fictional-deployment-test-secret-only';
  for (const key of environmentKeys.slice(2)) delete process.env[key];
  folder = await mkdtemp(path.join(tmpdir(), 'hospital-rx-deploy-'));
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  mongo = spawn(process.env.MONGOD_BINARY || 'mongod', [
    '--dbpath', folder, '--bind_ip', '127.0.0.1', '--port', String(port),
    '--quiet', '--logpath', path.join(folder, 'mongod.log'),
  ], { windowsHide: true, stdio: 'ignore' });
  await once(mongo, 'spawn');
  mongoUri = 'mongodb://127.0.0.1:' + port + '/hospital_rx_deployment_tests';
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 15000 });
  await User.init();
  const { default: app } = await import('../app.js');
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = 'http://127.0.0.1:' + server.address().port;
}, { timeout: 30000 });

after(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
  await mongoose.disconnect();
  if (mongo?.pid && mongo.exitCode === null) {
    const exited = once(mongo, 'exit');
    mongo.kill();
    await exited;
  }
  if (folder) {
    assert.equal(path.dirname(path.resolve(folder)), path.resolve(tmpdir()));
    assert.ok(path.basename(folder).startsWith('hospital-rx-deploy-'));
    await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  for (const key of environmentKeys) {
    if (previous[key] === undefined) delete process.env[key];
    else process.env[key] = previous[key];
  }
});

test('production serves the built React entry for direct links and caches only hashed assets', async () => {
  const index = await readFile(new URL('../../frontend/dist/index.html', import.meta.url), 'utf8');
  for (const route of ['/', '/login', '/patients', '/prescriptions/000000000000000000000001']) {
    const response = await fetch(baseUrl + route);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(await response.text(), index);
    assert.equal(response.headers.get('x-powered-by'), null);
    assert.ok(response.headers.get('content-security-policy'));
  }
  const asset = index.match(/src="(\/assets\/[^\"]+\.js)"/)[1];
  const response = await fetch(baseUrl + asset);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /javascript/);
  assert.match(response.headers.get('cache-control'), /immutable/);
});

test('production keeps APIs protected and missing API or file paths do not become React HTML', async () => {
  const guest = await fetch(baseUrl + '/api/auth/me');
  assert.equal(guest.status, 401);
  for (const route of ['/api/not-a-route', '/api/auth/signup']) {
    const response = await fetch(baseUrl + route);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { message: 'API route not found' });
  }
  for (const route of ['/assets/missing.js', '/backend/.env', '/backend/server.js', '/render.yaml']) {
    const response = await fetch(baseUrl + route);
    assert.equal(response.status, 404);
  }
  assert.equal((await fetch(baseUrl + '/patients', { method: 'POST' })).status, 404);
});

test('health checks report database readiness and no connection details', async () => {
  const ready = await fetch(baseUrl + '/healthz');
  assert.equal(ready.status, 200);
  assert.equal(ready.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await ready.json(), { status: 'ready' });
  await mongoose.disconnect();
  try {
    const offline = await fetch(baseUrl + '/healthz');
    assert.equal(offline.status, 503);
    assert.deepEqual(await offline.json(), { status: 'unavailable' });
  } finally {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 15000 });
  }
});

test('initial administrator setup is optional and rejects incomplete or invalid credentials', async () => {
  assert.equal(await initializeAdmin(), false);
  assert.equal(await User.countDocuments(), 0);
  process.env.BOOTSTRAP_ADMIN_NAME = 'Fictional Administrator';
  await assert.rejects(initializeAdmin(), /Check BOOTSTRAP_ADMIN/);
  process.env.BOOTSTRAP_ADMIN_EMAIL = 'not-an-email';
  process.env.BOOTSTRAP_ADMIN_PASSWORD = password;
  await assert.rejects(initializeAdmin(), /Check BOOTSTRAP_ADMIN/);
  process.env.BOOTSTRAP_ADMIN_EMAIL = 'admin@example.test';
  process.env.BOOTSTRAP_ADMIN_PASSWORD = 'short';
  await assert.rejects(initializeAdmin(), /Check BOOTSTRAP_ADMIN/);
  assert.equal(await User.countDocuments(), 0);
});

test('empty database gets one hashed administrator who can login on the first request', async () => {
  process.env.BOOTSTRAP_ADMIN_NAME = '  Fictional Administrator  ';
  process.env.BOOTSTRAP_ADMIN_EMAIL = '  Admin@Example.Test  ';
  process.env.BOOTSTRAP_ADMIN_PASSWORD = password;
  assert.equal(await initializeAdmin(), true);
  const stored = await User.findOne().select('+password');
  assert.equal(stored.name, 'Fictional Administrator');
  assert.equal(stored.email, 'admin@example.test');
  assert.equal(stored.role, 'hospital_admin');
  assert.notEqual(stored.password, password);
  assert.equal(await bcrypt.compare(password, stored.password), true);
  const login = await fetch(baseUrl + '/api/auth/signin', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: stored.email, password, role: 'hospital_admin' }),
  });
  assert.equal(login.status, 200);
  const data = await login.json();
  assert.equal(data.user.role, 'hospital_admin');
  assert.equal(data.user.password, undefined);
  const me = await fetch(baseUrl + '/api/auth/me', { headers: { Authorization: 'Bearer ' + data.token } });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.id, stored.id);
});

test('redeployment never resets existing users or provisions another administrator', async () => {
  const original = await User.findOne().select('+password');
  process.env.BOOTSTRAP_ADMIN_EMAIL = 'another@example.test';
  process.env.BOOTSTRAP_ADMIN_PASSWORD = 'AnotherFictionalPass123!';
  assert.equal(await initializeAdmin(), false);
  assert.equal(await User.countDocuments(), 1);
  const current = await User.findById(original._id).select('+password');
  assert.equal(current.password, original.password);
  assert.equal(current.email, original.email);
});

test('public production login attempts are rate limited', async () => {
  for (let attempt = 0; attempt < 21; attempt++) {
    const response = await fetch(baseUrl + '/api/auth/signin', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '192.0.2.99' },
      body: JSON.stringify({ email: 'missing@example.test', password, role: 'hospital_admin' }),
    });
    assert.equal(response.status, attempt < 20 ? 401 : 429);
    if (attempt === 20) {
      assert.ok(response.headers.get('retry-after'));
      assert.deepEqual(await response.json(), { message: 'Too many attempts. Please try again later.' });
    }
  }
});

test('server startup uses the hosting port and serves the production build without loading local secrets', async () => {
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const child = spawn(process.execPath, ['server.js'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    windowsHide: true, stdio: 'ignore',
    env: {
      ...process.env, PORT: String(port), MONGO_URI: mongoUri,
      DOTENV_CONFIG_PATH: path.join(folder, 'no-local-env'),
      BOOTSTRAP_ADMIN_NAME: '', BOOTSTRAP_ADMIN_EMAIL: '', BOOTSTRAP_ADMIN_PASSWORD: '',
    },
  });
  try {
    await once(child, 'spawn');
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      assert.equal(child.exitCode, null, 'Server exited before becoming ready');
      try {
        const response = await fetch('http://127.0.0.1:' + port + '/healthz');
        if (response.status === 200) { ready = true; break; }
      } catch { /* Startup د DB او indexes چمتو کېدو ته انتظار کوي. */ }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.equal(ready, true);
    const response = await fetch('http://127.0.0.1:' + port + '/login');
    assert.equal(response.status, 200);
    assert.match(await response.text(), /<div id="root"><\/div>/);
  } finally {
    if (child.pid && child.exitCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
  }
});
