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
  
  console.log('Navigating to SAUT enterprise page...');
  await page.goto('https://saut-byfm.vercel.app/enterprise', {
    waitUntil: 'networkidle2',
    timeout: 30000
  });
  
  console.log('Waiting 2 seconds for full load...');
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Get total page height
  const pageHeight = await page.evaluate(() => {
    return Math.max(
      document.body.scrollHeight,
      document.body.offsetHeight,
      document.documentElement.clientHeight,
      document.documentElement.scrollHeight,
      document.documentElement.offsetHeight
    );
  });
  
  console.log(`Total page height: ${pageHeight}px`);
  
  const viewportHeight = 1080;
  const scrollSteps = Math.ceil(pageHeight / (viewportHeight * 0.7)); // 70% overlap
  const actualSteps = Math.max(5, scrollSteps); // At least 5 screenshots
  
  console.log(`Taking ${actualSteps} screenshots...`);
  
  // Take screenshot at top
  console.log('Screenshot 1/5 - Top of page');
  await page.screenshot({
    path: path.join(__dirname, '../public/saut-enterprise-01-top.png'),
    fullPage: false
  });
  
  // Scroll and take screenshots
  for (let i = 1; i < actualSteps; i++) {
    const scrollPosition = (pageHeight / (actualSteps - 1)) * i;
    console.log(`Screenshot ${i + 1}/${actualSteps} - Scroll position: ${Math.round(scrollPosition)}px`);
    
    await page.evaluate((pos) => {
      window.scrollTo(0, pos);
    }, scrollPosition);
    
    // Wait for scroll to complete and animations
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const screenshotNum = String(i + 1).padStart(2, '0');
    await page.screenshot({
      path: path.join(__dirname, `../public/saut-enterprise-${screenshotNum}-scroll.png`),
      fullPage: false
    });
  }
  
  console.log('Taking full page screenshot...');
  await page.screenshot({
    path: path.join(__dirname, '../public/saut-enterprise-full.png'),
    fullPage: true
  });
  
  // Get page info
  const pageInfo = await page.evaluate(() => {
    const sections = Array.from(document.querySelectorAll('[class*="section"]')).length;
    const numberedSections = Array.from(document.querySelectorAll('*')).filter(el => 
      /\d+\.\d+/.test(el.textContent)
    ).length;
    
    return {
      pageWidth: window.innerWidth,
      pageHeight: Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight
      ),
      sectionsFound: sections,
      numberedElements: numberedSections,
      title: document.title,
      hasHero: !!document.querySelector('[class*="hero"]') || !!document.querySelector('h1'),
    };
  });
  
  console.log('Page info:', JSON.stringify(pageInfo, null, 2));
  
  await browser.close();
  console.log('Done! Screenshots saved to public/ directory');
})();
