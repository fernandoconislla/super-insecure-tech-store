import type {DatabaseSync} from 'node:sqlite';
import {usd} from './money.js';

// API09 training scenario: an unmanaged v2 orders endpoint was shipped without
// authentication and exposes every order plus linked customer and payment data.
// Query all rows (including newly created orders), not just the original fixtures.
type OrderRow={
 id:number;customer_id:number;status:string;total_cents:number;created_at:string;
 customer_name:string;customer_email:string;
};
type ItemRow={
 order_id:number;product_id:number;name:string;quantity:number;unit_price_cents:number;
};
type PaymentRow={
 order_id:number;brand:string;last4:string;status:string;
};
type LegacyItem={product_id:number;name:string;quantity:number;unit_price:string;subtotal:string};
type LegacyPayment={brand:string;last4:string;status:string};
type LegacyOrder={
 id:number;customer_id:number;status:string;total:string;created_at:string;
 customer:{id:number;name:string;email:string};
 items:LegacyItem[];
 payment:LegacyPayment|null;
};

export function api9LegacyOrders(db:DatabaseSync):LegacyOrder[]{
 const orders=db.prepare(`
  SELECT o.id,o.customer_id,o.status,o.total_cents,o.created_at,
         u.display_name AS customer_name,u.email AS customer_email
  FROM orders o
  JOIN users u ON u.id=o.customer_id
  ORDER BY o.created_at DESC,o.id DESC
 `).all() as unknown as OrderRow[];

 const byId=new Map<number,LegacyOrder>();
 for(const o of orders){
  byId.set(o.id,{
   id:o.id,customer_id:o.customer_id,status:o.status,total:usd(o.total_cents),
   created_at:o.created_at,
   customer:{id:o.customer_id,name:o.customer_name,email:o.customer_email},
   items:[],payment:null
  });
 }

 // Batch fetch associations rather than executing one query per customer order.
 const items=db.prepare(`
  SELECT oi.order_id,oi.product_id,
         COALESCE(NULLIF(oi.product_name,''),p.name,'Product #' || oi.product_id) AS name,
         oi.quantity,oi.unit_price_cents
  FROM order_items oi
  LEFT JOIN products p ON p.id=oi.product_id
  ORDER BY oi.order_id DESC,oi.id
 `).all() as unknown as ItemRow[];
 for(const i of items){
  const order=byId.get(i.order_id);
  if(order)order.items.push({
   product_id:i.product_id,name:i.name,quantity:i.quantity,
   unit_price:usd(i.unit_price_cents),
   subtotal:usd(i.unit_price_cents*i.quantity)
  });
 }

 // Payment information exists for checkout-created orders; seeded orders can
 // legitimately have no recorded payment. Never expose full payment instruments.
 const payments=db.prepare(`
  SELECT op.order_id,pm.brand,pm.last4,op.status
  FROM order_payments op
  JOIN payment_methods pm ON pm.id=op.payment_method_id
 `).all() as unknown as PaymentRow[];
 for(const p of payments){
  const order=byId.get(p.order_id);
  if(order)order.payment={brand:p.brand,last4:p.last4,status:p.status};
 }
 return orders.map(o=>byId.get(o.id)!);
}
