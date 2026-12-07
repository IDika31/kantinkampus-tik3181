import { randomBytes } from 'node:crypto';
import { openDatabase } from '../shared/database.mjs';
import { issueToken } from '../shared/security.mjs';
export function fixture(t) {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const config = { jwtSecret: randomBytes(32).toString('hex'), serviceToken: randomBytes(24).toString('hex'),
    userPassword: randomBytes(16).toString('hex'), adminPassword: randomBytes(16).toString('hex'),
    menuUrl: 'http://127.0.0.1:1', timeoutMs: 50, retryCount: 2, breakerThreshold: 2, breakerResetMs: 5000, cacheTtlMs: 300000 };
  const token = (username = 'mahasiswa', role = 'user') => `Bearer ${issueToken({ username, role }, config.jwtSecret)}`;
  return { db, config, token };
}
export const liveMenu = { id: 'nasi-ayam', name: 'Nasi Ayam Kampus', price: 18000, available: true };
export const stubMenu = () => ({ state: () => 'closed', failures: 0, get: async () => ({ menu: liveMenu, validationSource: 'live', degraded: false }) });
