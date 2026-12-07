import { z } from 'zod';
import { baseApp, finishApp, Problem, validate } from '../../../shared/http.mjs';
import { authenticate, adminOnly, issueToken, verifyPassword } from '../../../shared/security.mjs';
import { addSwagger } from '../../../shared/swagger.mjs';
import { initStore, existingOrder, saveOrder, serialize } from './store.mjs';
import { MenuClient } from './menu-client.mjs';
export function createOrderApp({ db, config, menuClient, brokerHealth = () => false, docs = false }) {
  initStore(db, config);
  const client = menuClient || new MenuClient({ db, config });
  const app = baseApp('order-service', db, () => ({ broker: brokerHealth() }));
  const auth = authenticate(config);
  const loginAttempts = new Map();
  app.post('/api/v1/auth/login', (req, res) => {
    const body = validate(z.object({ username: z.string().min(1).max(64), password: z.string().min(1).max(128) }).strict(), req.body);
    const now = Date.now();
    for (const [key, value] of loginAttempts) if (value.until < now) loginAttempts.delete(key);
    const key = req.ip;
    const attempts = loginAttempts.get(key) || { count: 0, until: now + 60000 };
    if (attempts.count >= 10) { res.set('Retry-After', String(Math.ceil((attempts.until - now) / 1000))); throw new Problem(429, 'LOGIN_RATE_LIMITED', 'Terlalu banyak percobaan login. Tunggu satu menit.'); }
    const user = db.prepare('SELECT * FROM users WHERE username=?').get(body.username);
    // Verify a real hash even for unknown accounts to reduce username timing leakage.
    const check = user || db.prepare('SELECT * FROM users WHERE username=?').get('mahasiswa');
    const valid = verifyPassword(body.password, check.password_hash);
    if (!user || !valid) { attempts.count++; loginAttempts.set(key, attempts); throw new Problem(401, 'LOGIN_FAILED', 'Username atau password salah'); }
    loginAttempts.delete(key);
    res.set('Cache-Control', 'no-store').json({ access_token: issueToken(user, config.jwtSecret), token_type: 'Bearer', expires_in: 3600, role: user.role });
  });
  app.get('/api/v1/auth/me', auth, (req, res) => res.json(req.user));
  app.post('/api/v1/orders', auth, async (req, res) => {
    const body = validate(z.object({ menu_id: z.string().regex(/^[a-z0-9-]{1,64}$/), quantity: z.number().int().min(1).max(20), note: z.string().max(140).default('') }).strict(), req.body);
    const key = req.get('Idempotency-Key');
    if (key && !/^[a-zA-Z0-9._:-]{1,128}$/.test(key)) throw new Problem(422, 'VALIDATION_ERROR', 'Idempotency-Key tidak valid');
    const old = existingOrder(db, req.user.username, key, body);
    if (old) return res.set('Idempotent-Replay', 'true').json(old);
    const checked = await client.get(body.menu_id, req.correlationId);
    const { order, replay } = saveOrder(db, req.user, body, checked, req.correlationId, key);
    res.status(replay ? 200 : 201).set('Location', `/api/v1/orders/${order.id}`).json(order);
  });
  app.get('/api/v1/orders', auth, (req, res) => {
    const query = validate(z.object({ page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(1).max(100).default(20),
      status: z.enum(['created', 'preparing', 'ready', 'completed', 'cancelled']).optional() }).strict(), req.query);
    const parts = []; const args = [];
    if (req.user.role !== 'admin') { parts.push('username=?'); args.push(req.user.username); }
    if (query.status) { parts.push('status=?'); args.push(query.status); }
    const where = parts.length ? `WHERE ${parts.join(' AND ')}` : '';
    const total = db.prepare(`SELECT COUNT(*) AS count FROM orders ${where}`).get(...args).count;
    const items = db.prepare(`SELECT * FROM orders ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`).all(...args, query.limit, (query.page - 1) * query.limit).map(serialize);
    res.json({ items, page: query.page, limit: query.limit, total });
  });
  const getOwnOrder = (req) => {
    const row = db.prepare('SELECT * FROM orders WHERE id=?').get(req.params.id);
    if (!row) throw new Problem(404, 'ORDER_NOT_FOUND', 'Pesanan tidak ditemukan');
    if (req.user.role !== 'admin' && row.username !== req.user.username) throw new Problem(403, 'ORDER_FORBIDDEN', 'Pesanan milik pengguna lain');
    return row;
  };
  app.get('/api/v1/orders/:id', auth, (req, res) => res.json(serialize(getOwnOrder(req))));
  app.patch('/api/v1/orders/:id/status', auth, (req, res) => {
    const body = validate(z.object({ status: z.enum(['preparing', 'ready', 'completed', 'cancelled']) }).strict(), req.body);
    const old = getOwnOrder(req);
    if (req.user.role !== 'admin' && !(old.status === 'created' && body.status === 'cancelled')) throw new Problem(403, 'ROLE_FORBIDDEN', 'User hanya dapat membatalkan pesanannya yang berstatus created');
    const next = { created: ['preparing', 'cancelled'], preparing: ['ready', 'cancelled'], ready: ['completed'], completed: [], cancelled: [] };
    if (!next[old.status].includes(body.status)) throw new Problem(409, 'INVALID_STATUS_TRANSITION', `Perubahan ${old.status} menjadi ${body.status} tidak diizinkan`);
    db.prepare('UPDATE orders SET status=? WHERE id=?').run(body.status, old.id);
    res.json(serialize(db.prepare('SELECT * FROM orders WHERE id=?').get(old.id)));
  });
  app.get('/api/v1/resilience', auth, adminOnly, (_req, res) => res.json({ breaker_state: client.state(), failure_count: client.failures,
    cache_ttl_ms: config.cacheTtlMs, pending_events: db.prepare('SELECT COUNT(*) AS n FROM outbox WHERE published_at IS NULL').get().n, broker_connected: brokerHealth() }));
  if (docs) addSwagger(app, 'order-service');
  return finishApp(app, 'order-service');
}
