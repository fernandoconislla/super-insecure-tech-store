import test from 'node:test';
import assert from 'node:assert/strict';
import {openApiSpec} from '../src/openapi.ts';

test('Swagger reset contract matches public boolean confirmation',()=>{
 const reset=openApiSpec.paths['/api/v1/admin/lab/reset'].post;
 const media=reset.requestBody.content['application/json'];
 assert.deepEqual(media.schema.required,['confirmation']);
 assert.equal(media.schema.properties.confirmation.type,'boolean');
 assert.deepEqual(media.schema.properties.confirmation.enum,[true]);
 assert.deepEqual(media.example,{confirmation:true});
 assert.ok(!('security' in reset),'Welcome page reset is intentionally public');
 assert.ok(!('403' in reset.responses),'Reset does not require admin credentials');
});

test('Swagger lists live legitimate cart and customer API operations',()=>{
 const expected={
  '/api/v1/me':['get'],
  '/api/v1/me/profile':['get'],
  '/api/v1/payment-methods':['get'],
  '/api/v1/orders/{id}/payment':['get','post'],
  '/api/v1/limited-purchases':['get'],
  '/api/v1/orders':['get'],
  '/api/v1/orders/{id}':['get'],
  '/api/v1/cart':['get'],
  '/api/v1/cart/merge':['post'],
  '/api/v1/cart/items':['post'],
  '/api/v1/cart/items/{itemId}':['patch','delete'],
  '/api/v1/cart/checkout':['post'],
  '/api/v1/products':['get'],
  '/api/v1/products/search':['get'],
  '/api/v1/products/{id}':['get','patch'],
  '/api/v1/products/{id}/image/import':['post'],
  '/api/v1/admin/lab/reset':['post'],
  '/api/v1/admin/monitor/metrics':['get'],
  '/api/v1/admin/integrations':['get'],
  '/api/v1/admin/integrations/supplier/pending':['get'],
  '/api/v1/admin/integrations/supplier/sync':['post']
 };
 for(const [path,verbs] of Object.entries(expected)){
  assert.ok(path in openApiSpec.paths,'Undocumented legitimate route '+path);
  for(const verb of verbs)assert.ok(verb in openApiSpec.paths[path],'Missing '+verb.toUpperCase()+' '+path);
 }
 assert.ok(!('/api/v2/orders-test' in openApiSpec.paths),'API09 discovery route must remain undocumented');
 for(const obsolete of ['/api/v1/account','/api/v1/account/profile','/api/v1/account/payment-methods','/api/v1/account/limited-purchases','/api/v1/account/orders','/api/v1/account/orders/{id}/payment']){
  assert.ok(!(obsolete in openApiSpec.paths),'Obsolete route must stay undocumented: '+obsolete);
 }
});

test('Swagger operation text does not reveal OWASP challenge solutions',()=>{
 for(const [path,methods] of Object.entries(openApiSpec.paths)){
  for(const [method,operation] of Object.entries(methods)){
   for(const text of [operation.summary,operation.description,...(operation.tags??[])]){
    if(typeof text!=='string')continue;
    assert.doesNotMatch(text,/\\bAPI0?[1-9]\\b|\\bAPI10\\b|challenge|training lab|intentionally missing|unauthenticated reset|no sign-in required|resource consumption/i,path+' '+method+' must use functional documentation without challenge spoilers');
   }
  }
 }
});
