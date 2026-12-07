import jwt from 'jsonwebtoken';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { Problem } from './http.mjs';
export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}
export function verifyPassword(password, encoded) {
  const [salt, hash] = encoded.split(':');
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, 'hex'));
}
export function issueToken(user, secret, expiresIn = '1h') {
  return jwt.sign({ role: user.role }, secret, { algorithm: 'HS256', subject: user.username,
    issuer: 'kantinkampus', audience: 'kantinkampus-services', expiresIn });
}
export function authenticate(config) {
  return (req, res, next) => {
    const header = req.get('authorization') || '';
    if (!header.startsWith('Bearer ')) { res.set('WWW-Authenticate', 'Bearer'); throw new Problem(401, 'TOKEN_REQUIRED', 'Token Bearer diperlukan'); }
    try {
      const claims = jwt.verify(header.slice(7), config.jwtSecret, { algorithms: ['HS256'], issuer: 'kantinkampus', audience: 'kantinkampus-services' });
      if (!claims.sub || !['user', 'admin'].includes(claims.role)) throw new Error('Invalid claims');
      req.user = { username: claims.sub, role: claims.role };
    } catch { res.set('WWW-Authenticate', 'Bearer'); throw new Problem(401, 'TOKEN_INVALID', 'Token tidak valid atau kedaluwarsa'); }
    next();
  };
}
export function adminOnly(req, _res, next) {
  if (req.user.role !== 'admin') throw new Problem(403, 'ROLE_FORBIDDEN', 'Peran admin diperlukan');
  next();
}
export function internalOnly(config) {
  return (req, _res, next) => {
    const actual = Buffer.from(req.get('x-service-token') || '');
    const expected = Buffer.from(config.serviceToken);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Problem(401, 'SERVICE_TOKEN_INVALID', 'Token antar-service tidak valid');
    next();
  };
}
