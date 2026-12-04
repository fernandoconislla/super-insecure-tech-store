import {test,expect} from '@playwright/test';

const base=process.env.TECH_STORE_BASE??'http://127.0.0.1:8090';
const supplier=process.env.TECH_STORE_SUPPLIER??'http://127.0.0.1:8091';

async function choose(page,language){
  const button=page.locator('#sits-language-switch button[data-language="'+language+'"]');
  await expect(button).toBeVisible();
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('html')).toHaveAttribute('lang',language);
}

test('English remains default; Spanish changes the welcome page, storefront, challenges and HTTP walkthrough labels',async({page})=>{
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Where to connect'})).toBeVisible();
  await expect(page.locator('.welcome-copy p').first()).toHaveText('Super Insecure Tech Store is an intentionally vulnerable e-commerce application designed to practice the identification, exploitation, and analysis of API security vulnerabilities aligned with OWASP API Security Top 10:2023.');
  await choose(page,'es');
  await expect(page.locator('.welcome-copy p').first()).toHaveText('Super Insecure Tech Store es una tienda en línea intencionalmente vulnerable, diseñada para practicar la identificación, explotación y el análisis de vulnerabilidades de seguridad en APIs, siguiendo OWASP API Security Top 10:2023.');
  await expect(page.getByRole('heading',{name:'Dónde conectarse'})).toBeVisible();
  await expect(page.getByText('Credenciales de demostración').first()).toBeVisible();
  await expect(page.locator('.guide-portal-access .guide-card')).toHaveCount(3);
  await expect(page.locator('.guide-portal-swagger a.guide-access-button')).toHaveAttribute('href',/\/api\/docs$/);

  await page.goto('/shop');
  await expect(page.getByRole('heading',{name:'Explora nuestros productos'})).toBeVisible();
  await expect(page.locator('#sits-language-switch button[data-language="es"]')).toHaveAttribute('aria-pressed','true');

  await page.goto('/challenges?api=api01');
  await expect(page.getByRole('heading',{name:'Desafíos de seguridad'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Autorización incorrecta a nivel de objeto'})).toBeVisible();
  await page.getByRole('button',{name:'Mostrar solución'}).click();
  await expect(page.locator('.challenge-solution-steps li').first()).toContainText('Paso 1. Autenticarse como Alice');
  await expect(page.locator('.challenge-solution-steps li').first()).toContainText('Alice recibe un JWT válido');
  await expect(page.locator('.challenge-solution-steps pre').first()).toContainText('POST /api/v1/auth/login HTTP/1.1');
  await expect(page.locator('.challenge-solution-steps pre').first()).toContainText('"email": "alice@tech-store.com"');

  await choose(page,'en');
  await expect(page.getByRole('heading',{name:'Security Challenges'})).toBeVisible();
  await expect(page.locator('.challenge-solution-steps li').first()).toContainText('Step 1. Authenticate as Alice');
  await expect(page.locator('.challenge-solution-steps pre').first()).toContainText('POST /api/v1/auth/login HTTP/1.1');
});

test('Spanish persists across supplier origin and integrated admin resource monitor',async({page})=>{
  await page.goto('/');
  await choose(page,'es');
  await page.goto(supplier+'/supplier/login');
  await expect(page.getByRole('heading',{name:'Te damos la bienvenida'})).toBeVisible();
  await expect(page.locator('label').first()).toContainText('Usuario');
  await expect(page.locator('#sits-language-switch button[data-language="es"]')).toHaveAttribute('aria-pressed','true');

  await page.locator('#user').fill('admin');
  await page.locator('#password').fill('admin');
  await page.locator('#login button').click();
  await expect(page.getByRole('heading',{name:'Catálogo de productos'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Guardar cambios'}).first()).toBeVisible();

  await page.goto(base+'/login');
  await page.locator('input[type="email"]').fill('admin@tech-store.com');
  await page.locator('input[type="password"]').fill('AdminDemo!Store');
  await page.locator('main form button[type="submit"]').click();
  const monitorNav=page.locator('nav button').filter({hasText:/Resource Monitor|Monitor de recursos/});
  await expect(monitorNav).toBeVisible();
  await monitorNav.click();
  await expect(page.locator('.resource-monitor-panel h1')).toBeVisible();
  await expect(page.locator('.resource-metric')).toHaveCount(3);
  await expect(page.locator('#sits-language-switch button[data-language="es"]')).toHaveAttribute('aria-pressed','true');

  await choose(page,'en');
  await page.goto(supplier+'/supplier/login');
  await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
});

test('The Swagger UI remains in English and has no language switcher',async({page})=>{
  await page.goto('/');
  await choose(page,'es');
  await page.goto(base+'/api/docs');
  await expect(page.locator('#sits-language-switch')).toHaveCount(0);
  await expect(page.locator('#swagger-ui')).toBeVisible();
});

test('All ten OWASP in-app technical guides translate while preserving HTTP request examples',async({page})=>{
  await page.goto('/challenges?api=api01');
  await choose(page,'es');
  for(let i=1;i<=10;i++){
    const id='api'+String(i).padStart(2,'0');
    if(i>1)await page.locator('.challenge-sidebar button').nth(i-1).click();
    await expect(page.locator('.challenge-detail-top')).toContainText(id.toUpperCase());
    await page.getByRole('button',{name:'Mostrar solución'}).click();
    await expect(page.locator('.challenge-solution-steps h5').first()).toContainText('Paso 1.');
    await expect(page.locator('.challenge-solution > h4')).toContainText(['Explotación paso a paso','Causa raíz','Remediación','Verificación tras la corrección']);
    const examples=await page.locator('.challenge-solution-steps pre').allTextContents();
    expect(examples.some(text=>/\b(GET|POST|PATCH) \/api\//.test(text)),'Challenge '+id+' retains its original HTTP examples').toBeTruthy();
  }
});
