import { existsSync, readFileSync } from 'node:fs';

export function loadConfig() {
  const file = process.env.SECRETS_FILE || '/run/kantin/secrets.json';
  const stored = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const value = (key) => process.env[key] || stored[key];
  for (const key of ['JWT_SECRET', 'SERVICE_TOKEN', 'USER_PASSWORD', 'ADMIN_PASSWORD', 'BROKER_PASSWORD']) {
    if (!value(key) || value(key).length < 16) throw new Error(`${key} harus tersedia dan minimal 16 karakter`);
  }
  return {
    jwtSecret: value('JWT_SECRET'), serviceToken: value('SERVICE_TOKEN'),
    userPassword: value('USER_PASSWORD'), adminPassword: value('ADMIN_PASSWORD'),
    brokerUrl: process.env.BROKER_URL || `amqp://kantin:${encodeURIComponent(value('BROKER_PASSWORD'))}@rabbitmq:5672`,
    dbPath: process.env.DB_PATH || '/data/app.sqlite',
    menuUrl: process.env.MENU_URL || 'http://menu-service:3001',
    timeoutMs: Number(process.env.MENU_TIMEOUT_MS || 700),
    retryCount: Number(process.env.MENU_RETRY_COUNT || 2),
    breakerThreshold: Number(process.env.BREAKER_THRESHOLD || 2),
    breakerResetMs: Number(process.env.BREAKER_RESET_MS || 5000),
    cacheTtlMs: Number(process.env.MENU_CACHE_TTL_MS || 300000),
  };
}
