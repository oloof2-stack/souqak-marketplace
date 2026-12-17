import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {verifyApi} from './local-runtime.mjs';
import {fixtures} from './seed-local.mjs';
const base='http://127.0.0.1:3002';
async function call(path,token,body){const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000)});return {status:r.status,body:await r.json()};}
test('Local financial and authorization scenarios',async t=>{
 await verifyApi(); const f=await fixtures();
 const login=async u=>{const r=await call('/auth/login',null,{email:u.email,password:u.password});assert.equal(r.status,200);return r.body.session.access_token;};
 const a=await login(f.users.customer), b=await login(f.users.other), owner=await login(f.users.owner);
 const balance=async token=>{const r=await call('/wallet',token);assert.equal(r.status,200);return Number(r.body.balance);};
 const order=(id,key=randomUUID(),quantity=1)=>({items:[{productId:id,quantity}],paymentMethod:'wallet',idempotencyKey:key});
 await t.test('owner and customer roles',async()=>{assert.equal((await call('/auth/owner',a)).status,403);assert.equal((await call('/auth/owner',owner)).status,200);});
 await t.test('unverified money movement blocked',async()=>{for(const p of ['/wallet/deposit','/wallet/withdraw','/payments/order/'+randomUUID()+'/confirm'])assert.equal((await call(p,a,{amount:100})).status,503);assert.equal(await balance(a),500);});
 await t.test('insufficient balance rolls back',async()=>{assert.equal((await call('/orders',b,order(f.product))).status,400);assert.equal(await balance(b),0);});
 await t.test('concurrent replay charges once and blocks other customer',async()=>{const payload=order(f.product);const [x,y]=await Promise.all([call('/orders',a,payload),call('/orders',a,payload)]);assert.equal(x.status,201);assert.equal(y.status,201);assert.equal(x.body.order.id,y.body.order.id);assert.equal(await balance(a),450);assert.equal((await call('/orders/'+x.body.order.id,b)).status,403);assert.equal((await call('/orders',a,{...payload,items:[{productId:f.product,quantity:2}]})).status,409);});
 await t.test('last stock cannot be sold twice',async()=>{const rs=await Promise.all([call('/orders',a,order(f.scarce)),call('/orders',a,order(f.scarce))]);assert.deepEqual(rs.map(r=>r.status).sort(),[201,409]);assert.equal(await balance(a),400);});
 await t.test('coupon usage limit',async()=>{const payload={...order(f.product),couponCode:f.coupon};assert.equal((await call('/orders',a,payload)).status,201);assert.equal(await balance(a),360);const r=await call('/orders',a,{...payload,idempotencyKey:randomUUID()});assert.ok([400,409].includes(r.status));assert.equal(await balance(a),360);});
});
