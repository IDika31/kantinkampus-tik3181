import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { connectBroker, EXCHANGE, DEAD_QUEUE } from '../shared/events.mjs';
import { api, compose, tokens, until, sleep } from './runtime.mjs';
const evidence={ executed_at:new Date().toISOString(), environment:process.env.GITHUB_ACTIONS ? 'GitHub Actions ubuntu-latest / Docker Compose' : `${process.platform} / Docker Compose`, checks:[], samples:{} };
mkdirSync('docs/bukti',{recursive:true});
async function check(name,fn) {
  const start=performance.now();
  try { await fn(); evidence.checks.push({name,passed:true,duration_ms:Math.round(performance.now()-start)}); console.log(`PASS ${name}`); }
  catch(error) { evidence.checks.push({name,passed:false,error:error.message}); throw error; }
}
let auth; let mainOrder; let correlationId; let event;
const orderBody={menu_id:'nasi-ayam',quantity:2};
const create=(extra={})=>api(3002,'/api/v1/orders',{method:'POST',token:auth.user,body:orderBody,...extra});
try {
  await check('three independent services healthy',async()=>{for(const port of [3001,3002,3003]) assert.equal((await api(port,'/health')).status,200);});
  await check('user and admin authenticate',async()=>{auth=await tokens();});
  await check('public menu returns seeded catalog',async()=>assert.equal((await api(3001,'/api/v1/menus')).body.items.length,3));
  await check('missing token gives RFC 9457 HTTP 401',async()=>{const r=await api(3002,'/api/v1/orders',{method:'POST',body:orderBody});assert.equal(r.status,401);assert.match(r.headers['content-type'],/problem\+json/);evidence.samples.unauthorized=r;});
  await check('user cannot update menu: HTTP 403',async()=>{const r=await api(3001,'/api/v1/menus/nasi-ayam',{method:'PATCH',token:auth.user,body:{price:20000}});assert.equal(r.status,403);evidence.samples.forbidden=r;});
  const idempotency=randomUUID(); correlationId=`integration-${Date.now()}`;
  await check('order performs real REST B to A and persists outbox',async()=>{
    const r=await create({headers:{'X-Correlation-ID':correlationId,'Idempotency-Key':idempotency}});
    assert.equal(r.status,201);assert.equal(r.body.validation_source,'live');assert.equal(r.body.total,36000);assert.equal(r.headers['x-correlation-id'],correlationId);
    mainOrder=r.body; evidence.samples.created=r;
  });
  await check('idempotency replay returns same order',async()=>{const r=await create({headers:{'Idempotency-Key':idempotency}});assert.equal(r.status,200);assert.equal(r.body.id,mainOrder.id);});
  await check('list detail and status update work',async()=>{
    assert.equal((await api(3002,`/api/v1/orders/${mainOrder.id}`,{token:auth.user})).body.id,mainOrder.id);
    assert.ok((await api(3002,'/api/v1/orders?limit=1',{token:auth.user})).body.total>=1);
    assert.equal((await api(3002,`/api/v1/orders/${mainOrder.id}/status`,{method:'PATCH',token:auth.admin,body:{status:'preparing'}})).status,200);
  });
  await check('RabbitMQ event produces notification in service C',async()=>{
    const notification=await until(async()=>{const r=await api(3003,'/api/v1/notifications?limit=100',{token:auth.user});return r.body.items.find(n=>n.order_id===mainOrder.id);});
    evidence.samples.notification=notification;
  });
  await check('duplicate event is acknowledged without duplicate notification',async()=>{
    event=JSON.parse(compose(['exec','-T','order-service','node','-e',
      `const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync('/data/app.sqlite'); process.stdout.write(db.prepare("SELECT body FROM outbox WHERE json_extract(body, '$.data.order_id')=?").get('${mainOrder.id}').body);`]));
    const broker=await connectBroker(`amqp://kantin:${encodeURIComponent(auth.secret.BROKER_PASSWORD)}@127.0.0.1:5672`);
    try {
      broker.channel.publish(EXCHANGE,'order.created',Buffer.from(JSON.stringify(event)),{persistent:true});await broker.channel.waitForConfirms();await sleep(1000);
      const r=await api(3003,'/api/v1/notifications?limit=100',{token:auth.user});assert.equal(r.body.items.filter(n=>n.order_id===mainOrder.id).length,1);
      const before=(await broker.channel.checkQueue(DEAD_QUEUE)).messageCount;
      broker.channel.publish(EXCHANGE,'order.created',Buffer.from('{bad-json'),{persistent:true});await broker.channel.waitForConfirms();
      await until(async()=> (await broker.channel.checkQueue(DEAD_QUEUE)).messageCount>before);
      evidence.samples.dead_letter_count=(await broker.channel.checkQueue(DEAD_QUEUE)).messageCount;
    } finally { await broker.connection.close(); }
  });
  await check('menu outage uses fresh cache and opens circuit breaker',async()=>{
    compose(['stop','menu-service']);
    try {
      for(let i=0;i<2;i++) {const r=await create();assert.equal(r.status,201);assert.equal(r.body.degraded,true);evidence.samples.fallback=r;}
      const state=await api(3002,'/api/v1/resilience',{token:auth.admin});assert.equal(state.body.breaker_state,'open');evidence.samples.breaker=state.body;
      const cold=await create({body:{menu_id:'es-teh',quantity:1}});assert.equal(cold.status,503);evidence.samples.cold_cache=cold;
    } finally {compose(['start','menu-service']);}
  });
  await check('menu service recovery closes breaker automatically',async()=>{
    await until(async()=> (await api(3001,'/health')).status===200);await sleep(5200);
    const r=await create();assert.equal(r.status,201);assert.equal(r.body.degraded,false);
    assert.equal((await api(3002,'/api/v1/resilience',{token:auth.admin})).body.breaker_state,'closed');evidence.samples.recovery=r;
  });
  await check('broker outage retains event; restart drains outbox',async()=>{
    compose(['stop','rabbitmq']); let pending;
    try {
      const r=await create();assert.equal(r.status,201);pending=r.body.id;
      const state=await api(3002,'/api/v1/resilience',{token:auth.admin});assert.ok(state.body.pending_events>=1);evidence.samples.broker_outage=state.body;
    } finally {compose(['start','rabbitmq']);}
    await until(async()=>{const r=await api(3003,'/api/v1/notifications?limit=100',{token:auth.user});return r.body.items.find(n=>n.order_id===pending);},90000);
    await until(async()=> (await api(3002,'/api/v1/resilience',{token:auth.admin})).body.pending_events===0);
  });
  await check('Jaeger stores one trace across B A and C',async()=>{
    const result=await until(async()=>{
      const response=await fetch('http://127.0.0.1:16686/api/traces?service=order-service&limit=100');
      const data=await response.json();
      return data.data?.find(t=>Object.values(t.processes).some(p=>p.serviceName==='menu-service')&&Object.values(t.processes).some(p=>p.serviceName==='notification-service')&&t.spans.some(s=>s.tags.some(tag=>tag.key==='correlation.id'&&tag.value===correlationId)));
    });
    evidence.trace_id=result.traceID;evidence.correlation_id=correlationId;
    writeFileSync('docs/bukti/trace.json',JSON.stringify(result,null,2)+'\n');
  });
  const logs=compose(['logs','--no-color','--no-log-prefix','order-service','menu-service','notification-service']);
  const matching=logs.split('\n').filter(line=>{try{return JSON.parse(line).correlation_id===correlationId;}catch{return false;}});
  assert.ok(matching.some(line=>JSON.parse(line).service==='menu-service'));
  assert.ok(matching.some(line=>JSON.parse(line).service==='order-service'));
  writeFileSync('docs/bukti/correlation-logs.jsonl',matching.join('\n')+'\n');
  evidence.passed=evidence.checks.filter(c=>c.passed).length;evidence.failed=0;
} catch(error) {evidence.failed=1;console.error(error);process.exitCode=1;}
finally {writeFileSync('docs/bukti/integration-results.json',JSON.stringify(evidence,null,2)+'\n');}
