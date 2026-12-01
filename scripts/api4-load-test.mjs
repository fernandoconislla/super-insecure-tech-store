// Controlled API4 validation on the local, isolated Super Insecure Tech Store stack.
// Baseline requests 10 products; test requests 1000. Maximum concurrency: 4.
const base=process.env.TECH_STORE_BASE??'http://127.0.0.1:8090';
const adminEmail=process.env.TECH_STORE_ADMIN_EMAIL??'admin@tech-store.com';
const adminPassword=process.env.TECH_STORE_ADMIN_PASSWORD??'AdminDemo!2026';
async function authenticateMonitor(){
 const r=await fetch(base+'/api/v1/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:adminEmail,password:adminPassword}),signal:AbortSignal.timeout(5000)});
 if(!r.ok)throw Error('Monitor admin authentication failed: '+r.status);
 const data=await r.json();
 if(typeof data.access_token!=='string')throw Error('Missing monitor token');
 return data.access_token;
}
async function stats(token){
 const r=await fetch(base+'/api/v1/admin/monitor/metrics',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(5000)});
 if(!r.ok)throw Error('Authenticated monitor unavailable: '+r.status);
 return r.json();
}
async function listing(limit){const begin=performance.now();const r=await fetch(base+'/api/v1/products?limit='+limit,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('Catalog request failed: '+r.status);const body=await r.text();const result=JSON.parse(body);if(result.products.length!==limit)throw Error('Expected '+limit+' products, got '+result.products.length);return {duration_ms:Math.round(performance.now()-begin),bytes:Buffer.byteLength(body)}}
try{
 const token=await authenticateMonitor();
 const before=await stats(token),baseline=await listing(10);
 const started=performance.now(),expanded=await Promise.all(Array.from({length:4},()=>listing(1000)));
 const elapsed=Math.round(performance.now()-started),after=await stats(token);
 console.log('API4 · local limit/offset assessment');
 console.log('Baseline, limit=10:',baseline.duration_ms+'ms',baseline.bytes+' bytes');
 console.log('Four concurrent limit=1000 responses:',expanded.map(x=>x.duration_ms+'ms / '+x.bytes+' bytes').join(' | '));
 console.log('Concurrent batch duration:',elapsed+'ms');
 console.log('CPU before/after:',before.cpu,'/',after.cpu,'%');
 console.log('RSS before/after:',before.ram,'/',after.ram,'MB');
 console.log('Monitor latency before/after:',before.latency,'/',after.latency,'ms');
 console.log('Response-size ratio:',(expanded[0].bytes/baseline.bytes).toFixed(1)+'x');
 console.log('Impact on latency and CPU varies by computer. Compare live monitor charts during testing.');
}catch(e){console.error('API4 test failed:',e);process.exitCode=1}
