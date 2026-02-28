const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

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
  
  console.log('Waiting for page load...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Get page height
  const pageHeight = await page.evaluate(() => {
    return Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight
    );
  });
  
  console.log(`Total page height: ${pageHeight}px`);
  
  // Take initial screenshot
  console.log('Taking initial screenshot...');
  await page.screenshot({
    path: path.join(__dirname, '../public/saut-enterprise-1.png'),
    fullPage: false
  });
  console.log('Saved: saut-enterprise-1.png');
  
  // Extract ALL page details
  const pageDetails = await page.evaluate(() => {
    const getElementDetails = (el) => {
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const styles = window.getComputedStyle(el);
      return {
        tag: el.tagName.toLowerCase(),
        classes: el.className,
        text: el.innerText?.substring(0, 200) || '',
        position: {
          top: Math.round(rect.top),
          left: Math.round(rect.left),
          width: Math.round(rect.width),
          height: Math.round(rect.height)
        },
        styles: {
          fontSize: styles.fontSize,
          fontWeight: styles.fontWeight,
          color: styles.color,
          backgroundColor: styles.backgroundColor,
          padding: styles.padding,
          margin: styles.margin,
          display: styles.display
        }
      };
    };
    
    const results = {
      title: document.title,
      bodyBackground: window.getComputedStyle(document.body).backgroundColor,
      elements: []
    };
    
    // Get all visible elements
    const allElements = document.querySelectorAll('header, nav, main, section, div, h1, h2, h3, h4, p, button, a, img');
    
    allElements.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && rect.top < 2000) {
        const detail = getElementDetails(el);
        if (detail && (detail.text.trim().length > 0 || ['img', 'button', 'nav', 'header'].includes(detail.tag))) {
          results.elements.push(detail);
        }
      }
    });
    
    return results;
  });
  
  console.log('\n=== PAGE DETAILS (TOP) ===');
  console.log(`Title: ${pageDetails.title}`);
  console.log(`Body Background: ${pageDetails.bodyBackground}`);
  console.log(`Visible Elements: ${pageDetails.elements.length}`);
  
  // Scroll down in increments
  const scrollPositions = [800, 1600, 2400];
  
  for (let i = 0; i < scrollPositions.length; i++) {
    const scrollPos = scrollPositions[i];
    console.log(`\nScrolling to ${scrollPos}px...`);
    
    await page.evaluate((pos) => {
      window.scrollTo(0, pos);
    }, scrollPos);
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    await page.screenshot({
      path: path.join(__dirname, `../public/saut-enterprise-${i + 2}.png`),
      fullPage: false
    });
    console.log(`Saved: saut-enterprise-${i + 2}.png`);
  }
  
  // Take full page screenshot
  console.log('\nTaking full page screenshot...');
  await page.evaluate(() => window.scrollTo(0, 0));
  await new Promise(resolve => setTimeout(resolve, 500));
  
  await page.screenshot({
    path: path.join(__dirname, '../public/saut-enterprise-full.png'),
    fullPage: true
  });
  console.log('Saved: saut-enterprise-full.png');
  
  // Save details to JSON
  fs.writeFileSync(
    path.join(__dirname, '../public/saut-enterprise-details.json'),
    JSON.stringify(pageDetails, null, 2)
  );
  
  await browser.close();
  console.log('\n✓ Complete!');
})();
