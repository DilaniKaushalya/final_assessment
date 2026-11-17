
const { chromium } = require("playwright");

async function testBrowser() {
  const browser = await chromium.launch({
    headless: true,
  });

  const page = await browser.newPage();

  await page.goto("https://example.com");

  const title = await page.title();

  console.log("Browser launched successfully!");
  console.log("Website title:", title);

  await browser.close();
}

testBrowser().catch(console.error);
