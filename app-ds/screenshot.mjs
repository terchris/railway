import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('http://localhost:3020/aktivitet/L098-0');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'C:/Users/barla/.gemini/antigravity/brain/b0fd8b12-e9c5-4993-bd1b-a4a3e8a14f9b/scratch/activity-page.png' });
  await browser.close();
}

run().catch(console.error);
