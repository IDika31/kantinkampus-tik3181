import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { fixture, liveMenu } from '../../test-support.mjs';
import { MenuClient } from '../src/menu-client.mjs';
import { createMenuApp } from '../../menu-service/src/app.mjs';
import { createOrderApp } from '../src/app.mjs';
import request from 'supertest';

test('real B -> A HTTP validates a menu with service token', async t => {
  const a=fixture(t); const b=fixture(t); b.config.serviceToken=a.config.serviceToken;
  const server=createMenuApp(a).listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  b.config.menuUrl=`http://127.0.0.1:${server.address().port}`;
  const app=createOrderApp(b);
  const r=await request(app).post('/api/v1/orders').set('Authorization',b.token()).set('X-Correlation-ID','real-rest-test').send({menu_id:'nasi-ayam',quantity:1});
  assert.equal(r.status,201); assert.equal(r.body.validation_source,'live'); assert.equal(r.body.total,18000);
});
test('retry, cached fallback, open/half-open breaker and recovery', async t => {
  const f=fixture(t); let now=10000; let online=true; let calls=0;
  const client=new MenuClient({...f,now:()=>now,pause:async()=>{},fetchImpl:async()=>{calls++; if(!online) throw new Error('connection refused'); return new Response(JSON.stringify(liveMenu));}});
  assert.equal((await client.get('nasi-ayam','c1')).degraded,false);
  online=false;
  assert.equal((await client.get('nasi-ayam','c2')).validationSource,'cache');
  assert.equal((await client.get('nasi-ayam','c3')).degraded,true);
  assert.equal(client.state(),'open'); assert.equal(calls,5);
  await client.get('nasi-ayam','c4'); assert.equal(calls,5);
  now+=5001; assert.equal(client.state(),'half-open'); online=true;
  assert.equal((await client.get('nasi-ayam','c5')).degraded,false); assert.equal(client.state(),'closed');
});
test('no cache or expired cache produces fast, explicit 503', async t => {
  const f=fixture(t); let now=1000;
  const client=new MenuClient({...f,now:()=>now,pause:async()=>{},fetchImpl:async()=>{throw new Error('offline');}});
  await assert.rejects(()=>client.get('nasi-ayam','c1'),e=>e.status===503);
  f.db.prepare('INSERT INTO menu_cache VALUES (?,?,?)').run('nasi-ayam',JSON.stringify(liveMenu),now);
  now+=f.config.cacheTtlMs+1;
  await assert.rejects(()=>client.get('nasi-ayam','c2'),e=>e.status===503);
});
test('business 404 is not retried and never uses cached stale menu', async t => {
  const f=fixture(t); let calls=0;
  const client=new MenuClient({...f,fetchImpl:async()=>{calls++;return new Response('{}',{status:404});}});
  f.db.prepare('INSERT INTO menu_cache VALUES (?,?,?)').run('nasi-ayam',JSON.stringify(liveMenu),Date.now());
  await assert.rejects(()=>client.get('nasi-ayam','c1'),e=>e.code==='MENU_NOT_FOUND');
  assert.equal(calls,1); assert.equal(client.state(),'closed');
});
test('real hanging HTTP request is aborted within timeout and retried', async t => {
  const f=fixture(t); let calls=0;
  const server=createServer((_req,_res)=>{calls++;}); server.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(()=>{server.closeAllConnections();server.close();});
  f.config.menuUrl=`http://127.0.0.1:${server.address().port}`;
  const client=new MenuClient({...f,pause:async()=>{}}); const start=performance.now();
  await assert.rejects(()=>client.get('nasi-ayam','timeout'),e=>e.status===503);
  assert.equal(calls,2); assert.ok(performance.now()-start<1500);
});
