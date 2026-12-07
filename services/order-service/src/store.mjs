import { randomUUID } from 'node:crypto';
import { transaction } from '../../../shared/database.mjs';
import { hashPassword } from '../../../shared/security.mjs';
import { context, propagation } from '../../../shared/telemetry.mjs';
import { Problem } from '../../../shared/http.mjs';

export function initStore(db, config) {
  db.exec(`CREATE TABLE IF NOT EXISTS users (username TEXT PRIMARY KEY, password_hash TEXT NOT NULL, role TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY, username TEXT NOT NULL, menu_id TEXT NOT NULL, menu_name TEXT NOT NULL,
      quantity INTEGER NOT NULL, unit_price INTEGER NOT NULL, total INTEGER NOT NULL, note TEXT NOT NULL,
      status TEXT NOT NULL, validation_source TEXT NOT NULL, degraded INTEGER NOT NULL, created_at TEXT NOT NULL,
      idempotency_key TEXT, request_body TEXT NOT NULL, UNIQUE(username, idempotency_key));
    CREATE TABLE IF NOT EXISTS outbox (id TEXT PRIMARY KEY, body TEXT NOT NULL, published_at TEXT, attempts INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS orders_user ON orders(username, created_at);`);
  const seed = db.prepare('INSERT OR IGNORE INTO users VALUES (?, ?, ?)');
  for (const [username, password, role] of [['mahasiswa', config.userPassword, 'user'], ['admin', config.adminPassword, 'admin']]) {
    if (!db.prepare('SELECT 1 FROM users WHERE username=?').get(username)) seed.run(username, hashPassword(password), role);
  }
}
export const serialize = (row) => row ? Object.fromEntries(Object.entries({ ...row, degraded: Boolean(row.degraded) })
  .filter(([key]) => !['idempotency_key', 'request_body'].includes(key))) : undefined;
export function existingOrder(db, username, key, body) {
  if (!key) return null;
  const row = db.prepare('SELECT * FROM orders WHERE username=? AND idempotency_key=?').get(username, key);
  if (!row) return null;
  if (row.request_body !== JSON.stringify(body)) throw new Problem(409, 'IDEMPOTENCY_CONFLICT', 'Idempotency-Key sudah digunakan dengan body berbeda');
  return serialize(row);
}
export function saveOrder(db, user, body, checked, correlationId, key) {
  return transaction(db, () => {
    const existing = existingOrder(db, user.username, key, body);
    if (existing) return { order: existing, replay: true };
    const id = randomUUID();
    const created = new Date().toISOString();
    const total = checked.menu.price * body.quantity;
    db.prepare(`INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      id, user.username, body.menu_id, checked.menu.name, body.quantity, checked.menu.price, total, body.note,
      'created', checked.validationSource, Number(checked.degraded), created, key || null, JSON.stringify(body));
    const traceHeaders = {};
    propagation.inject(context.active(), traceHeaders);
    const event = { id: randomUUID(), type: 'order.created', version: 1, occurred_at: created,
      correlation_id: correlationId, trace_headers: traceHeaders,
      data: { order_id: id, username: user.username, menu_name: checked.menu.name, quantity: body.quantity, total } };
    db.prepare('INSERT INTO outbox (id, body) VALUES (?, ?)').run(event.id, JSON.stringify(event));
    return { order: serialize(db.prepare('SELECT * FROM orders WHERE id=?').get(id)), replay: false };
  });
}
