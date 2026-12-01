import {test,expect} from '@playwright/test';

const base=process.env.TECH_STORE_BASE??'http://127.0.0.1:8090';
const supplier=process.env.TECH_STORE_SUPPLIER??'http://127.0.0.1:8091';
const monitor=process.env.TECH_STORE_MONITOR??'http://127.0.0.1:8092';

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
  await choose(page,'es');
  await expect(page.getByRole('heading',{name:'Dónde conectarse'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Inicia sesión con una cuenta de prueba'})).toBeVisible();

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

test('Spanish is remembered between separate port origins for supplier and resource monitor',async({page})=>{
  await page.goto('/');
  await choose(page,'es');
  await page.goto(supplier+'/supplier/login');
  await expect(page.getByRole('heading',{name:'Te damos la bienvenida'})).toBeVisible();
  await expect(page.locator('label').first()).toContainText('Usuario');
  await expect(page.locator('#sits-language-switch button[data-language="es"]')).toHaveAttribute('aria-pressed','true');

  await page.goto(monitor+'/');
  await expect(page.getByRole('heading',{name:'Monitorización del sistema'})).toBeVisible();
  await expect(page.getByText('Uso de CPU de la API')).toBeVisible();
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
