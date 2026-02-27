const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  
  // Capture Linear.app
  console.log('Navigating to Linear.app...');
  await page.goto('https://linear.app', {
    waitUntil: 'networkidle2',
    timeout: 30000
  });
  
  console.log('Waiting for initial load...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Get total page height
  const pageHeight = await page.evaluate(() => {
    return Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight
    );
  });
  
  console.log(`Total page height: ${pageHeight}px`);
  
  // Calculate scroll positions for 8 screenshots
  const viewportHeight = 1080;
  const numScreenshots = 8;
  const scrollStep = Math.floor((pageHeight - viewportHeight) / (numScreenshots - 1));
  
  for (let i = 0; i < numScreenshots; i++) {
    const scrollPosition = i * scrollStep;
    
    console.log(`Capturing screenshot ${i + 1}/${numScreenshots} at scroll position ${scrollPosition}px`);
    
    await page.evaluate((pos) => {
      window.scrollTo(0, pos);
    }, scrollPosition);
    
    // Wait for scroll and any animations
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const screenshotPath = path.join(__dirname, `../public/linear-screenshot-${i + 1}.png`);
    await page.screenshot({
      path: screenshotPath,
      fullPage: false
    });
    
    console.log(`Saved: linear-screenshot-${i + 1}.png`);
  }
  
  // Capture SAUT enterprise page
  console.log('\nNavigating to SAUT enterprise page...');
  await page.goto('https://saut-byfm.vercel.app/enterprise', {
    waitUntil: 'networkidle2',
    timeout: 30000
  });
  
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  console.log('Capturing SAUT enterprise page...');
  const sautScreenshotPath = path.join(__dirname, '../public/saut-enterprise-current.png');
  await page.screenshot({
    path: sautScreenshotPath,
    fullPage: true
  });
  
  console.log('Saved: saut-enterprise-current.png');
  
  await browser.close();
  console.log('\nAll screenshots captured successfully!');
})();
