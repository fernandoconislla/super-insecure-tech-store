(function () {
  'use strict';
  // Text-only localization. HTTP bodies, endpoints, JSON properties, user input,
  // and intentionally vulnerable markup are not rewritten or sanitized.
  var cookieName='tech_store_language';
  var dictionary=window.SITS_ES||{};
  var originalNodes=new WeakMap();
  var originalAttributes=new WeakMap();
  var current='en';
  var originalPageTitle=document.title;
  var working=false;
  var scheduled=false;

  function storedLanguage() {
    var value=document.cookie.split(';').map(function(x){return x.trim();}).find(function(x){return x.indexOf(cookieName+'=')===0;});
    return value&&value.split('=')[1]==='es'?'es':'en';
  }
  function setLanguage(language) {
    if(language!=='es'&&language!=='en')return;
    document.cookie=cookieName+'='+language+'; Path=/; SameSite=Lax; Max-Age=31536000';
    current=language;
    document.documentElement.lang=language;
    refresh();
    window.dispatchEvent(new CustomEvent('site-language-change',{detail:{language:language}}));
  }
  function preserveSpacing(original,value){
    var m=/^(\s*)([\s\S]*?)(\s*)$/.exec(original);
    return (m?m[1]:'')+value+(m?m[3]:'');
  }
  function translateString(source){
    if(current==='en'||!source||!source.trim())return source;
    var key=source.trim();
    if(Object.prototype.hasOwnProperty.call(dictionary,key))return preserveSpacing(source,dictionary[key]);
    var rules=[
      [/^Challenge (\d+) of 10$/,function(m){return 'Desafío '+m[1]+' de 10';}],
      [/^Choose challenge · (API\d+)$/,function(m){return 'Elegir desafío · '+m[1];}],
      [/^Results for [“"](.+)[”"]$/,function(m){return 'Resultados de «'+m[1]+'»';}],
      [/^Order #(\d+)$/i,function(m){return (key[0]==='O'?'Pedido':'PEDIDO')+' #'+m[1];}],
      [/^ORDER #(\d+)$/,function(m){return 'PEDIDO #'+m[1];}],
      [/^Product #(\d+)$/,function(m){return 'Producto #'+m[1];}],
      [/^Product #(\d+) · (.+)$/,function(m){return 'Producto #'+m[1]+' · '+translateString(m[2]);}],
      [/^Revision (\d+)( · .+)?$/,function(m){return 'Revisión '+m[1]+(m[2]||'');}],
      [/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2}), (\d{4})$/,function(m){return ({Jan:'ene',Feb:'feb',Mar:'mar',Apr:'abr',May:'may',Jun:'jun',Jul:'jul',Aug:'ago',Sep:'sep',Oct:'oct',Nov:'nov',Dec:'dic'})[m[1]]+' '+m[2]+', '+m[3];}],
      [/^Last reading: (.+)$/,function(m){return 'Última lectura: '+m[1];}],
      [/^(\d+) active products$/,function(m){return m[1]+' productos activos';}],
      [/^(\d+) available$/,function(m){return m[1]+' disponibles';}],
      [/^(\d+) products?$/,function(m){return m[1]+' productos';}],
      [/^MAX\. (\d+) PER CUSTOMER$/,function(m){return 'MÁX. '+m[1]+' POR CLIENTE';}],
      [/^Maximum (\d+) per customer$/,function(m){return 'Máximo '+m[1]+' por cliente';}],
      [/^Limited edition · Maximum (\d+) per customer$/,function(m){return 'Edición limitada · Máximo '+m[1]+' por cliente';}],
      [/^(\d+) in stock$/,function(m){return m[1]+' disponibles';}],
      [/^Only (\d+) left$/,function(m){return 'Solo quedan '+m[1];}],
      [/^Expires (\d{2}\/\d{4})$/,function(m){return 'Vence '+m[1];}],
      [/^Open (.+) ↗$/,function(m){return 'Abrir '+m[1]+' ↗';}],
      [/^View (.+) →$/,function(m){return 'Ver '+translateString(m[1])+' →';}],
      [/^(\d+) of (\d+) products$/,function(m){return m[1]+' de '+m[2]+' productos';}],
      [/^Showing (\d+) of (\d+) products$/,function(m){return 'Mostrando '+m[1]+' de '+m[2]+' productos';}],
      [/^(\d+) results?$/,function(m){return m[1]+' resultados';}],
      [/^Loaded (\d+) products?$/,function(m){return m[1]+' productos cargados';}],
      [/^Confirmed$/,function(){return 'Confirmado';}],
      [/^● Confirmed$/,function(){return '● Confirmado';}],
      [/^● Live$/,function(){return '● En vivo';}],
      [/^(\d+) · version (\d+)$/,function(m){return m[1]+' · versión '+m[2];}],
      [/^(.+) · (\d+) available · ID (.+)$/,function(m){return translateString(m[1])+' · '+m[2]+' disponibles · ID '+m[3];}],
      [/^(.+) · No real payments ·$/,function(m){return translateString(m[1])+' · Sin pagos reales ·';}],
      [/^Super Insecure Tech Store (.+) for everyday work\. Model (\d+)\.$/,function(m){return 'Super Insecure Tech Store '+translateString(m[1])+' para el trabajo diario. Modelo '+m[2]+'.';}],
      [/^(Compact|Pro|Essential|Premium|Studio|Everyday|Ultra|Classic|Portable|Smart) (Mechanical Keyboard|Wireless Mouse|USB-C Hub|Laptop Stand|Desk Lamp|Bluetooth Speaker|Webcam|USB-C Cable|Portable SSD|Ergonomic Chair|Monitor Arm|Travel Charger|Gaming Headset|Notebook Dock|Wireless Charger) (\d+)$/,function(m){
        return translateString(m[1])+' '+translateString(m[2])+' '+m[3];
      }]
    ];
    for(var i=0;i<rules.length;i++){
      var match=key.match(rules[i][0]);
      if(match)return preserveSpacing(source,rules[i][1](match));
    }
    return source;
  }
  function translatableNode(node){
    var parent=node.parentElement;
    if(!parent)return false;
    return !parent.closest('script,style,pre,code,kbd,samp,svg,noscript,textarea,[data-no-translate],#sits-language-switch');
  }
  function translateNode(node){
    if(!translatableNode(node))return;
    var cached=originalNodes.get(node);
    var raw=node.nodeValue||'';
    var original=cached&&cached.output===raw?cached.original:raw;
    var translated=translateString(original);
    if(translated!==raw)node.nodeValue=translated;
    originalNodes.set(node,{original:original,output:translated});
  }
  function translateAttribute(el,attribute) {
    if(el.closest('pre,code,[data-no-translate],#sits-language-switch'))return;
    if(!el.hasAttribute(attribute))return;
    var cache=originalAttributes.get(el)||{};
    var raw=el.getAttribute(attribute)||'';
    var entry=cache[attribute];
    var original=entry&&entry.output===raw?entry.original:raw;
    var translated=translateString(original);
    if(translated!==raw)el.setAttribute(attribute,translated);
    cache[attribute]={original:original,output:translated};
    originalAttributes.set(el,cache);
  }
  function translateElement(el){
    if(!el||el.nodeType!==1)return;
    if(el.matches('script,style,pre,code,kbd,samp,svg,noscript,textarea,[data-no-translate],#sits-language-switch'))return;
    ['placeholder','aria-label','title','alt'].forEach(function(a){translateAttribute(el,a);});
    Array.from(el.childNodes).forEach(function(child){
      if(child.nodeType===3)translateNode(child);
      else if(child.nodeType===1)translateElement(child);
    });
  }
  function ensureSelector(){
    var slot=document.querySelector('[data-sits-language-slot]');
    var root=slot||document.body;
    if(!root)return;
    var existing=document.getElementById('sits-language-switch');
    if(existing){
      if(existing.parentNode!==root)root.appendChild(existing);
      existing.classList.toggle('sits-language-floating',!slot);
      existing.classList.toggle('sits-language-dark',!!slot&&slot.getAttribute('data-sits-language-slot')==='dark');
      return;
    }
    var container=document.createElement('div');
    container.id='sits-language-switch';
    container.className=slot?(slot.getAttribute('data-sits-language-slot')==='dark'?'sits-language-dark':''):'sits-language-floating';
    container.setAttribute('role','group');
    container.setAttribute('aria-label','Language / Idioma');
    container.innerHTML='<button type="button" data-language="en" aria-label="English">EN</button><button type="button" data-language="es" aria-label="Español">ES</button>';
    container.addEventListener('click',function(e){
      var button=e.target.closest('button[data-language]');
      if(button)setLanguage(button.getAttribute('data-language'));
    });
    root.appendChild(container);
  }
  function updateSelector(){
    var box=document.getElementById('sits-language-switch');
    if(!box)return;
    Array.from(box.querySelectorAll('button')).forEach(function(button){
      var selected=button.getAttribute('data-language')===current;
      button.setAttribute('aria-pressed',String(selected));
      button.classList.toggle('selected',selected);
    });
  }
  // Pair displayed English source nodes with Spanish strings by challenge ID.
  // This avoids rewriting the TSX source or the HTTP examples shown in <pre>.
  function registerVisibleText(element,translation) {
    if(!element||typeof translation!=='string')return;
    var node=Array.from(element.childNodes).find(function(child){
      return child.nodeType===3&&Boolean(child.nodeValue&&child.nodeValue.trim());
    });
    if(!node)return;
    var state=originalNodes.get(node);
    var original=state&&state.output===node.nodeValue?state.original:node.nodeValue;
    dictionary[original.trim()]=translation;
  }
  function registerChallengeTexts(){
    var data=window.SITS_CHALLENGE_ES;
    if(!data)return;
    var keys=['api01','api02','api03','api04','api05','api06','api07','api08','api09','api10'];
    document.querySelectorAll('.guide-challenge-link').forEach(function(card,i){
      var item=data[keys[i]];
      if(!item)return;
      registerVisibleText(card.querySelector('.guide-challenge-title strong'),item.title);
      registerVisibleText(card.querySelector('.guide-challenge-description'),item.teaser);
    });
    document.querySelectorAll('.challenge-sidebar nav button').forEach(function(button,i){
      var item=data[keys[i]];
      if(item)registerVisibleText(button.querySelector('span'),item.title);
    });
    document.querySelectorAll('.challenge-mobile-picker > div > button').forEach(function(button,i){
      var item=data[keys[i]];
      if(item)registerVisibleText(button,keys[i].toUpperCase()+' · '+item.title);
    });
    var detail=document.querySelector('.challenge-detail');
    if(!detail)return;
    var id=(detail.querySelector('.challenge-detail-top span')?.textContent||'').toLowerCase().slice(0,5);
    var content=data[id];
    if(!content)return;
    registerVisibleText(detail.querySelector(':scope > h2'),content.title);
    registerVisibleText(detail.querySelector('.challenge-category strong'),content.subtitle);
    var sections=detail.querySelectorAll(':scope > section');
    if(sections.length){
      var paras=sections[0].querySelectorAll('p');
      registerVisibleText(paras[0],content.scenario);
      registerVisibleText(paras[1]?.querySelector('strong'),content.question);
    }
    detail.querySelectorAll('.challenge-solution-steps > li').forEach(function(li,i){
      var step=content.steps[i];
      if(!step)return;
      registerVisibleText(li.querySelector('h5'),step[0]);
      registerVisibleText(li.querySelector(':scope > p:not(.challenge-expected)'),step[1]);
      registerVisibleText(li.querySelector('p.challenge-expected'),step[2]);
    });
    var concluding=detail.querySelectorAll('.challenge-solution > p:not(.challenge-disclaimer)');
    registerVisibleText(concluding[0],content.root);
    registerVisibleText(concluding[1],content.fix);
    registerVisibleText(concluding[2],content.after);
  }
  function refresh(){
    if(working)return;
    working=true;
    try {
      current=storedLanguage();
      document.documentElement.lang=current;
      document.title=current==='es'&&dictionary[originalPageTitle]?dictionary[originalPageTitle]:originalPageTitle;
      ensureSelector();
      registerChallengeTexts();
      translateElement(document.body);
      updateSelector();
    } finally {working=false;}
  }
  function schedule(){
    if(scheduled)return;
    scheduled=true;
    requestAnimationFrame(function(){scheduled=false;refresh();});
  }
  function initialize(){
    if(location.pathname==='/api/docs'||location.pathname.startsWith('/api/docs/'))return;
    var style=document.createElement('style');
    style.textContent='#sits-language-switch{display:inline-flex;align-items:center;gap:2px;flex-shrink:0;padding:4px;border:1px solid #c9d6de;border-radius:9px;background:#f1f5f8;font:700 12px system-ui,Arial,sans-serif;white-space:nowrap}#sits-language-switch:before{content:"";display:block;flex:0 0 18px;width:18px;height:18px;margin:0 4px 0 5px;background-color:currentColor;-webkit-mask:center / contain no-repeat url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Ccircle cx=%2712%27 cy=%2712%27 r=%279%27 fill=%27none%27 stroke=%27black%27 stroke-width=%271.8%27/%3E%3Cpath d=%27M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18%27 fill=%27none%27 stroke=%27black%27 stroke-width=%271.8%27/%3E%3C/svg%3E");mask:center / contain no-repeat url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Ccircle cx=%2712%27 cy=%2712%27 r=%279%27 fill=%27none%27 stroke=%27black%27 stroke-width=%271.8%27/%3E%3Cpath d=%27M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18%27 fill=%27none%27 stroke=%27black%27 stroke-width=%271.8%27/%3E%3C/svg%3E")}#sits-language-switch button{appearance:none;min-width:36px;min-height:32px;padding:5px 8px;cursor:pointer;border:0;border-radius:6px;background:transparent;color:#23475b;font:inherit}#sits-language-switch button.selected{background:#fff;color:#092b60;box-shadow:0 1px 4px #0002}#sits-language-switch button:focus-visible{outline:2px solid #38bdf8;outline-offset:2px}#sits-language-switch.sits-language-dark{background:#163c50;border-color:#3e6577;color:#fff}#sits-language-switch.sits-language-dark button{color:#fff}#sits-language-switch.sits-language-dark button.selected{background:#fff;color:#092b60}#sits-language-switch.sits-language-floating{position:fixed;right:18px;bottom:18px;z-index:2147483000;background:#092b60;border-color:#092b60;color:#fff}#sits-language-switch.sits-language-floating button{color:#fff}#sits-language-switch.sits-language-floating button.selected{color:#092b60}@media(max-width:600px){#sits-language-switch{padding:2px}#sits-language-switch button{min-width:32px;min-height:30px;padding:4px 6px}#sits-language-switch.sits-language-floating{right:10px;bottom:10px}}';
    document.head.appendChild(style);
    current=storedLanguage();
    refresh();
    new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title','alt']});
    window.addEventListener('focus',function(){if(current!==storedLanguage())refresh();});
    window.addEventListener('pageshow',refresh);
    window.addEventListener('storage',refresh);
  }
  window.SITS_I18N={setLanguage:setLanguage,getLanguage:storedLanguage,translate:translateString,refresh:refresh};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});
  else initialize();
})();