import React,{useState} from 'react';
const accounts=[['Alice Morgan','Customer','alice@tech-store.com','AliceDemo!2026'],['Bob Wilson','Customer','bob@tech-store.com','BobDemo!2026'],['Shop Admin','Administrator','admin@tech-store.com','AdminDemo!2026']];
const challenges=[
['API01','Broken Object Level Authorization','Check whether the API allows access to orders belonging to another customer.'],
['API02','Broken Authentication','See how the API verifies identity when using authentication tokens.'],
['API03','Broken Object Property Level Authorization','Check whether an API request can change protected product fields.'],
['API04','Unrestricted Resource Consumption','Observe how demanding API requests affect CPU, memory and response time.'],
['API05','Broken Function Level Authorization','Test whether the API restricts administrative actions to authorized users.'],
['API06','Unrestricted Access to Sensitive Business Flows','Check whether the API enforces purchase limits for restricted products.'],
['API07','Server Side Request Forgery','Explore how the API handles URLs submitted for server-side image imports.'],
['API08','Security Misconfiguration','Inspect API error responses for unnecessary internal details.'],
['API09','Improper Inventory Management','Compare exposed API versions and their access controls.'],
['API10','Unsafe Consumption of APIs','See how the API validates and displays data received from suppliers.']
];
export default function Welcome({enter}:{enter:()=>void}){
 const [resetOpen,setResetOpen]=useState(false);
 const [busy,setBusy]=useState(false);
 const [result,setResult]=useState('');
 const origin=typeof window==='undefined'?'http://localhost':window.location.protocol+'//'+window.location.hostname;
 const url=(port:number,path='')=>origin+':'+port+path;
 async function reset(e:React.FormEvent){
  e.preventDefault();if(busy)return;
  setBusy(true);setResult('');
  try{const r=await fetch('/api/v1/admin/lab/reset',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({confirmation:true})});const data=await r.json();if(!r.ok)throw Error(data.error||'Reset failed');setResetOpen(false);setResult('Lab restored. Refresh any open store or supplier tabs before continuing.')}
  catch(e){setResult(e instanceof Error?e.message:'Reset failed')}
  finally{setBusy(false)}
 }
 return <div className="welcome welcome-guide">
  <nav className="welcome-nav"><div className="welcome-brand"><img className="mark" src="/icons/super-insecure-tech-store-isotipo-principal-roto.svg" width="46" height="46" alt="" aria-hidden="true"/><span className="welcome-brand-name"><strong>SUPER INSECURE</strong><b>TECH STORE</b><small>OWASP API SECURITY LAB</small></span></div><a className="welcome-doc-link" href="/api/docs" target="_blank" rel="noreferrer">API documentation ↗</a></nav>
  <div className="welcome-hero"><div className="welcome-copy"><div className="eyebrow">OWASP API SECURITY TOP 10:2023 · HANDS-ON LAB</div><h1>Super Insecure Tech Store</h1><p>An intentionally vulnerable e-commerce web application designed to practice the identification, exploitation, and analysis of API security vulnerabilities aligned with OWASP API Security Top 10.</p><div className="welcome-actions"><a className="primary-cta" href="#lab-access">Get started →</a><button className="secondary-cta" onClick={enter}>Enter Super Insecure Tech Store ↗</button></div></div><div className="welcome-visual" aria-label="Super Insecure Tech Store laboratory services"><div className="visual-top">SUPER INSECURE ENVIRONMENT <span className="environment-live">● LOCAL LAB</span></div><div className="environment-services"><div className="environment-service"><span>Storefront</span><code>8090</code></div><div className="environment-service"><span>Supplier</span><code>8091</code></div><div className="environment-service"><span>Admin Monitor</span><code>/monitor</code></div></div><p className="environment-note">Three interfaces. One controlled training environment.</p></div></div>
  <main className="guide-main">
   <section className="guide-section" id="lab-access"><small className="guide-overline">01 / LAB ACCESS</small><h2>Where to connect</h2><div className="guide-grid guide-portal-access">
   <article className="guide-card guide-portal-primary"><div className="guide-portal-tags"><span className="guide-port">PORT 8090</span><span className="guide-primary-label">MAIN PORTAL</span></div><h3>Super Insecure Tech Store</h3><p>Storefront, customer accounts, orders and administration.</p><a className="guide-access-button" href={url(8090,'/shop')} target="_blank" rel="noreferrer">Open Super Insecure Tech Store ↗</a><span className="guide-access-url">{url(8090,'/shop')}</span></article>
   <article className="guide-card guide-portal-secondary"><span className="guide-port">PORT 8091</span><h3>Meridian Supply</h3><p>Independent supplier portal and product management.</p><a className="guide-access-button" href={url(8091,'/supplier/login')} target="_blank" rel="noreferrer">Open Meridian Supply ↗</a><span className="guide-access-url">{url(8091,'/supplier/login')}</span></article>
   </div></section>
   <section className="guide-section"><small className="guide-overline">02 / DEMO CREDENTIALS</small><h2>Sign in with a test account</h2><p>Use different identities to explore account permissions.</p><div className="guide-grid guide-two"><article className="guide-card"><h3>Super Insecure Tech Store <span className="guide-port">8090</span></h3>{accounts.map(a=><div className="guide-account" key={a[2]}><strong>{a[0]} <small>{a[1]}</small></strong><div className="guide-fields"><div><span>EMAIL</span><code>{a[2]}</code></div><div><span>PASSWORD</span><code>{a[3]}</code></div></div></div>)}</article><article className="guide-card"><h3>Meridian Supply <span className="guide-port">8091</span></h3><p>These credentials are separate from Super Insecure Tech Store accounts.</p><div className="guide-fields"><div><span>USERNAME</span><code>admin</code></div><div><span>PASSWORD</span><code>admin</code></div></div><a href={url(8091,'/supplier/login')} target="_blank" rel="noreferrer">Supplier sign in ↗</a></article></div></section>
   <div className="guide-monitor-note">Resource Monitor is available in <a href="/monitor">Super Insecure Tech Store Administration → Resource Monitor</a> after administrator sign-in.</div>
   <section className="guide-section"><small className="guide-overline">03 / LAB MANAGEMENT</small><h2>Reset Lab Data</h2><div className="guide-card guide-reset"><div><strong>Restore the original training data</strong><p>Reset customer accounts, products, orders, carts and supplier changes. This permanently deletes changes made during practice, but preserves Docker volumes and application files.</p></div><button type="button" className="guide-danger" onClick={()=>{setResetOpen(true);setResult('')}}>Reset Lab Data</button></div>{result&&<p className="guide-message" role="status">{result}</p>}</section>
   
   <section className="guide-section"><small className="guide-overline">04 / SECURITY CHALLENGES</small><h2>Explore the Security Challenges</h2><p><strong>OWASP API Security Top 10:2023.</strong> Ten hands-on scenarios to explore API requests, understand their behavior and learn how security flaws affect real shopping workflows.</p><div className="guide-grid guide-two">{challenges.map((ch,i)=><a className="guide-challenge guide-challenge-link" key={ch[0]} href={'/challenges?api=api'+String(i+1).padStart(2,'0')}><span className="guide-challenge-title"><b>{ch[0]}</b><strong>{ch[1]}</strong><span aria-hidden="true">↗</span></span><span className="guide-challenge-description">{ch[2]}</span></a>)}</div><a className="guide-all-challenges" href="/challenges">Browse all challenges <span aria-hidden="true">→</span></a></section>
   
  </main><footer className="welcome-footer">SUPER INSECURE TECH STORE · API SECURITY TRAINING ENVIRONMENT</footer>
  {resetOpen&&<div className="guide-backdrop" role="presentation"><div className="guide-modal" role="dialog" aria-modal="true" aria-labelledby="reset-title"><h2 id="reset-title">Reset all lab data?</h2><p>This will permanently restore the starting data of Super Insecure Tech Store and Meridian Supply. This action cannot be undone.</p><form onSubmit={reset}>{result&&<p role="alert" className="guide-message">{result}</p>}<div className="guide-modal-actions"><button type="button" disabled={busy} onClick={()=>{setResetOpen(false);setResult('')}}>Cancel</button><button type="submit" className="guide-danger" disabled={busy}>{busy?'Resetting…':'Confirm reset'}</button></div></form></div></div>}
 </div>
}