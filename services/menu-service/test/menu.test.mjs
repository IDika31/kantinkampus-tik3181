import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { fixture } from '../../test-support.mjs';
import { createMenuApp } from '../src/app.mjs';

test('menu list and detail expose seed data; unknown menu is RFC 9457', async t => {
  const f = fixture(t); const app = createMenuApp(f);
  assert.equal((await request(app).get('/api/v1/menus')).body.items.length, 3);
  assert.equal((await request(app).get('/api/v1/menus/nasi-ayam')).body.price, 18000);
  const r = await request(app).get('/api/v1/menus/none');
  assert.equal(r.status, 404); assert.match(r.headers['content-type'], /application\/problem\+json/); assert.equal(r.body.code, 'MENU_NOT_FOUND');
});
test('menu mutations require token and admin; invalid data rejected', async t => {
  const f = fixture(t); const app = createMenuApp(f);
  const path = '/api/v1/menus/nasi-ayam';
  assert.equal((await request(app).patch(path).send({ price: 20000 })).status, 401);
  assert.equal((await request(app).patch(path).set('Authorization',f.token()).send({ price: 20000 })).status, 403);
  assert.equal((await request(app).patch(path).set('Authorization',f.token('admin','admin')).send({ price: -1 })).status, 422);
  const r = await request(app).patch(path).set('Authorization',f.token('admin','admin')).send({ price: 20000, available: false });
  assert.equal(r.status, 200); assert.equal(r.body.price, 20000); assert.equal(r.body.available, false);
});
test('internal REST requires service credential and propagates correlation ID', async t => {
  const f = fixture(t); const app = createMenuApp(f);
  assert.equal((await request(app).get('/internal/menus/nasi-ayam')).status,401);
  const r = await request(app).get('/internal/menus/nasi-ayam').set('X-Service-Token',f.config.serviceToken).set('X-Correlation-ID','test-trace-1');
  assert.equal(r.status,200); assert.equal(r.headers['x-correlation-id'],'test-trace-1');
});
