import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalogImage} from '../apps/storefront/src/CatalogArtwork.ts';

const families=[
 'Mechanical Keyboard','Wireless Mouse','USB-C Hub','Laptop Stand',
 'Desk Lamp','Bluetooth Speaker','Webcam','USB-C Cable',
 'Portable SSD','Ergonomic Chair','Monitor Arm','Travel Charger',
 'Gaming Headset','Notebook Dock','Wireless Charger'
];
const variants=['Compact','Pro','Essential','Premium','Studio','Everyday','Ultra','Classic','Portable','Smart'];
const base=2000;
function svgFor(id,name){
 const uri=catalogImage({id,name});
 assert.ok(uri.startsWith('data:image/svg+xml;charset=utf-8,'));
 return decodeURIComponent(uri.slice(uri.indexOf(',')+1));
}
test('all fifteen seeded families render deterministic, accessible premium vector artwork',()=>{
 families.forEach((family,i)=>{
  const id=base+i,name='Compact '+family+' '+String(i+1).padStart(4,'0');
  const svg=svgFor(id,name);
  assert.equal(svg,svgFor(id,name));
  assert.match(svg,/viewBox="0 0 480 360"/);
  assert.match(svg,/<svg /);
  assert.match(svg,/<\/svg>/);
  assert.match(svg,/#0D2538/);
  assert.match(svg,/#F2F5F7/);
  assert.match(svg,/#087F38/);
  assert.doesNotMatch(svg,/linearGradient|radialGradient|#edf6f8|#cee4eb|#8bd5e4/i);
  assert.match(svg,new RegExp(family.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'));
 });
});
test('commercial variants change shapes, highlights and internal model references',()=>{
 // Distinguish actual seeded-style names (variant prefix).
 const keyboard=variants.map((variant,i)=>svgFor(2150+i,variant+' Mechanical Keyboard '+(i+1)));
 assert.equal(new Set(keyboard).size,10);
 const stripModel=x=>x.replace(/MODEL \d{5}/g,'MODEL XXXXX').replace(/aria-label="[^"]+"/g,'aria-label="PRODUCT"');
 assert.notEqual(stripModel(keyboard[0]),stripModel(keyboard[1]));
 assert.notEqual(stripModel(keyboard[1]),stripModel(keyboard[3]));
 assert.notEqual(stripModel(keyboard[0]),stripModel(keyboard[6]));
});
test('custom image URLs and seven bespoke asset paths keep precedence',()=>{
 assert.equal(catalogImage({id:2000,name:'Compact Keyboard',image_path:'https://example.test/custom.png'}),'https://example.test/custom.png');
 assert.equal(catalogImage({id:1000,name:'Mechanical Keyboard'}),'/images/products/1000.svg');
 for(const id of [1000,1001,1002,1003,1006,1100,1101]){
  const uri=catalogImage({id,name:'Any name'});
  assert.equal(uri,'/images/products/'+id+'.svg');
  const svg=readFileSync(new URL('../apps/storefront/public'+uri,import.meta.url),'utf8');
  assert.match(svg,/<svg\b/);
  assert.match(svg,/<\/svg>/);
  assert.match(svg,/#0D2538|#101C27/);
  assert.doesNotMatch(svg,/#80bdcb|#d5e3eb|#f4e3ce|#a59db5|#9bcbd4/i);
 }
});
test('XML-escape user-controlled product names rather than breaking SVG attributes',()=>{
 const svg=svgFor(3111,'Pro Keyboard <script>alert("x")</script> & more');
 assert.doesNotMatch(svg,/<script>/);
 assert.match(svg,/&lt;script&gt;/);
 assert.match(svg,/&amp; more/);
});
