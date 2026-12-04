import {test,expect} from '@playwright/test';

const base=process.env.TECH_STORE_BASE??'http://127.0.0.1:8090';
const supplier=process.env.TECH_STORE_SUPPLIER??'http://127.0.0.1:8091';
const alice={email:'alice@tech-store.com',password:'AliceDemo!Store'};
const admin={email:'admin@tech-store.com',password:'AdminDemo!Store'};

async function reset(request){
  if(process.env.TECH_STORE_E2E_ALLOW_RESET!=='YES')throw new Error('Refusing destructive E2E tests: explicitly set TECH_STORE_E2E_ALLOW_RESET=YES on an isolated training deployment.');
  const response=await request.post(base+'/api/v1/admin/lab/reset',{data:{confirmation:true}});
  expect(response.ok(),await response.text()).toBeTruthy();
  expect((await response.json()).reset).toBe(true);
}
async function login(page,credentials=alice){
  await page.goto('/login');
  await page.getByLabel('Email').fill(credentials.email);
  await page.getByLabel('Password').fill(credentials.password);
  await page.locator('main form button[type="submit"]').click();
}
async function bearer(request,credentials=admin){
  const response=await request.post(base+'/api/v1/auth/login',{data:credentials});
  expect(response.status()).toBe(200);
  return (await response.json()).access_token;
}

test.describe('Super Insecure Tech Store browser regression — isolated lab',()=>{
  test.beforeEach(async({request})=>{await reset(request)});

  test('presentation, login and API docs use only the three tech-store.com demo emails',async({page,request})=>{
    await page.goto('/');
    const credentials=page.locator('.guide-account');
    await expect(credentials).toHaveCount(3);
    for(const email of ['alice@tech-store.com','bob@tech-store.com','admin@tech-store.com']){
      await expect(credentials.getByText(email,{exact:true})).toBeVisible();
    }
    await page.getByRole('button',{name:/Reset lab data/i}).click();
    await expect(page.getByRole('dialog',{name:'Reset all lab data?'})).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('button')).toHaveCount(2);
    await expect(page.getByRole('dialog').locator('input')).toHaveCount(0);
    await page.getByRole('button',{name:'Cancel'}).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.goto('/login');
    await expect(page.getByLabel('Email')).toHaveValue('alice@tech-store.com');
    const openapi=await (await request.get(base+'/api/openapi.json')).text();
    expect(openapi).toContain('alice@tech-store.com');
  });

  test('rebrand is consistent across API, generated catalog, monitoring and pages',async({page,request})=>{
    const health=await request.get(base+'/api/health');
    expect(health.ok()).toBe(true);
    expect((await health.json()).application).toBe('Super Insecure Tech Store');
    const openapi=await request.get(base+'/api/openapi.json');
    expect(openapi.ok()).toBe(true);
    expect((await openapi.json()).info.title).toBe('Super Insecure Tech Store API');
    const generated=await request.get(base+'/api/v1/products/2000');
    expect(generated.ok()).toBe(true);
    expect((await generated.json()).product.description).toMatch(/^Super Insecure Tech Store /);
    const token=await bearer(request);
    const monitor=await request.get(base+'/api/v1/admin/monitor/metrics',{headers:{Authorization:'Bearer '+token}});
    expect(monitor.ok()).toBe(true);
    const metrics=await monitor.json();
    expect(metrics).toEqual(expect.objectContaining({cpu:expect.any(Number),ram:expect.any(Number),latency:expect.any(Number)}));
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('Super Insecure Tech Store');
    await page.goto('/shop');
    await expect(page.locator('.shop-logo')).toBeVisible();
    await page.goto('/challenges');
    await expect(page.locator('.challenge-brand-name strong')).toHaveText('SUPER INSECURE');
    await expect(page.locator('.challenge-brand-name > b')).toHaveText('TECH STORE');
    await expect(page.locator('.challenge-brand-name small')).toHaveText('OWASP API SECURITY LAB');
  });

  test('brand headers stay readable without text overlap at narrow viewport',async({page})=>{
    await page.setViewportSize({width:379,height:760});
    await page.goto('/');
    const welcomeWordmark=page.locator('.welcome-brand-name strong');
    await expect(welcomeWordmark).toBeVisible();
    expect(await welcomeWordmark.evaluate(el=>getComputedStyle(el).color)).toBe('rgb(255, 255, 255)');
    await page.goto('/challenges');
    const icon=await page.locator('.challenge-brand-icon').boundingBox();
    const name=await page.locator('.challenge-brand-name').boundingBox();
    expect(icon).not.toBeNull();
    expect(name).not.toBeNull();
    expect(name.width).toBeGreaterThan(100);
    expect(name.x).toBeGreaterThanOrEqual(icon.x+icon.width-1);
    await expect(page.locator('.challenge-brand-name small')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(379);
  });

  test('new SVG shop isotypes load across storefront, welcome and challenges',async({page,request})=>{
    for(const icon of ['principal','negativo','app-movil']){
      const response=await request.get(base+'/icons/super-insecure-tech-store-isotipo-'+icon+'-roto.svg');
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toContain('image/svg+xml');
      expect(await response.text()).toContain('clip-path="url(#fracture)"');
    }
    await page.goto('/');
    await expect(page.locator('.welcome-brand img.mark')).toHaveAttribute('src','/icons/super-insecure-tech-store-isotipo-negativo-roto.svg');
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href','/icons/super-insecure-tech-store-isotipo-app-movil-roto.svg');
    await page.goto('/shop');
    await expect(page.locator('.shop-logo')).toBeVisible();
    await expect(page.locator('.shop-brand-name')).toHaveText('SUPER INSECURETECH STORE');
    await expect(page.locator('.shop-logo .brand-icon')).toHaveAttribute('src','/icons/super-insecure-tech-store-isotipo-negativo-roto.svg');
    await expect(page).toHaveTitle('Super Insecure Tech Store');
    await page.goto('/challenges');
    await expect(page.locator('.challenge-brand img.challenge-brand-icon')).toHaveAttribute('src','/icons/super-insecure-tech-store-isotipo-principal-roto.svg');
  });

  test('visitor cart survives login, checkout, order confirmation reload and history',async({page})=>{
    await page.goto('/shop');
    const first=page.locator('article.product').filter({hasText:'Laptop'}).first();
    await expect(first).toBeVisible();
    await first.getByRole('button',{name:'Add to cart'}).click();
    await expect(page.getByRole('heading',{name:'Your shopping cart'})).toBeVisible();
    await page.getByRole('button',{name:/Sign in to continue checkout/}).click();
    await page.getByLabel('Email').fill(alice.email);
    await page.getByLabel('Password').fill(alice.password);
    await page.locator('main form button[type="submit"]').click();
    await expect(page.getByRole('heading',{name:'Your shopping cart'})).toBeVisible();
    await expect(page.getByText('Laptop',{exact:true}).first()).toBeVisible();
    await expect(page.getByText('USB-C Hub',{exact:true}).first()).toBeVisible();
    await page.getByRole('button',{name:/Place order/}).click();
    await expect(page.getByRole('heading',{name:'Thank you for your order!'})).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading',{name:'Order history'})).toBeVisible();
    await expect(page).toHaveURL(/\/orders$/);
    await expect(page.locator('.order-card').first()).toBeVisible();
  });

  test('customer account name and arrow are white on navy header',async({page})=>{
    await login(page);
    const name=page.locator('.shop-header .account-nav-name');
    const arrow=page.locator('.shop-header .account-nav-chevron');
    await expect(name).toHaveText('Alice');
    await expect(name).toHaveCSS('color','rgb(244, 250, 255)');
    await expect(arrow).toHaveCSS('color','rgb(244, 250, 255)');
  });

  test('product reads send the active JWT for signed-in customers and remain public for guests',async({page})=>{
    const observed=[];
    page.on('request',request=>{
      const uri=new URL(request.url());
      if(request.method()==='GET'&&/^\/api\/v1\/products(?:\/|$)/.test(uri.pathname)){
        observed.push({path:uri.pathname,authorization:request.headers()['authorization']??null});
      }
    });
    await page.goto('/shop');
    await expect(page.locator('article.product').first()).toBeVisible();
    expect(observed.some(entry=>entry.path==='/api/v1/products'&&entry.authorization===null)).toBe(true);
    observed.length=0;
    await login(page);
    await expect(page.getByRole('button',{name:/Alice/})).toBeVisible();
    const currentToken=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('tech-store-tab-auth-v1')??'null')?.token);
    expect(currentToken).toBeTruthy();
    await page.goto('/shop');
    await expect(page.locator('article.product').first()).toBeVisible();
    expect(observed.some(entry=>entry.path==='/api/v1/products'&&entry.authorization==='Bearer '+currentToken)).toBe(true);
    observed.length=0;
    await page.goto('/products/1100');
    await expect(page.getByRole('heading',{name:'Laptop'})).toBeVisible();
    expect(observed.some(entry=>entry.path==='/api/v1/products/1100'&&entry.authorization==='Bearer '+currentToken)).toBe(true);
  });

  test('authenticated customer cart and payment methods work after refresh',async({page})=>{
    await login(page);
    // The guest navbar also contains Cart: wait for the authenticated identity
    // before reloading, otherwise navigation can interrupt an in-flight login.
    await expect(page.getByRole('button',{name:/Alice/})).toBeVisible();
    await page.reload();
    await page.getByRole('button',{name:/Cart \(/}).click();
    await expect(page.getByRole('heading',{name:'Your shopping cart'})).toBeVisible();
    await expect(page.getByText('USB-C Hub',{exact:true}).first()).toBeVisible();
    await expect(page.getByText(/Visa.*4242/).first()).toBeVisible();
  });

  test('login credentials help navigates back to the welcome page',async({page})=>{
    await page.goto('/login');
    await page.getByRole('link',{name:'lab welcome page'}).click();
    await expect(page).toHaveURL(base+'/');
    await expect(page.getByRole('heading',{name:'Where to connect'})).toBeVisible();
    await expect(page.locator('.guide-account')).toHaveCount(3);
  });

  test('commercial footer keeps the store identity without demo or lab links',async({page})=>{
    await page.goto('/shop');
    const footer=page.locator('.shop-footer');
    await expect(footer).toContainText('Everyday technology, thoughtfully chosen.');
    await expect(footer).toContainText('© 2026 Super Insecure Tech Store');
    await expect(footer.getByRole('link')).toHaveCount(0);
    await expect(footer).not.toContainText('Demo storefront');
  });

  test('API07 shows internal supplier redirect instead of returning a generic 502',async({request})=>{
    const token=await bearer(request,admin);
    const result=await request.post(base+'/api/v1/products/1100/image/import',{
      headers:{Authorization:'Bearer '+token},
      data:{url:'http://127.0.0.1:8091/'}
    });
    expect(result.status(),await result.text()).toBe(200);
    expect(await result.json()).toEqual({
      status:200,
      upstream_status:302,
      preview:'Redirect to /supplier/login',
      image_saved:false
    });
    const invalid=await request.post(base+'/api/v1/products/1100/image/import',{
      headers:{Authorization:'Bearer '+token},
      data:{url:'http://127.0.0.1:8091/no-such-path'}
    });
    expect(invalid.status(),await invalid.text()).toBe(200);
    expect((await invalid.json()).upstream_status).toBe(404);
  });

  test('limited-edition API rejection appears beside the affected Add to cart button',async({page})=>{
    await login(page);
    await expect(page.getByRole('button',{name:/Alice/})).toBeVisible();
    await page.goto('/shop');
    const keyboard=page.locator('article.product').filter({hasText:'Limited Edition Keyboard'}).first();
    await expect(keyboard).toBeVisible();
    await keyboard.getByRole('button',{name:'Add to cart'}).click();
    await expect(page).toHaveURL(/\/cart$/);
    await page.goto('/shop');
    const card=page.locator('article.product').filter({hasText:'Limited Edition Keyboard'}).first();
    const rejected=page.waitForResponse(r=>r.url().includes('/api/v1/cart/items')&&r.request().method()==='POST'&&r.status()===422);
    await card.getByRole('button',{name:'Add to cart'}).click();
    await rejected;
    await expect(page).toHaveURL(/\/shop$/);
    const notice=card.getByRole('alert');
    await expect(notice).toContainText('Purchase limit reached');
    await expect(notice).toContainText('You already have the maximum allowed quantity');
    await expect(card.getByRole('button',{name:'Add to cart'})).toBeEnabled();
    await notice.getByRole('button',{name:'Close notification'}).click();
    await expect(notice).toHaveCount(0);
    await card.getByRole('button',{name:'Add to cart'}).click();
    await expect(card.getByRole('alert').getByRole('button',{name:'View cart'})).toBeVisible();
    await card.getByRole('alert').getByRole('button',{name:'View cart'}).click();
    await expect(page).toHaveURL(/\/cart$/);
    await expect(page.getByText('Limited Edition Keyboard').first()).toBeVisible();
    await page.goto('/products/1006');
    await page.getByRole('button',{name:'Add to cart'}).click();
    await expect(page.locator('.product-detail .cart-issue-notice')).toContainText('Purchase limit reached');
    await page.goto('/search?q=Limited');
    const searchCard=page.locator('.search-page article.product').filter({hasText:'Limited Edition Keyboard'}).first();
    await expect(searchCard).toBeVisible();
    await searchCard.getByRole('button',{name:'Add to cart'}).click();
    await expect(searchCard.getByRole('alert')).toContainText('Purchase limit reached');
    await page.locator('#sits-language-switch button[data-language="es"]').click();
    await expect(page.locator('.search-page .cart-issue-notice')).toContainText('Límite de compra alcanzado');
  });

  test('invalid saved JWT produces a sign-in prompt instead of a cart failure',async({page})=>{
    await page.goto('/shop');
    await page.evaluate(()=>{
      sessionStorage.setItem('tech-store-tab-auth-v1',JSON.stringify({account:{id:101,email:'alice@tech-store.com',display_name:'Alice Morgan',role:'customer'},token:'invalid.jwt.signature'}));
    });
    await page.reload();
    await expect(page.getByRole('heading',{name:'Sign in to Super Insecure Tech Store'})).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('ten challenge objectives and walkthroughs are reachable without hints or prerequisites',async({page})=>{
    for(let n=1;n<=10;n++){
      const id='api'+String(n).padStart(2,'0');
      await page.goto('/challenges?api='+id);
      await expect(page.locator('.challenge-detail-top')).toContainText('Challenge '+n+' of 10');
      await expect(page.getByRole('heading',{name:'Challenge Objective'})).toBeVisible();
      await expect(page.locator('.challenge-detail')).toContainText('Is it possible');
      await expect(page.getByRole('heading',{name:'Need a hint?'})).toHaveCount(0);
      await expect(page.getByRole('button',{name:'Reveal next hint'})).toHaveCount(0);
      await page.getByRole('button',{name:'Reveal solution'}).click();
      await expect(page.getByRole('heading',{name:'Prerequisites'})).toHaveCount(0);
      await expect(page.getByRole('heading',{name:'Verification after fix'})).toBeVisible();
      if(n>=4){
        await expect(page.locator('.challenge-solution-steps li')).toHaveCount(4);
        const labels=await page.locator('.challenge-solution-steps strong').allTextContents();
        expect(labels.filter(label=>label==='Response').length,'API walkthrough '+id+' should show response evidence').toBeGreaterThanOrEqual(2);
        await expect(page.locator('.challenge-solution')).toContainText('HTTP/1.1');
      }
      if(id==='api07')await expect(page.locator('.challenge-solution')).toContainText('http://127.0.0.1:8092/staff');
      if(id==='api08')await expect(page.locator('.challenge-solution')).toContainText('/api/v1/orders/abc');
      if(id==='api09'){
        await expect(page.locator('.challenge-solution')).toContainText('JavaScript Beautifier');
        await expect(page.locator('.challenge-solution')).toContainText('orders');
        await expect(page.locator('.challenge-solution')).toContainText('bob@tech-store.com');
      }
      if(id==='api10')await expect(page.locator('.challenge-solution')).toContainText('alert(1)');
    }
  });

  test('administrator sees monitoring charts and supplier integration',async({page})=>{
    await page.goto('/monitor');
    await page.getByLabel('Email').fill(admin.email);
    await page.getByLabel('Password').fill(admin.password);
    await page.locator('main form button[type="submit"]').click();
    await expect(page.getByRole('heading',{name:/^Resource Monitor/})).toBeVisible();
    await expect(page.locator('.resource-metric')).toHaveCount(3);
    await expect(page.locator('.resource-chart-wrap svg')).toHaveCount(3);
    await expect(page.locator('.resource-history-primary')).toHaveCount(1);
    await expect(page.getByRole('heading',{name:'Performance trends'})).toBeVisible();
    await expect(page.locator('.resource-section-heading')).toContainText('Refreshes every 200 ms');
    await expect(page.locator('.resource-section-heading')).toContainText('Last 60 seconds');
    await expect(page.locator('.resource-chart-wrap svg').first()).toHaveAttribute('aria-label','cpu recent measurements, last 60 seconds');
    await expect(page.locator('.resource-monitor-panel .monitor-live')).toContainText('Live');
    await expect(page.locator('.resource-metric').first()).toContainText('CPU usage');
    await page.getByRole('button',{name:'Integrations'}).click();
    await expect(page.getByRole('heading',{name:'Supplier Integration'})).toBeVisible();
    await expect(page.locator('.integration-status')).toContainText('Connected');
  });

  test('API10 stored HTML triggers browser JavaScript only in vulnerable storefront',async({page,request})=>{
    const response=await request.patch(supplier+'/supplier/products/SUP-1002',{
      headers:{authorization:'Basic '+Buffer.from('admin:admin').toString('base64')},
      data:{price:'79.99',description:'<img src=x onerror=alert(1)>'}
    });
    expect(response.status()).toBe(200);
    const token=await bearer(request);
    const sync=await request.post(base+'/api/v1/admin/integrations/supplier/sync',{headers:{authorization:'Bearer '+token}});
    expect(sync.status()).toBe(200);
    const dialogs=[];
    page.on('dialog',async d=>{dialogs.push(d.message());await d.accept()});
    await page.goto('/shop');
    await expect(page.locator('article.product').filter({hasText:'Wireless Headphones'}).first()).toBeVisible();
    await expect.poll(()=>dialogs.length).toBeGreaterThan(0);
    expect(dialogs).toContain('1');
  });

  test('Reset Lab Data restores supplier and store product changes',async({page,request})=>{
    const changed=await request.patch(supplier+'/supplier/products/SUP-1001',{
      headers:{authorization:'Basic '+Buffer.from('admin:admin').toString('base64')},
      data:{price:'900.00',description:'Changed for reset browser test'}
    });
    expect(changed.status()).toBe(200);
    const token=await bearer(request);
    const sync=await request.post(base+'/api/v1/admin/integrations/supplier/sync',{headers:{authorization:'Bearer '+token}});
    expect(sync.status()).toBe(200);
    const beforeReset=await request.get(base+'/api/v1/products/1100');
    expect((await beforeReset.json()).product.price).toBe('900.00');
    await page.goto('/');
    await page.getByRole('button',{name:'Reset Lab Data'}).click();
    await page.getByRole('button',{name:'Confirm reset'}).click();
    await expect(page.getByText(/Lab restored/)).toBeVisible();
    const product=await request.get(base+'/api/v1/products/1100');
    expect((await product.json()).product.price).toBe('1000.00');
    const feed=await request.get(supplier+'/supplier/feed/products');
    expect((await feed.json()).products.find(p=>p.id==='SUP-1001').price).toBe('1000.00');
  });


  test('Super Insecure Tech Store Navy and Green storefront identity renders consistently at desktop and mobile',async({page})=>{
    await page.setViewportSize({width:1440,height:900});
    await page.goto('/shop');
    await expect(page.locator('.shop-header')).toBeVisible();
    await expect(page.locator('.catalog-grid .product')).toHaveCount(12);
    const desktop=await page.evaluate(()=>{
      const color=s=>getComputedStyle(document.querySelector(s)).backgroundColor;
      const grid=getComputedStyle(document.querySelector('.catalog-grid')).gridTemplateColumns;
      return {header:color('.shop-header'),footer:color('.shop-footer'),action:color('.catalog-grid .add-cart'),columns:grid.split(' ').length};
    });
    expect(desktop.header).toBe('rgb(13, 37, 56)');
    expect(desktop.footer).toBe(desktop.header);
    expect(desktop.action).toBe('rgb(8, 127, 56)');
    expect(desktop.columns).toBe(4);
    for(const width of [1024,768,390,320]){
      await page.setViewportSize({width,height:844});
      const view=await page.evaluate(()=>({
        columns:getComputedStyle(document.querySelector('.catalog-grid')).gridTemplateColumns.split(' ').length,
        overflow:document.documentElement.scrollWidth>window.innerWidth+2
      }));
      expect(view.columns,'grid columns at '+width).toBe(width>=900?3:width>=600?2:1);
      expect(view.overflow,'horizontal overflow at '+width).toBe(false);
    }
  });

  test('Navy and Green identity covers welcome page and guided challenges',async({page})=>{
    await page.goto('/');
    await expect(page.getByRole('heading',{level:1,name:'Super Insecure Tech Store',exact:true})).toBeVisible();
    const welcome=await page.evaluate(()=>({
      header:getComputedStyle(document.querySelector('.welcome-nav')).backgroundColor,
      cta:getComputedStyle(document.querySelector('.primary-cta')).backgroundColor,
      footer:getComputedStyle(document.querySelector('.welcome-footer')).backgroundColor
    }));
    expect(welcome.header).toBe('rgb(13, 37, 56)');
    expect(welcome.cta).toBe('rgb(8, 127, 56)');
    expect(welcome.footer).toBe(welcome.header);
    await page.goto('/challenges?api=api01');
    await expect(page.getByRole('heading',{name:'Security Challenges'})).toBeVisible();
    const challenge=await page.evaluate(()=>({
      header:getComputedStyle(document.querySelector('.challenge-header')).backgroundColor,
      action:getComputedStyle(document.querySelector('.challenge-help button')).color
    }));
    expect(challenge.header).toBe('rgb(13, 37, 56)');
    expect(challenge.action).toBe('rgb(8, 127, 56)');
  });

  test('customer payment and administrator management use brand colors',async({page})=>{
    await login(page);
    await expect(page.getByRole('button',{name:/Alice/})).toBeVisible();
    await page.goto('/payment-methods');
    await expect(page.getByRole('heading',{name:'Payment methods'})).toBeVisible();
    const customer=await page.evaluate(()=>getComputedStyle(document.querySelector('.payment-card-mark')).backgroundColor);
    expect(customer).toBe('rgb(13, 37, 56)');
    await page.goto('/login');
    await page.getByLabel('Email').fill(admin.email);
    await page.getByLabel('Password').fill(admin.password);
    await page.locator('main form button[type="submit"]').click();
    await expect(page.getByRole('heading',{name:'Products'})).toBeVisible();
    const adminUi=await page.evaluate(()=>({
      header:getComputedStyle(document.querySelector('.shop-header')).backgroundColor,
      search:getComputedStyle(document.querySelector('.admin-product-search button[type="submit"]')).backgroundColor
    }));
    expect(adminUi.header).toBe('rgb(13, 37, 56)');
    expect(adminUi.search).toBe('rgb(8, 127, 56)');
  });


  test('cart empty state and product removal use the correct brand hierarchy',async({page})=>{
    await page.goto('/cart');
    await expect(page.getByRole('heading',{name:'Your cart is empty'})).toBeVisible();
    await expect(page.locator('.cart-page .empty-cart-action')).toHaveCSS('background-color','rgb(8, 127, 56)');
    await page.getByRole('button',{name:/Continue shopping/}).click();
    await expect(page).toHaveURL(/\/shop$/);
    await page.locator('article.product').filter({hasText:'Laptop'}).first().getByRole('button',{name:'Add to cart'}).click();
    await expect(page.locator('.cart-line')).toHaveCount(1);
    await expect(page.locator('.cart-remove svg')).toHaveCount(1);
    await expect(page.locator('.cart-page .checkout-button')).toHaveCSS('background-color','rgb(8, 127, 56)');
    await page.getByRole('button',{name:'Remove Laptop'}).click();
    await expect(page.getByRole('heading',{name:'Your cart is empty'})).toBeVisible();
  });

  test('orders, administration and integrations retain brand actions and compact layout',async({page})=>{
    await login(page);
    await expect(page.getByRole('button',{name:/Alice/})).toBeVisible();
    await page.goto('/orders');
    await expect(page.locator('.order-card').first()).toBeVisible();
    await expect(page.locator('.order-card button').first()).toHaveCSS('background-color','rgb(8, 127, 56)');
    await page.goto('/login');
    await page.getByLabel('Email').fill(admin.email);
    await page.getByLabel('Password').fill(admin.password);
    await page.locator('main form button[type="submit"]').click();
    await expect(page.getByRole('heading',{name:'Products'})).toBeVisible();
    await expect(page.locator('.inventory-item').first()).toBeVisible();
    const row=await page.locator('.inventory-item').first().evaluate(e=>({
      flex:getComputedStyle(e).display,
      image:getComputedStyle(e.querySelector('.inventory-info')).flexDirection
    }));
    expect(row.flex).toBe('flex');
    expect(row.image).toBe('row');
    await page.getByRole('button',{name:'Integrations'}).click();
    await expect(page.locator('.integration-status')).toContainText('Connected');
    await expect(page.locator('.integration-actions .button-primary')).toHaveCSS('background-color','rgb(8, 127, 56)');
    await expect(page.locator('.integration-actions .button-secondary')).toHaveCSS('background-color','rgb(255, 255, 255)');
  });

  test('welcome CTA has readable secondary contrast and a filled services panel',async({page})=>{
    await page.goto('/');
    await expect(page.locator('.welcome-hero-logo img')).toHaveAttribute('src','/icons/super-insecure-tech-store-isotipo-principal-roto.svg');
    await expect(page.locator('.guide-portal-access .guide-card')).toHaveCount(3);
    await expect(page.locator('.guide-portal-swagger a.guide-access-button')).toHaveAttribute('href',/\/api\/docs$/);
    const button=await page.locator('.welcome-actions .secondary-cta').evaluate(e=>({
      color:getComputedStyle(e).color,background:getComputedStyle(e).backgroundColor
    }));
    expect(button.color).toBe('rgb(8, 127, 56)');
    expect(button.background).toBe('rgb(255, 255, 255)');
    await page.getByRole('button',{name:/Enter Super Insecure Tech Store/}).click();
    await expect(page).toHaveURL(/\/shop$/);
  });

  test('limited-edition cards align their prices and purchase buttons with the catalog',async({page})=>{
    await page.goto('/shop');
    await expect(page.locator('.catalog-grid article.product')).toHaveCount(12);
    const cards=[1002,1003,1006].map(id=>page.locator('.catalog-grid article.product').filter({has:page.locator('.media-'+id)}));
    for(const card of cards)await expect(card).toHaveCount(1);
    const limited=cards[2];
    await expect(limited.locator('.product-badge-title')).toHaveText('LIMITED EDITION');
    await expect(limited.locator('.product-badge-meta')).toHaveText('MAX. 1 PER CUSTOMER');
    await expect(limited.locator('.body')).not.toContainText('Maximum 1 per customer');
    const positions=await Promise.all(cards.map(card=>card.evaluate(element=>({
      price:element.querySelector('.bottom b').getBoundingClientRect().top,
      button:element.querySelector('.add-cart').getBoundingClientRect().top
    }))));
    for(const pos of positions.slice(1)){
      expect(Math.abs(pos.price-positions[0].price),'prices must align across the same row').toBeLessThanOrEqual(2);
      expect(Math.abs(pos.button-positions[0].button),'purchase buttons must align across the same row').toBeLessThanOrEqual(2);
    }
    await limited.locator('.product-link').click();
    await expect(page.locator('.detail-content')).toContainText('Maximum 1 per customer');
  });


  test('lab access shows main store and stacked supplier/Swagger cards with working links',async({page})=>{
    await page.setViewportSize({width:1366,height:900});
    await page.goto('/');
    const grid=page.locator('.guide-portal-access');
    await expect(grid.locator('.guide-card')).toHaveCount(3);
    await expect(grid.locator('.guide-portal-primary')).toBeVisible();
    await expect(grid.locator('.guide-portal-supplier')).toBeVisible();
    await expect(grid.locator('.guide-portal-swagger')).toBeVisible();
    const store=await grid.locator('.guide-portal-primary').boundingBox();
    const supplier=await grid.locator('.guide-portal-supplier').boundingBox();
    const swagger=await grid.locator('.guide-portal-swagger').boundingBox();
    expect(store.x+store.width).toBeLessThanOrEqual(supplier.x+2);
    expect(swagger.y).toBeGreaterThanOrEqual(supplier.y+supplier.height-2);
    expect(Math.abs(store.y-supplier.y)).toBeLessThanOrEqual(3);
    await expect(grid.locator('.guide-portal-primary .guide-account')).toHaveCount(3);
    await expect(grid.locator('.guide-portal-primary .guide-account-alice')).toHaveCount(0);
    await expect(grid.locator('.guide-portal-swagger a.guide-access-button')).toHaveAttribute('href',/\/api\/docs$/);
    await page.setViewportSize({width:390,height:844});
    const mobile=await Promise.all(['.guide-portal-primary','.guide-portal-supplier','.guide-portal-swagger'].map(async selector=>grid.locator(selector).boundingBox()));
    expect(mobile[1].y).toBeGreaterThan(mobile[0].y);
    expect(mobile[2].y).toBeGreaterThan(mobile[1].y);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  });

  test('admin header retains all management links and contains sign out only in account dropdown',async({page})=>{
    await login(page,admin);
    const header=page.locator('.shop-header');
    await expect(header.locator('.admin-primary-nav')).toBeVisible();
    for(const label of ['Products','Integrations','Resource Monitor']){
      await expect(header.getByRole('button',{name:label,exact:true})).toBeVisible();
    }
    await expect(header.getByText('ADMINISTRATION',{exact:true})).toHaveCount(0);
    await expect(header.getByRole('button',{name:'Sign out'})).toHaveCount(0);
    const accountButton=header.getByRole('button',{name:'Administrator account'});
    await expect(accountButton).toBeVisible();
    await accountButton.click();
    await expect(header.locator('.admin-account-menu .account-dropdown')).toBeVisible();
    await expect(header.getByRole('button',{name:'Sign out'})).toBeVisible();
    await header.getByRole('button',{name:'Sign out'}).click();
    await expect(header.locator('.admin-primary-nav')).toHaveCount(0);
  });

  test('mobile storefront and challenge pages avoid horizontal overflow',async({page})=>{
    await page.setViewportSize({width:390,height:844});
    for(const path of ['/shop','/challenges?api=api01']){
      await page.goto(path);
      await expect(page.locator('body')).toBeVisible();
      const sizes=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,view:window.innerWidth}));
      expect(sizes.scroll,'Horizontal overflow on '+path).toBeLessThanOrEqual(sizes.view+2);
    }
  });
});
