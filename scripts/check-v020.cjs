// Offline checks for new functionality. No Supabase network calls.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
function load(rel,requireMock=()=>({})){
 const exports={}; const js=ts.transpileModule(fs.readFileSync(path.join(root,rel),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,experimentalDecorators:true}}).outputText;
 vm.runInNewContext(js,{exports,require:requireMock,Buffer,process:{env:{SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'test-only'}},Date,Math,Number,Promise});return exports;
}
const {imageFormat}=load('apps/api/src/products/image-format.ts');
assert.equal(imageFormat(Buffer.from([255,216,255,224])).mime,'image/jpeg');
assert.equal(imageFormat(Buffer.from([137,80,78,71,13,10,26,10])).mime,'image/png');
assert.equal(imageFormat(Buffer.from('RIFF0000WEBP')).mime,'image/webp');
assert.equal(imageFormat(Buffer.from('<svg>')),null);
assert.equal(imageFormat(Buffer.alloc(0)),null);
class BadRequestException extends Error{};class ServiceUnavailableException extends Error{};class ForbiddenException extends Error{};
const nest={BadRequestException,ServiceUnavailableException,ForbiddenException,Injectable:()=>x=>x};
let uploaded=0; let uploadedPath='';
const mockStorage={storage:{from(bucket){assert.equal(bucket,'product-images');return {async upload(key,data,opts){uploaded++;uploadedPath=key;assert.equal(opts.contentType,'image/png');assert.equal(opts.upsert,false);return {error:null};},getPublicUrl(key){return {data:{publicUrl:'https://example.invalid/'+key}};}};}}};
const {ProductsService}=load('apps/api/src/products/products.service.ts',name=>name==='@nestjs/common'?nest:name==='@supabase/supabase-js'?{createClient:()=>mockStorage}:name==='node:crypto'?{randomUUID:()=> 'random-test-id'}:name==='./image-format'?{imageFormat}:{});
(async()=>{
 const file={buffer:Buffer.from([137,80,78,71,13,10,26,10]),mimetype:'image/png'};
 const svc=new ProductsService({}, {requireActiveSeller:async()=>({id:'seller1'})});
 const denied=new ProductsService({}, {requireActiveSeller:async()=>{throw new ForbiddenException('denied');}});
 await assert.rejects(denied.uploadImage('u',file),ForbiddenException);
 await assert.rejects(svc.uploadImage('u',undefined),BadRequestException);
 await assert.rejects(svc.uploadImage('u',{...file,mimetype:'image/jpeg'}),BadRequestException);
 await assert.rejects(svc.uploadImage('u',{...file,buffer:Buffer.alloc(3*1024*1024+1)}),BadRequestException);
 assert.equal(uploaded,0);
 assert.equal((await svc.uploadImage('u',file)).url,'https://example.invalid/seller1/random-test-id.png');
 assert.equal(uploadedPath,'seller1/random-test-id.png');
 assert.equal(uploaded,1);
 console.log('PASS: image format, upload authorization, size/type rejection, storage path and mocked upload. No live storage tested.');
})().catch(e=>{console.error(e);process.exitCode=1;});
