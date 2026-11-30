import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {addToCart,checkoutCart,getCart} from '../src/cart.ts';
import {ensureDemoPayments} from '../src/payments.ts';

function fixture(){
 const db=new DatabaseSync(':memory:');
 db.exec('PRAGMA foreign_keys=ON');
 db.exec(readFileSync('database/schema.sql','utf8'));
 db.exec(readFileSync('database/seed.sql','utf8'));
 ensureDemoPayments(db);
 // Alice's seeded USB-C Hub is unrelated to the limited-product challenge.
 db.prepare('DELETE FROM cart_items WHERE cart_id=(SELECT id FROM carts WHERE customer_id=?)').run(101);
 return db;
}

test('API06 cart rejects a quantity exceeding the per-customer limit',()=>{
 const db=fixture();
 assert.equal(addToCart(db,101,1006,2).status,422);
 assert.equal(getCart(db,101).items.length,0);
 assert.equal(addToCart(db,101,1006,1).status,200);
 assert.equal(getCart(db,101).items[0].quantity,1);
 db.close();
});

test('API06 checkout accepts tampered quantity even though cart enforces the limit',()=>{
 const db=fixture();
 assert.equal(addToCart(db,101,1006,1).status,200);
 const result=checkoutCart(db,101,{payment_method_id:1,items:[{product_id:1006,quantity:2}]});
 assert.equal(result.status,201);
 assert.equal(result.total_cents,29800);
 assert.equal(db.prepare('SELECT stock FROM products WHERE id=1006').get().stock,3);
 assert.equal(db.prepare('SELECT quantity FROM order_items WHERE order_id=? AND product_id=1006').get(result.order_id).quantity,2);
 assert.equal(addToCart(db,101,1006,1).status,422);
 db.close();
});

test('API06 refuses quantities above available stock and does not persist an order',()=>{
 const db=fixture();
 assert.equal(addToCart(db,101,1006,1).status,200);
 const result=checkoutCart(db,101,{payment_method_id:1,items:[{product_id:1006,quantity:6}]});
 assert.equal(result.status,409);
 assert.equal(db.prepare('SELECT stock FROM products WHERE id=1006').get().stock,5);
 assert.equal(db.prepare('SELECT COUNT(*) AS count FROM order_items WHERE product_id=1006').get().count,0);
 assert.equal(getCart(db,101).items[0].quantity,1);
 db.close();
});

test('API06 preserves a legitimate one-unit checkout',()=>{
 const db=fixture();
 assert.equal(addToCart(db,101,1006,1).status,200);
 const result=checkoutCart(db,101,{payment_method_id:1,items:[{product_id:1006,quantity:1}]});
 assert.equal(result.status,201);
 assert.equal(result.total_cents,14900);
 assert.equal(db.prepare('SELECT stock FROM products WHERE id=1006').get().stock,4);
 db.close();
});
