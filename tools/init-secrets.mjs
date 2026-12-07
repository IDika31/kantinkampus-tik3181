import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
const dir = process.env.SECRETS_DIR || '/run/kantin';
mkdirSync(dir, { recursive: true });
const path = `${dir}/secrets.json`;
const previous = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
const secrets = {};
for (const key of ['JWT_SECRET', 'SERVICE_TOKEN', 'USER_PASSWORD', 'ADMIN_PASSWORD', 'BROKER_PASSWORD']) {
  secrets[key] = previous[key] || process.env[key] || randomBytes(24).toString('base64url');
  if (secrets[key].length < 16) throw new Error(`${key}: minimal 16 karakter`);
}
writeFileSync(path, JSON.stringify(secrets, null, 2), { mode: 0o644 });
writeFileSync(`${dir}/broker_password`, secrets.BROKER_PASSWORD, { mode: 0o644 });
console.log('Secret tersimpan dalam volume runtime. Gunakan npm run demo:credentials melalui order-service untuk melihat akun demo.');
