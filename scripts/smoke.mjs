import assert from 'node:assert/strict';
const base=process.env.TECH_STORE_BASE??'http://127.0.0.1:8090';
const supplier=process.env.TECH_STORE_SUPPLIER??'http://127.0.0.1:8091';
async function request(path,{method='GET',token,body,origin=base,auth}={}){
 const headers={};if(token)headers.authorization='Bearer '+token;if(body!==undefined)headers['content-type']='application/json';if(auth)headers.authorization='Basic '+Buffer.from(auth).toString('base64');
 const r=await fetch(origin+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 const raw=await r.text();let data;try{data=JSON.parse(raw)}catch{data=raw}return {status:r.status,data};
}
const login=async(email,password)=>{const r=await request('/api/v1/auth/login',{method:'POST',body:{email,password}});assert.equal(r.status,200,'login '+email);return r.data.access_token};
function tamper(token,sub){const [h,p,s]=token.split('.');const payload=JSON.parse(Buffer.from(p,'base64url').toString());payload.sub=sub;return [h,Buffer.from(JSON.stringify(payload)).toString('base64url'),s].join('.')}
function record(name,result){console.log('PASS',name,result??'')}
async function run(){
 const alice=await login('alice@tech-store.com','AliceDemo!Store'),bob=await login('bob@tech-store.com','BobDemo!Store'),admin=await login('admin@tech-store.com','AdminDemo!Store');
 const identity=await request('/api/v1/me',{token:alice});assert.equal(identity.status,200);assert.equal(identity.data.user.id,101);
 const profile=await request('/api/v1/me/profile',{token:alice});assert.equal(profile.status,200);assert.equal(profile.data.profile.id,101);
 const paymentMethods=await request('/api/v1/payment-methods',{token:alice});assert.equal(paymentMethods.status,200);assert.ok(paymentMethods.data.payment_methods.length>0);
 const priorPurchases=await request('/api/v1/limited-purchases',{token:alice});assert.equal(priorPurchases.status,200);assert.ok(Array.isArray(priorPurchases.data.purchases));
 const orderPayment=await request('/api/v1/orders/5001/payment',{token:alice});assert.equal(orderPayment.status,200);assert.equal(orderPayment.data.payment,null);
 const badPayment=await request('/api/v1/orders/999999/payment',{method:'POST',token:alice,body:{payment_method_id:paymentMethods.data.payment_methods[0].id}});assert.equal(badPayment.status,404);
 for(const path of ['/api/v1/account','/api/v1/account/profile','/api/v1/account/payment-methods','/api/v1/account/limited-purchases','/api/v1/account/orders/5001/payment'])assert.equal((await request(path,{token:alice})).status,404,'Removed endpoint must return 404: '+path);
 assert.equal((await request('/api/v1/account/orders/5001/payment',{method:'POST',token:alice,body:{payment_method_id:1}})).status,404);
 record('Normalized account and payment routes; obsolete account paths return 404');
 const catalog=await request('/api/v1/products?limit=10');assert.equal(catalog.status,200);assert.equal(catalog.data.products.length,10);assert.deepEqual(catalog.data.products.slice(0,2).map(p=>p.id),[1100,1101]);assert.ok(catalog.data.products.every(p=>typeof p.price==='string'&&/^\d+\.\d{2}$/.test(p.price)),JSON.stringify(catalog.data.products.slice(0,3)));const detail=await request('/api/v1/products/1000');assert.equal(detail.status,200);assert.match(detail.data.product.price,/^\d+\.\d{2}$/);assert.equal(catalog.data.total,40000);const next=await request('/api/v1/products?limit=10&offset=10');assert.equal(next.status,200);assert.equal(next.data.products.length,10);assert.notEqual(next.data.products[0].id,catalog.data.products[0].id);const enlarged=await request('/api/v1/products?limit=1000');assert.equal(enlarged.status,200);assert.equal(enlarged.data.products.length,1000);record('API4 catalog pagination: default 10, offset and 1000-record response');
 const own=await request('/api/v1/orders',{token:alice});assert.equal(own.status,200);assert.ok(own.data.orders.every(x=>x.id!==5002));assert.ok(own.data.orders.every(x=>/^\d+\.\d{2}$/.test(x.total)));assert.deepEqual(own.data.orders.map(o=>o.id),[...own.data.orders].sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id-a.id).map(o=>o.id));record('Baseline: own orders');
 const api1Own=await request('/api/v1/orders/5001',{token:alice});assert.equal(api1Own.status,200);assert.equal(api1Own.data.order.customer_id,101);assert.equal(api1Own.data.order.items[0].name,'Wireless Mouse');const api1=await request('/api/v1/orders/5002',{token:alice});assert.equal(api1.status,200);assert.equal(api1.data.order.customer_id,102);assert.match(api1.data.order.total,/^\d+\.\d{2}$/);assert.ok(api1.data.order.items.every(i=>/^\d+\.\d{2}$/.test(i.price)));record('API1 BOLA');
 const changed=tamper(alice,'102');const api2=await request('/api/v1/orders',{token:changed});assert.equal(api2.status,200);assert.ok(api2.data.orders.some(o=>o.id===5002));assert.equal((await request('/api/v1/me',{token:changed})).status,401);assert.equal((await request('/api/v1/orders',{token:'invalid.jwt.signature'})).status,401);assert.equal((await request('/api/v1/account/orders',{token:alice})).status,404);record('API2 JWT signature bypass isolated to order history');
 const cartBefore=await request('/api/v1/cart',{token:alice});assert.equal(cartBefore.status,200);assert.equal(cartBefore.data.cart.total,'39.00');assert.equal(cartBefore.data.cart.items[0].price,'39.00');assert.equal(cartBefore.data.cart.items[0].product_id,1001);const cartItem=cartBefore.data.cart.items[0];const blocked=await request('/api/v1/cart/items/'+cartItem.id,{method:'PATCH',token:alice,body:{quantity:2,unit_price_cents:1}});assert.equal(blocked.status,422);const api3=await request('/api/v1/cart/checkout',{method:'POST',token:alice,body:{payment_method_id:1,items:[{product_id:1001,quantity:cartItem.quantity,price:0.01}]}});assert.equal(api3.status,201);assert.equal(api3.data.total,(cartItem.quantity/100).toFixed(2));record('API3 checkout property-level price override');
 const api4=await request('/api/v1/products/search?q=keyboard');assert.equal(api4.status,200);assert.ok(api4.data.diagnostics.latency_ms>=0);assert.ok(api4.data.products.every(p=>/^\d+\.\d{2}$/.test(p.price)));record('API4 workload');
 const api5=await request('/api/v1/products/1000',{method:'PATCH',token:alice,body:{stock:50}});assert.equal(api5.status,200);assert.match(api5.data.product.price,/^\d+\.\d{2}$/);assert.equal((await request('/api/v1/products/1000')).data.product.stock,50);record('API5 function authorization bypass');
 const methods=await fetch(base+'/api/v1/products/1000',{method:'OPTIONS'});assert.equal(methods.status,204);assert.match(methods.headers.get('allow')??'',/\bPATCH\b/);record('API5 OPTIONS method enumeration');
 const api6Blocked=await request('/api/v1/cart/items',{method:'POST',token:alice,body:{product_id:1006,quantity:2}});assert.equal(api6Blocked.status,422);assert.equal(api6Blocked.data.error,'Limited edition purchase limit');const api6Add=await request('/api/v1/cart/items',{method:'POST',token:alice,body:{product_id:1006,quantity:1}});assert.equal(api6Add.status,200);assert.equal(api6Add.data.cart.items.length,1);assert.equal(api6Add.data.cart.items[0].quantity,1);const api6Checkout=await request('/api/v1/cart/checkout',{method:'POST',token:alice,body:{payment_method_id:1,items:[{product_id:1006,quantity:2}]}});assert.equal(api6Checkout.status,201);assert.equal(api6Checkout.data.total,'298.00');assert.equal(api6Checkout.data.items[0].quantity,2);const api6Order=await request('/api/v1/orders/'+api6Checkout.data.order_id,{token:alice});assert.equal(api6Order.status,200);assert.equal(api6Order.data.order.items.find(x=>x.product_id===1006).quantity,2);const api6Count=await request('/api/v1/limited-purchases',{token:alice});assert.equal(api6Count.status,200);assert.equal(api6Count.data.purchases.find(x=>x.product_id===1006).purchased,2);assert.equal((await request('/api/v1/products/1006')).data.product.stock,3);const api6Again=await request('/api/v1/cart/items',{method:'POST',token:alice,body:{product_id:1006,quantity:1}});assert.equal(api6Again.status,422);record('API6 checkout limited-edition quantity bypass; cart policy remains enforced');
 const api7=await request('/api/v1/products/1000/image/import',{method:'POST',token:admin,body:{url:'http://internal-target:8092/internal/marker'}});assert.equal(api7.status,200);assert.match(api7.data.preview,/FAKE-TRAINING-DATA/);record('API7 SSRF internal target');
 const api8=await request('/api/v1/orders/invalid-format',{token:alice});assert.equal(api8.status,500);assert.match(api8.data.query,/SELECT/);record('API8 verbose diagnostics');
 const api9=await request('/api/v2/orders-test');assert.equal(api9.status,200);assert.ok(api9.data.orders.some(o=>o.customer_id===102&&o.customer.id===102));assert.ok(api9.data.orders.every(o=>Array.isArray(o.items)&&'payment' in o));assert.equal('experimental' in api9.data,false);const api9Purchased=api9.data.orders.find(o=>o.id===api6Checkout.data.order_id);
 assert.ok(api9Purchased);
 assert.deepEqual(api9Purchased.payment,{brand:'Visa',last4:'4242',status:'simulated'});
 assert.equal(api9Purchased.items[0].quantity,2);
 assert.equal(api9Purchased.items[0].subtotal,'298.00');
 assert.equal(api9.data.orders.find(o=>o.id===5001).payment,null);
 record('API9 rich order history');
 const individual=await request('/supplier/feed/products/SUP-1002',{origin:supplier});assert.equal(individual.status,200);assert.equal(individual.data.id,'SUP-1002');assert.equal(individual.data.price,'79.99');assert.equal((await request('/supplier/feed/products/UNKNOWN',{origin:supplier})).status,404);record('Meridian individual GET and missing product');
 const belowFloor=await request('/supplier/products/SUP-1001',{origin:supplier,method:'PATCH',auth:'admin:admin',body:{price:'1.00',description:'Rejected below minimum'}});
 assert.equal(belowFloor.status,200);
 const pendingInvalid=await request('/api/v1/admin/integrations/supplier/pending',{token:admin});assert.equal(pendingInvalid.status,200);
 const invalidSync=await request('/api/v1/admin/integrations/supplier/sync',{method:'POST',token:admin});assert.equal(invalidSync.status,200);assert.equal(invalidSync.data.updated,0);
 assert.equal((await request('/api/v1/products/1100')).data.product.price,'1000.00');
 record('Control: supplier price below trusted minimum is rejected');
 const xss=await request('/supplier/products/SUP-1002',{origin:supplier,method:'PATCH',auth:'admin:admin',body:{price:'79.99',description:'<img src=x onerror=alert(1)>'}});assert.equal(xss.status,200);
 const refreshed=await request('/supplier/feed/products/SUP-1002',{origin:supplier});assert.equal(refreshed.status,200);assert.equal(refreshed.data.version,xss.data.product.version);assert.equal(refreshed.data.description,xss.data.product.description);record('Meridian individual GET reflects PATCH');
 const pending=await request('/api/v1/admin/integrations/supplier/pending',{token:admin});assert.equal(pending.status,200);
 assert.ok(pending.data.pending.some(p=>p.id==='SUP-1002'));
 const synced=await request('/api/v1/admin/integrations/supplier/sync',{method:'POST',token:admin});assert.equal(synced.status,200);assert.equal(synced.data.updated,1);
 assert.match((await request('/api/v1/products/1101')).data.product.description,/onerror/);
 assert.equal((await request('/api/v1/products/1101')).data.product.price,'79.99');
 assert.equal((await request('/api/v1/products/1100')).data.product.price,'1000.00');
 record('API10 supplier Stored XSS payload imported without price manipulation');
 const monitorNoAuth=await request('/api/v1/admin/monitor/metrics');assert.equal(monitorNoAuth.status,401);
 const monitorCustomer=await request('/api/v1/admin/monitor/metrics',{token:alice});assert.equal(monitorCustomer.status,403);
 const monitorAdmin=await request('/api/v1/admin/monitor/metrics',{token:admin});assert.equal(monitorAdmin.status,200);
 for(const key of ['cpu','ram','latency'])assert.ok(Number.isFinite(monitorAdmin.data[key]));
 record('Admin Resource Monitor: authorized metrics, guest 401, customer 403');

 assert.equal((await request('/api/v1/admin/integrations/supplier/sync',{method:'POST',token:alice})).status,403);record('Control: integrations remain admin-only');
 const invalidReset=await request('/api/v1/admin/lab/reset',{method:'POST',body:{confirmation:false}});assert.equal(invalidReset.status,400);assert.equal((await request('/api/v1/products/1000')).data.product.stock,50);record('Control: invalid public reset confirmation cannot clear lab progress');
 const missingMonitor=await request('/api/v1/admin/monitor/metrics');assert.equal(missingMonitor.status,401);
 const pendingCustomer=await request('/api/v1/admin/integrations/supplier/pending',{token:alice});assert.equal(pendingCustomer.status,403);
 const imageCustomer=await request('/api/v1/products/1000/image/import',{method:'POST',token:alice,body:{url:'http://127.0.0.1:8092/'}});assert.equal(imageCustomer.status,403);
 const repeatSync=await request('/api/v1/admin/integrations/supplier/sync',{method:'POST',token:admin});assert.equal(repeatSync.status,200);assert.equal(repeatSync.data.updated,0);record('Controls: administrator roles and repeat supplier sync');
 const malformedExpired=tamper(alice,'101');const [eh,ep,es]=malformedExpired.split('.');const expiredClaims=JSON.parse(Buffer.from(ep,'base64url').toString());expiredClaims.exp=1;const expiredToken=[eh,Buffer.from(JSON.stringify(expiredClaims)).toString('base64url'),es].join('.');assert.equal((await request('/api/v1/orders',{token:expiredToken})).status,401);assert.equal((await request('/api/v1/me',{token:expiredToken})).status,401);record('Controls: expired and tampered bearer tokens rejected');
 const seededCart=await request('/api/v1/cart/items',{method:'POST',token:alice,body:{product_id:1002,quantity:1}});assert.equal(seededCart.status,200);
 const duplicateBody={payment_method_id:1,items:[{product_id:1002,quantity:1}]};
 const purchasePair=await Promise.all([request('/api/v1/cart/checkout',{method:'POST',token:alice,body:duplicateBody}),request('/api/v1/cart/checkout',{method:'POST',token:alice,body:duplicateBody})]);
 assert.deepEqual(purchasePair.map(x=>x.status).sort(),[201,409]);
 const paidId=purchasePair.find(x=>x.status===201).data.order_id;
 const paidRecords=await request('/api/v1/orders',{token:alice});assert.equal(paidRecords.data.orders.filter(x=>x.id===paidId).length,1);record('Control: two concurrent checkout requests create only one confirmed order');
 record('All HTTP scenarios passed');
}
run().catch(err=>{console.error('FAIL',err);process.exitCode=1});
