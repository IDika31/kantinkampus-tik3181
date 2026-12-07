import { z } from 'zod';
import { baseApp, finishApp, Problem, validate } from '../../../shared/http.mjs';
import { authenticate, adminOnly, internalOnly } from '../../../shared/security.mjs';
import { addSwagger } from '../../../shared/swagger.mjs';
export function createMenuApp({ db, config, docs = false }) {
  db.exec(`CREATE TABLE IF NOT EXISTS menus (id TEXT PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL CHECK(price >= 0), available INTEGER NOT NULL DEFAULT 1)`);
  const seed = db.prepare('INSERT OR IGNORE INTO menus (id, name, price) VALUES (?, ?, ?)');
  for (const menu of [['nasi-ayam', 'Nasi Ayam Kampus', 18000], ['mie-goreng', 'Mie Goreng', 15000], ['es-teh', 'Es Teh Manis', 5000]]) seed.run(...menu);
  const app = baseApp('menu-service', db);
  const getMenu = (req, res) => {
    const menu = db.prepare('SELECT * FROM menus WHERE id=?').get(req.params.id);
    if (!menu) throw new Problem(404, 'MENU_NOT_FOUND', 'Menu tidak ditemukan');
    res.json({ ...menu, available: Boolean(menu.available) });
  };
  app.get('/api/v1/menus', (_req, res) => res.json({ items: db.prepare('SELECT * FROM menus ORDER BY id').all().map(row => ({ ...row, available: Boolean(row.available) })) }));
  app.get('/api/v1/menus/:id', getMenu);
  app.get('/internal/menus/:id', internalOnly(config), getMenu);
  app.patch('/api/v1/menus/:id', authenticate(config), adminOnly, (req, res) => {
    const body = validate(z.object({ price: z.number().int().min(0).max(10000000).optional(), available: z.boolean().optional() }).strict().refine(v => Object.keys(v).length > 0, 'Minimal satu field'), req.body);
    const old = db.prepare('SELECT * FROM menus WHERE id=?').get(req.params.id);
    if (!old) throw new Problem(404, 'MENU_NOT_FOUND', 'Menu tidak ditemukan');
    db.prepare('UPDATE menus SET price=?, available=? WHERE id=?').run(body.price ?? old.price, body.available === undefined ? old.available : Number(body.available), req.params.id);
    getMenu(req, res);
  });
  if (docs) addSwagger(app, 'menu-service');
  return finishApp(app, 'menu-service');
}
