import { z } from 'zod';
import { baseApp, finishApp, validate } from '../../../shared/http.mjs';
import { authenticate } from '../../../shared/security.mjs';
import { addSwagger } from '../../../shared/swagger.mjs';
import { initNotifications } from './consumer.mjs';
export function createNotificationApp({ db, config, brokerHealth = () => false, docs = false }) {
  initNotifications(db);
  const app = baseApp('notification-service', db, () => ({ broker: brokerHealth() }));
  app.get('/api/v1/notifications', authenticate(config), (req, res) => {
    const query = validate(z.object({ limit: z.coerce.number().int().min(1).max(100).default(20) }).strict(), req.query);
    const where = req.user.role === 'admin' ? '' : 'WHERE username=?';
    const args = req.user.role === 'admin' ? [] : [req.user.username];
    res.json({ items: db.prepare(`SELECT * FROM notifications ${where} ORDER BY created_at DESC LIMIT ?`).all(...args, query.limit) });
  });
  if (docs) addSwagger(app, 'notification-service');
  return finishApp(app, 'notification-service');
}
