const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

(async () => {
  console.log('Launching browser for detailed Linear.app analysis...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  
  console.log('Navigating to Linear.app...');
  await page.goto('https://linear.app', {
    waitUntil: 'networkidle2',
    timeout: 30000
  });
  
  console.log('Waiting for full page load...');
  await new Promise(resolve => setTimeout(resolve, 4000));
  
  // Get total page height
  const pageHeight = await page.evaluate(() => {
    return Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight
    );
  });
  
  console.log(`Total page height: ${pageHeight}px`);
  
  const analysisData = [];
  const viewportHeight = 1080;
  const numScreenshots = 12;
  
  // Calculate scroll positions with some overlap
  const scrollStep = Math.floor((pageHeight - viewportHeight) / (numScreenshots - 1));
  
  for (let i = 0; i < numScreenshots; i++) {
    const scrollPosition = i * scrollStep;
    
    console.log(`\n=== Screenshot ${i + 1}/${numScreenshots} ===`);
    console.log(`Scroll position: ${scrollPosition}px`);
    
    // Scroll to position
    await page.evaluate((pos) => {
      window.scrollTo(0, pos);
    }, scrollPosition);
    
    // Wait for scroll and animations to settle
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Capture screenshot
    const screenshotPath = path.join(__dirname, `../public/linear-detailed-${i + 1}.png`);
    await page.screenshot({
      path: screenshotPath,
      fullPage: false
    });
    
    // Extract detailed information about visible elements
    const sectionInfo = await page.evaluate((scrollPos) => {
      const elements = [];
      const viewportHeight = window.innerHeight;
      
      // Get all visible elements in viewport
      const allElements = document.querySelectorAll('section, div[class*="section"], div[class*="container"], h1, h2, h3, button, a');
      
      allElements.forEach(el => {
        const rect = el.getBoundingClientRect();
        
        // Check if element is in viewport
        if (rect.top < viewportHeight && rect.bottom > 0) {
          const styles = window.getComputedStyle(el);
          
          elements.push({
            tag: el.tagName.toLowerCase(),
            classes: el.className,
            text: el.innerText ? el.innerText.substring(0, 100) : '',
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
              borderRadius: styles.borderRadius,
              display: styles.display,
              gap: styles.gap
            }
          });
        }
      });
      
      return {
        scrollPosition: scrollPos,
        viewportHeight: viewportHeight,
        elementsInView: elements.length,
        topElements: elements.slice(0, 20) // Limit to top 20 for readability
      };
    }, scrollPosition);
    
    analysisData.push({
      screenshot: i + 1,
      ...sectionInfo
    });
    
    console.log(`Captured: linear-detailed-${i + 1}.png`);
    console.log(`Elements in viewport: ${sectionInfo.elementsInView}`);
  }
  
  // Save analysis data
  const analysisPath = path.join(__dirname, '../public/linear-analysis.json');
  fs.writeFileSync(analysisPath, JSON.stringify(analysisData, null, 2));
  console.log('\nSaved detailed analysis to linear-analysis.json');
  
  await browser.close();
  console.log('\n✓ Complete! All screenshots and analysis captured.');
})();
