// Offline syntax + isolated service checks. Not a replacement for Nest/Postgres integration tests.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
let count = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    const p=path.join(dir,entry.name);
    if(entry.isDirectory()) walk(p);
    else if(/\.tsx?$/.test(p) && !p.endsWith('.d.ts')) {
      const file=ts.createSourceFile(p,fs.readFileSync(p,'utf8'),ts.ScriptTarget.Latest,true);
      assert.equal(file.parseDiagnostics.length,0, `${p}: ${JSON.stringify(file.parseDiagnostics.map(x=>x.messageText))}`);
      count++;
    }
  }
}
walk(path.join(root,'apps/api/src'));walk(path.join(root,'apps/storefront/src'));
class BadRequestException extends Error{}; class ForbiddenException extends Error{}; class ServiceUnavailableException extends Error{};
const nest={BadRequestException,ForbiddenException,ServiceUnavailableException,NotFoundException:class extends Error{},Injectable:()=>x=>x};
const cache=new Map();
function load(rel) {
 const p=path.join(root,'apps/api/src',rel+'.ts'); if(cache.has(p))return cache.get(p);
 const exports={};cache.set(p,exports);
 const js=ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,experimentalDecorators:true}}).outputText;
 vm.runInNewContext(js,{exports,require(name){if(name==='@nestjs/common')return nest;if(name.endsWith('/validation'))return load('common/validation');return {};},Number,Math,Date,Promise});return exports;
}
(async()=>{
 const {WalletService}=load('wallet/wallet.service');const {PaymentsService}=load('payments/payments.service');
 const service=new WalletService({}, {ensureProvisioned:async()=>{}});
 await assert.rejects(service.deposit('a',{amount:100}),ServiceUnavailableException);
 await assert.rejects(service.withdraw('a',{amount:100}),ServiceUnavailableException);
 await assert.rejects(new PaymentsService({}).confirmOrderPayment('a','b',{providerReference:'fake'}),ServiceUnavailableException);
 const wallet={id:'w1',status:'active',balance:'100'};
 const entry={wallet_id:'w1',direction:'debit',transaction_type:'purchase',amount:'50',order_id:'o1'};
 const tx=async(strings)=>strings.join(' ').includes('wallet_transactions')?[entry]:[wallet];
 const args={userId:'a',direction:'debit',transactionType:'purchase',amount:50,idempotencyKey:'key',orderId:'o1'};
 assert.equal((await service.applyTransaction(tx,args)).idempotent,true);
 await assert.rejects(service.applyTransaction(tx,{...args,orderId:'o2'}),BadRequestException);
 await assert.rejects(service.applyTransaction(tx,{...args,amount:60}),BadRequestException);
 await assert.rejects(service.applyTransaction(async(strings)=>strings.join(' ').includes('wallet_transactions')?[{...entry,wallet_id:'other'}]:[wallet],args),BadRequestException);
 await assert.rejects(service.applyTransaction(async(strings)=>strings.join(' ').includes('wallet_transactions')?[]:[{...wallet,balance:'1'}],args),BadRequestException);
 console.log(`PASS: ${count} TypeScript/TSX files parsed; 8 isolated service assertions passed.`);
})().catch(e=>{console.error(e);process.exitCode=1;});
