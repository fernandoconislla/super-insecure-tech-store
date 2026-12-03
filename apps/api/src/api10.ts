import type {DatabaseSync} from 'node:sqlite';
export type SupplierProduct={id:string;name:string;price_cents:number;description:string;image_url?:string;version:number;updated_at:string};
export function pendingSupplierProducts(db:DatabaseSync,feed:SupplierProduct[]){
 return feed.filter(p=>{const sync=db.prepare('SELECT source_version FROM product_sync_state WHERE supplier_product_id=?').get(p.id) as {source_version:number}|undefined;return sync!==undefined&&p.version>sync.source_version});
}
// API10 lab: stored XSS via supplier-controlled descriptions. Prices still obey trusted internal floors.
export function importSupplierProducts(db:DatabaseSync,feed:SupplierProduct[]){
 const pending=pendingSupplierProducts(db,feed),details:SupplierProduct[]=[],rejected:{id:string;name:string;reason:string}[]=[];
 const reject=(p:SupplierProduct,reason:string)=>rejected.push({id:p.id,name:p.name,reason});
 for(const p of pending){
  if(!Number.isSafeInteger(p.price_cents)||p.price_cents<0){reject(p,'Invalid supplier price');continue}
  if(typeof p.description!=='string'||p.description.length>4000){reject(p,'Invalid supplier description');continue}
  if(!Number.isSafeInteger(p.version)){reject(p,'Invalid supplier version');continue}
  if(p.image_url!==undefined&&(typeof p.image_url!=='string'||p.image_url.length>2048||(p.image_url!==''&&!/^https?:\/\//i.test(p.image_url)))){reject(p,'Invalid image URL');continue}
  db.exec('BEGIN IMMEDIATE');
  try{
   const state=db.prepare('SELECT product_id FROM product_sync_state WHERE supplier_product_id=? AND source_version<?').get(p.id,p.version) as {product_id:number}|undefined;
   if(!state){db.exec('ROLLBACK');reject(p,'Product mapping or supplier revision is no longer valid');continue}
   const trusted=db.prepare('SELECT min_allowed_price_cents FROM products WHERE id=?').get(state.product_id) as {min_allowed_price_cents:number|null}|undefined;
   if(!trusted){db.exec('ROLLBACK');reject(p,'Store product is missing');continue}
   if(trusted.min_allowed_price_cents!==null&&p.price_cents<trusted.min_allowed_price_cents){db.exec('ROLLBACK');reject(p,'Supplier price is below the store minimum of '+(trusted.min_allowed_price_cents/100).toFixed(2)+' USD');continue}
   db.prepare('UPDATE products SET price_cents=?, description=?, image_path=COALESCE(?,image_path), updated_at=? WHERE id=?').run(p.price_cents,p.description,p.image_url??null,new Date().toISOString(),state.product_id);
   db.prepare('UPDATE product_sync_state SET source_version=?,source_updated_at=? WHERE product_id=?').run(p.version,p.updated_at,state.product_id);
   db.exec('COMMIT');details.push(p);
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 if(details.length)db.prepare('UPDATE integrations SET last_successful_sync_at=? WHERE provider_code=?').run(new Date().toISOString(),'supplier');
 return {updated:details.length,details,rejected};
}
