/**
 * Deterministic SVG merchandise illustrations.
 * A single premium, high-contrast visual language is shared by the seven
 * bespoke assets and the 39,993 generated product records.
 * No randomness, external image requests, gradient fills or large asset sets.
 */
type ProductArtwork={id:number;name:string;image_path?:string|null};
type Family='keyboard'|'mouse'|'hub'|'stand'|'lamp'|'speaker'|'webcam'|'cable'|'ssd'|'chair'|'arm'|'charger'|'headset'|'dock'|'wireless-charger'|'monitor'|'laptop';
const bespoke=new Set([1000,1001,1002,1003,1006,1100,1101]);
const C={
  navy:'#0D2538',graphite:'#1C2C39',deep:'#101C27',mid:'#314857',
  metal:'#8B9DA8',silver:'#D9E2E7',white:'#F8FAFC',
  green:'#087F38',glow:'#21B268',background:'#F2F5F7',shade:'#E3E9ED'
} as const;
const r=(x:number,y:number,w:number,h:number,rad:number,fill:string,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="${fill}" ${extra}/>`;
const line=(path:string,color:string,width:number,extra='')=>`<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const circle=(x:number,y:number,rad:number,fill:string,extra='')=>`<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${extra}/>`;
const poly=(path:string,fill:string,extra='')=>`<path d="${path}" fill="${fill}" ${extra}/>`;
const escapeText=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const variants=['Compact','Pro','Essential','Premium','Studio','Everyday','Ultra','Classic','Portable','Smart'];
function familyFor(name:string):Family{
 const n=name.toLowerCase();
 if(/keyboard/.test(n))return 'keyboard';
 if(/mouse/.test(n))return 'mouse';
 if(/usb-c hub|adapter hub|\bhub\b/.test(n))return 'hub';
 if(/laptop stand|\bstand\b/.test(n))return 'stand';
 if(/desk lamp|\blamp\b/.test(n))return 'lamp';
 if(/bluetooth speaker|\bspeaker\b/.test(n))return 'speaker';
 if(/\bwebcam\b/.test(n))return 'webcam';
 if(/usb-c cable|\bcable\b/.test(n))return 'cable';
 if(/\bssd\b/.test(n))return 'ssd';
 if(/\bchair\b/.test(n))return 'chair';
 if(/monitor arm|\barm\b/.test(n))return 'arm';
 if(/wireless charger/.test(n))return 'wireless-charger';
 if(/travel charger|\bcharger\b|power adapter/.test(n))return 'charger';
 if(/headset|headphones/.test(n))return 'headset';
 if(/notebook dock|\bdock\b/.test(n))return 'dock';
 if(/\blaptop\b|\bnotebook\b/.test(n))return 'laptop';
 if(/\bmonitor\b/.test(n))return 'monitor';
 return 'hub';
}
function variantFor(name:string,id:number):number{
 const index=variants.findIndex(word=>name.toLowerCase().startsWith(word.toLowerCase()+' '));
 return index<0?Math.abs(id)%10:index;
}
function artwork(family:Family,v:number,id:number):string{
 const compact=[0,2,7,8].includes(v);
 const performance=[1,3,6].includes(v);
 const wide=performance?1:0;
 const accent=v===2||v===7?C.green:C.glow;
 const shell=v===3||v===6?C.navy:C.graphite;
 const edge=v===3||v===4?C.metal:C.mid;
 const small=(id%3);
 let a='';
 switch(family){
  case 'keyboard':{
   const w=compact?288:wide?350:320, x=(480-w)/2, y=140+(small%2)*3, h=126;
   const cols=compact?12:wide?15:13,dx=(w-36)/cols,rows=5;
   a+=r(x-3,y+10,w+6,h+5,16,C.deep)+r(x,y,w,h,14,shell)+r(x+9,y+8,w-18,h-20,10,edge);
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const keyFill=(col===0&&row===rows-1)||(col===cols-1&&row<2)||(row===0&&col===cols-2)?accent:C.silver;
    a+=r(Math.round(x+18+col*dx),Math.round(y+17+row*20),Math.max(8,Math.round(dx-5)),14,3,keyFill);
   }
   if(performance)a+=r(x+28,y+h-12,w-56,4,2,accent);
   break;
  }
  case 'mouse':{
   const x=compact?191:181,w=compact?98:118;
   a+=`<path d="M240 93 C${x+20} 93 ${x} 142 ${x} 209 C${x} 283 212 299 240 299 C268 299 ${x+w} 283 ${x+w} 209 C${x+w} 142 ${x+w-20} 93 240 93Z" fill="${C.deep}"/>`;
   a+=`<path d="M240 103 C${x+26} 103 ${x+11} 149 ${x+11} 209 C${x+11} 273 217 285 240 285 C263 285 ${x+w-11} 273 ${x+w-11} 209 C${x+w-11} 149 ${x+w-26} 103 240 103Z" fill="${shell}"/>`;
   a+=line('M240 112 V175',edge,4)+r(234,142,12,31,6,accent)+line('M206 245 Q240 267 274 245',accent,3);
   if(performance)a+=line('M207 191 L222 183 M273 191 L258 183',C.metal,3);
   break;
  }
  case 'hub':{
   const count=compact?3:wide?6:4,w=compact?235:wide?320:275,x=(480-w)/2;
   a+=line('M'+(x+w-12)+' 202 Q405 172 419 204 T460 194',C.graphite,14);
   a+=r(x,151,w,116,19,C.deep)+r(x+8,157,w-16,101,15,shell)+r(x+13,162,w-26,12,5,edge);
   for(let i=0;i<count;i++){
    const cw=(w-46)/count;
    a+=r(Math.round(x+22+i*cw),191,Math.round(cw-10),38,5,C.deep)
      +r(Math.round(x+26+i*cw),195,Math.round(cw-18),29,3,i===0?accent:C.metal);
   }
   a+=circle(x+w-20,247,3,accent);
   break;
  }
  case 'stand':{
   const w=compact?200:260;
   a+=poly(`M${240-w/2} 235 L${240+w/2} 163 L${240+w/2+13} 190 L${240-w/2+12} 261Z`,shell);
   a+=line(`M${240-w/2+20} 247 L${240+w/2-10} 176`,edge,9);
   a+=poly('M255 205 L305 293 H277 L237 221Z',C.mid);
   a+=r(152,288,178,17,6,C.deep)+r(168,290,144,5,2,accent);
   a+=r(140,238,20,8,3,accent);
   break;
  }
  case 'lamp':{
   const shift=compact?12:0;
   a+=r(180,281,130,16,8,C.deep)+r(191,279,108,7,3,edge);
   a+=line(`M${245+shift} 282 L${255+shift} 201 L${200+shift} 159`,shell,16);
   a+=line(`M${245+shift} 282 L${255+shift} 201 L${200+shift} 159`,edge,5);
   a+=circle(255+shift,200,11,C.deep)+circle(200+shift,159,10,accent);
   a+=poly(`M${139+shift} 121 H${217+shift} L${236+shift} 168 H${121+shift}Z`,shell)
      +r(126+shift,166,110,8,3,accent);
   break;
  }
  case 'speaker':{
   const w=compact?158:wide?240:198,x=(480-w)/2;
   a+=r(x,105,w,185,23,C.deep)+r(x+9,113,w-18,167,17,shell);
   a+=r(x+20,123,w-40,13,6,edge)+circle(240,216,57,C.deep)+circle(240,216,45,C.mid)
     +circle(240,216,30,C.graphite)+circle(240,216,13,accent);
   a+=circle(x+w-24,133,5,accent);
   if(performance)a+=line(`M${x+23} 263 H${x+w-23}`,accent,4);
   break;
  }
  case 'webcam':{
   const w=compact?194:244,x=(480-w)/2;
   a+=r(x,137,w,111,32,C.deep)+r(x+9,146,w-18,93,26,shell);
   a+=circle(240,193,42,C.navy)+circle(240,193,31,edge)+circle(240,193,23,C.deep)
      +circle(240,193,14,C.green)+circle(233,187,5,C.white);
   a+=circle(x+22,161,4,accent)+r(217,247,46,19,6,C.mid)+r(174,265,132,14,7,C.deep);
   if(performance)a+=r(x+30,224,w-60,4,2,accent);
   break;
  }
  case 'cable':{
   a+=line('M146 152 C102 155 115 269 211 267 C326 266 331 148 385 166',C.deep,20);
   a+=line('M146 152 C102 155 115 269 211 267 C326 266 331 148 385 166',edge,6);
   a+=r(103,126,60,48,9,shell)+r(110,132,46,15,4,edge)+r(119,113,26,20,3,C.metal);
   a+=r(367,145,60,42,9,shell)+r(375,150,44,17,4,accent)+r(380,128,34,22,3,C.metal);
   if(performance)a+=r(124,157,16,5,2,accent);
   break;
  }
  case 'ssd':{
   const w=compact?148:178,x=(480-w)/2;
   a+=r(x,102,w,192,19,C.deep)+r(x+8,110,w-16,175,14,shell);
   a+=r(x+18,122,w-36,116,10,C.mid)+r(x+25,130,w-50,6,3,accent);
   a+=line(`M${x+30} 219 H${x+w-30}`,edge,2);
   a+=r(x+43,253,w-86,7,3,C.metal)+circle(x+w-25,267,4,accent);
   if(performance)a+=r(x+40,156,w-80,37,5,C.navy);
   break;
  }
  case 'chair':{
   a+=r(174,91,132,156,28,C.deep)+r(184,100,112,136,23,shell);
   a+=poly('M191 120 Q240 150 289 120 V192 Q240 216 191 192Z',C.mid)
     +r(169,230,142,37,14,C.deep)+r(184,232,112,19,9,edge);
   a+=line('M161 204 L152 253 M319 204 L328 253',C.graphite,13);
   a+=line('M240 265 V300 M173 310 H307',C.deep,15);
   a+=circle(173,311,8,C.graphite)+circle(307,311,8,C.graphite);
   if(performance)a+=r(231,126,18,77,9,accent);
   break;
  }
  case 'arm':{
   a+=r(174,280,134,17,6,C.deep)+r(226,239,27,50,5,shell);
   a+=line('M239 240 L293 168 L177 133',C.deep,23)
      +line('M239 240 L293 168 L177 133',edge,9);
   a+=circle(293,168,17,C.deep)+circle(293,168,8,accent);
   a+=r(120,119,92,31,9,shell)+r(131,128,70,9,4,edge);
   if(performance)a+=line('M239 237 L239 200',accent,4);
   break;
  }
  case 'charger':{
   const w=compact?153:190,x=(480-w)/2;
   a+=r(x,141,w,138,25,C.deep)+r(x+8,148,w-16,124,20,shell)
      +r(x+23,158,w-46,11,5,edge);
   a+=r(x+39,109,18,41,5,C.metal)+r(x+w-56,109,18,41,5,C.metal);
   const ports=performance?3:2;
   for(let i=0;i<ports;i++)a+=r(x+35+i*((w-70)/ports),206,Math.max(18,(w-70)/ports-12),18,5,i===0?accent:C.deep);
   a+=circle(x+w-24,253,4,accent);
   break;
  }
  case 'headset':{
   const spread=compact?88:112;
   a+=line(`M${240-spread} 235 V180 C${240-spread} 43 ${240+spread} 43 ${240+spread} 180 V235`,C.deep,36);
   a+=line(`M${240-spread} 215 V180 C${240-spread} 65 ${240+spread} 65 ${240+spread} 180 V215`,edge,13);
   a+=r(240-spread-31,197,65,94,24,C.deep)+r(240-spread-22,207,47,73,18,shell);
   a+=r(240+spread-34,197,65,94,24,C.deep)+r(240+spread-25,207,47,73,18,shell);
   a+=r(240-spread-16,221,7,36,3,accent)+r(240+spread+9,221,7,36,3,accent);
   if(performance)a+=line(`M${240+spread} 261 Q${240+spread+32} 283 307 266`,C.mid,7);
   break;
  }
  case 'dock':{
   const w=compact?274:340,x=(480-w)/2;
   a+=poly(`M${x+25} 177 H${x+w-25} L${x+w} 218 H${x}Z`,C.mid);
   a+=r(x,218,w,65,11,C.deep)+r(x+7,225,w-14,50,7,shell);
   const ports=performance?6:4;
   for(let i=0;i<ports;i++)a+=r(Math.round(x+25+i*(w-50)/ports),244,Math.round((w-50)/ports-12),16,3,i===1?accent:C.deep);
   a+=line(`M${x+27} 181 H${x+w-27}`,edge,5);
   break;
  }
  case 'wireless-charger':{
   a+=`<ellipse cx="240" cy="244" rx="${compact?109:139}" ry="54" fill="${C.deep}"/>`;
   a+=`<ellipse cx="240" cy="230" rx="${compact?109:139}" ry="54" fill="${shell}"/>`;
   a+=`<ellipse cx="240" cy="226" rx="77" ry="33" fill="none" stroke="${accent}" stroke-width="5"/>`;
   a+=line('M237 212 L224 235 H241 L233 254 L259 223 H241 L248 211',C.silver,6);
   a+=r(361,246,43,12,5,C.graphite);
   break;
  }
  case 'monitor':{
   a+=r(94,84,292,190,15,C.deep)+r(107,97,266,162,5,C.navy)
      +poly('M115 245 L177 177 L231 214 L293 138 L369 219 V255 H115Z',C.mid)
      +line('M125 210 L184 169 L228 191 L289 126 L357 159',accent,5)
      +r(225,273,30,29,3,edge)+r(180,302,120,12,6,C.deep);
   break;
  }
  case 'laptop':{
   const w=compact?253:287,x=(480-w)/2;
   a+=r(x,84,w,200,14,C.deep)+r(x+11,95,w-22,173,5,C.navy)
     +poly(`M${x+16} 258 L${x+71} 186 L${x+135} 215 L${x+w-17} 135 V267 H${x+16}Z`,C.mid)
     +line(`M${x+27} 208 L${x+86} 159 L${x+159} 197 L${x+w-27} 143`,accent,5)
     +poly(`M${x-29} 284 H${x+w+29} L${x+w+54} 309 Q${x+w+53} 317 ${x+w+37} 317 H${x-37} Q${x-53} 317 ${x-54} 309Z`,edge)
     +r(211,293,58,9,4,C.graphite);
   break;
  }
 }
 // Common functional, premium details: discrete construction highlights.
 return a;
}
export function catalogImage<T extends ProductArtwork>(p:T):string{
 if(p.image_path)return p.image_path;
 if(bespoke.has(p.id))return '/images/products/'+p.id+'.svg';
 const family=familyFor(p.name),variant=variantFor(p.name,p.id);
 const motif=artwork(family,variant,p.id);
 const label=escapeText(p.name.slice(0,39));
 const familyLabel=family.replace(/-/g,' ').toUpperCase();
 const model=String(p.id).padStart(5,'0');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" role="img" aria-label="${label}">
  <rect width="480" height="360" fill="${C.background}"/>
  <rect x="0" y="0" width="480" height="7" fill="${C.navy}"/>
  <rect x="28" y="30" width="7" height="23" rx="2" fill="${C.green}"/>
  <text x="46" y="43" font-family="Arial,sans-serif" font-size="10" font-weight="700" letter-spacing="2" fill="${C.navy}">TECH / STORE</text>
  <text x="450" y="43" text-anchor="end" font-family="Arial,sans-serif" font-size="10" letter-spacing="1" fill="${C.mid}">MODEL ${model}</text>
  <ellipse cx="240" cy="311" rx="139" ry="12" fill="${C.shade}"/>
  ${motif}
  <path d="M28 323 H452" stroke="${C.silver}" stroke-width="1.5"/>
  <rect x="28" y="335" width="19" height="3" rx="1.5" fill="${C.green}"/>
  <text x="54" y="341" font-family="Arial,sans-serif" font-size="10" font-weight="700" letter-spacing="1.3" fill="${C.mid}">${familyLabel}</text>
  </svg>`;
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
