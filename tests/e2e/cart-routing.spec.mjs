import {test,expect} from '@playwright/test';

test('authenticated cart keeps its canonical URL after opening, adding an item and reloading',async({page,request})=>{
 const login=await request.post('/api/v1/auth/login',{data:{email:'alice@tech-store.com',password:'AliceDemo!2026'}});
 expect(login.ok()).toBeTruthy();
 const session=await login.json();
 await page.goto('/shop');
 await page.evaluate(({account,token})=>{
  sessionStorage.setItem('tech-store-tab-auth-v1',JSON.stringify({account,token}));
 },{account:session.user,token:session.access_token});
 await page.goto('/cart');
 await expect(page).toHaveURL(/\/cart$/);
 await expect(page.getByRole('heading',{name:'Your shopping cart'})).toBeVisible();
 await page.reload();
 await expect(page).toHaveURL(/\/cart$/);
 await expect(page.getByRole('heading',{name:'Your shopping cart'})).toBeVisible();
 await page.getByRole('button',{name:'Shop',exact:true}).click();
 await expect(page).toHaveURL(/\/shop$/);
 await page.getByRole('button',{name:/^Cart \(/}).click();
 await expect(page).toHaveURL(/\/cart$/);
 await expect(page.getByRole('heading',{name:'Your shopping cart'})).toBeVisible();
 await page.reload();
 await expect(page).toHaveURL(/\/cart$/);
 await expect(page.getByRole('heading',{name:'Your shopping cart'})).toBeVisible();
 await page.getByRole('button',{name:'Shop',exact:true}).click();
 await expect(page).toHaveURL(/\/shop$/);
 await page.getByRole('button',{name:'Add to cart'}).first().click();
 await expect(page).toHaveURL(/\/cart$/);
 await expect(page.getByRole('heading',{name:'Your shopping cart'})).toBeVisible();
 await page.reload();
 await expect(page).toHaveURL(/\/cart$/);
 await expect(page.getByRole('heading',{name:'Your shopping cart'})).toBeVisible();
 await page.goBack();
 await expect(page).toHaveURL(/\/shop$/);
 await expect(page.getByRole('heading',{name:'Explore our products'})).toBeVisible();
});
