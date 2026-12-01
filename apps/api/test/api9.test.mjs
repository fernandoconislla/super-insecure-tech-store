import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api9LegacyOrders} from '../dist/api9.js';
import {ensureDemoPayments} from '../src/payments.ts';

function fixture(){
 const db=new DatabaseSync(':memory:');
 db.exec('PRAGMA foreign_keys=ON');
 db.exec(readFileSync('database/schema.sql','utf8'));
 db.exec(readFileSync('database/seed.sql','utf8'));
 ensureDemoPayments(db);
 return db;
}

test('API09 v2 lists ALL seeded orders with customer identities and product details',()=>{
 const db=fixture();
 try{
  const orders=api9LegacyOrders(db);
  assert.deepEqual(orders.map(o=>o.id),[5002,5001]);
  assert.deepEqual(orders.map(o=>o.customer_id),[102,101]);
  const bob=orders[0];
  assert.deepEqual(bob.customer,{id:102,name:'Bob Wilson',email:'bob@tech-store.com'});
  assert.equal(bob.total,'229.00');
  assert.deepEqual(bob.items,[{
   product_id:1003,name:'27-inch Monitor',quantity:1,unit_price:'229.00',subtotal:'229.00'
  }]);
  assert.equal(bob.payment,null);
  assert.equal(orders[1].customer.email,'alice@tech-store.com');
  assert.equal(orders[1].items[0].unit_price,'29.00');
  assert.ok(!JSON.stringify(orders).includes('password_hash'));
  assert.ok(!JSON.stringify(orders).includes('experimental'));
 }finally{db.close();}
});

test('API09 v2 also exposes newly created orders, their payment receipts and all statuses',()=>{
 const db=fixture();
 try{
  // An actual checkout persists a simulated masked payment instrument.
  db.prepare("INSERT INTO orders(id,customer_id,status,total_cents,created_at) VALUES(6001,102,'confirmed',7800,'2026-11-30T10:00:00Z')").run();
  db.prepare("INSERT INTO order_items(order_id,product_id,quantity,unit_price_cents,product_name) VALUES(6001,1001,2,3900,'Original USB-C Hub')").run();
  const method=db.prepare("SELECT id FROM payment_methods WHERE customer_id=102").get();
  db.prepare("INSERT INTO order_payments(order_id,payment_method_id,status,created_at) VALUES(6001,?,'simulated','2026-11-30T10:00:00Z')").run(method.id);
  // Every order means drafts, too; the v1 customer list omits these.
  db.prepare("INSERT INTO orders(id,customer_id,status,total_cents,created_at) VALUES(6002,101,'draft',0,'2026-11-30T11:00:00Z')").run();

  const orders=api9LegacyOrders(db);
  assert.deepEqual(orders.map(o=>o.id),[6002,6001,5002,5001]);
  assert.deepEqual(orders[0].items,[]);
  assert.equal(orders[0].payment,null);
  const paid=orders[1];
  assert.deepEqual(paid.customer,{id:102,name:'Bob Wilson',email:'bob@tech-store.com'});
  assert.deepEqual(paid.items,[{
   product_id:1001,name:'Original USB-C Hub',quantity:2,unit_price:'39.00',subtotal:'78.00'
  }]);
  assert.deepEqual(paid.payment,{brand:'Visa',last4:'4242',status:'simulated'});
  assert.equal(paid.total,'78.00');
  assert.ok(!('payment_method_id' in paid.payment));
  assert.ok(!('password_hash' in paid.customer));
 }finally{db.close();}
});
