const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

(async () => {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  
  console.log('Navigating to Kalshi homepage...');
  await page.goto('https://kalshi.com/', {
    waitUntil: 'networkidle2',
    timeout: 30000
  });
  
  console.log('Waiting 3 seconds for full load...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  console.log('Taking full page screenshot...');
  const screenshotPath = path.join(__dirname, '../public/kalshi-markets-screenshot.png');
  await page.screenshot({
    path: screenshotPath,
    fullPage: true
  });
  
  console.log(`Screenshot saved to: ${screenshotPath}`);
  
  // Get page dimensions and layout info
  const layoutInfo = await page.evaluate(() => {
    const body = document.body;
    const html = document.documentElement;
    
    return {
      pageWidth: Math.max(body.scrollWidth, body.offsetWidth, html.clientWidth, html.scrollWidth, html.offsetWidth),
      pageHeight: Math.max(body.scrollHeight, body.offsetHeight, html.clientHeight, html.scrollHeight, html.offsetHeight),
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight
    };
  });
  
  console.log('Layout info:', JSON.stringify(layoutInfo, null, 2));
  
  await browser.close();
  console.log('Done!');
})();
