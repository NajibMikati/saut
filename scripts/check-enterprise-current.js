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
  
  console.log('Navigating to SAUT enterprise page...');
  await page.goto('https://saut-byfm.vercel.app/enterprise', {
    waitUntil: 'networkidle2',
    timeout: 30000
  });
  
  console.log('Waiting for page load and animations...');
  await new Promise(resolve => setTimeout(resolve, 4000));
  
  // Take screenshot
  await page.screenshot({
    path: path.join(__dirname, '../public/saut-enterprise-current.png'),
    fullPage: false
  });
  console.log('Screenshot saved: saut-enterprise-current.png');
  
  // Extract detailed measurements
  const details = await page.evaluate(() => {
    const results = {
      heroContent: {},
      spacing: {},
      elements: {
        pillBadge: false,
        ctaButtons: [],
        cyclingWord: null
      }
    };
    
    // Check for nav
    const nav = document.querySelector('header') || document.querySelector('nav');
    if (nav) {
      const navRect = nav.getBoundingClientRect();
      results.spacing.navHeight = Math.round(navRect.height);
      results.spacing.navBottom = Math.round(navRect.bottom);
    }
    
    // Find headline
    const h1 = document.querySelector('h1');
    if (h1) {
      const h1Rect = h1.getBoundingClientRect();
      results.heroContent.headlineText = h1.innerText;
      results.heroContent.headlineHTML = h1.innerHTML;
      results.spacing.headlineTop = Math.round(h1Rect.top);
      results.spacing.headlineLeft = Math.round(h1Rect.left);
      results.spacing.headlineWidth = Math.round(h1Rect.width);
      
      // Calculate gap between nav and headline
      if (results.spacing.navBottom) {
        results.spacing.navToHeadlineGap = results.spacing.headlineTop - results.spacing.navBottom;
      }
      
      // Check for cycling/animated text
      const cyclingElement = h1.querySelector('[class*="cycle"]') || 
                             h1.querySelector('[class*="animate"]') ||
                             h1.querySelector('span');
      if (cyclingElement) {
        results.elements.cyclingWord = {
          text: cyclingElement.innerText,
          classes: cyclingElement.className,
          visible: cyclingElement.offsetWidth > 0 && cyclingElement.offsetHeight > 0
        };
      }
    }
    
    // Find subtitle
    const subtitle = document.querySelector('h1 + p') || document.querySelector('[class*="subtitle"]');
    if (subtitle) {
      const subRect = subtitle.getBoundingClientRect();
      results.heroContent.subtitleText = subtitle.innerText;
      results.spacing.subtitleTop = Math.round(subRect.top);
      
      if (results.spacing.headlineTop) {
        results.spacing.headlineToSubtitleGap = results.spacing.subtitleTop - results.spacing.headlineTop - 128; // rough headline height
      }
    }
    
    // Check for pill badge
    const badges = document.querySelectorAll('[class*="badge"], [class*="pill"], [class*="tag"]');
    if (badges.length > 0) {
      badges.forEach(badge => {
        const rect = badge.getBoundingClientRect();
        if (rect.top < 500 && rect.width > 0) {
          results.elements.pillBadge = {
            text: badge.innerText,
            top: Math.round(rect.top),
            classes: badge.className
          };
        }
      });
    }
    
    // Find CTA buttons in hero area
    const buttons = document.querySelectorAll('button, a[class*="btn"], a[class*="button"]');
    buttons.forEach(btn => {
      const rect = btn.getBoundingClientRect();
      const text = btn.innerText?.trim();
      if (rect.top > 200 && rect.top < 700 && text && text.length < 50) {
        results.elements.ctaButtons.push({
          text: text,
          top: Math.round(rect.top),
          left: Math.round(rect.left),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          classes: btn.className
        });
      }
    });
    
    // Get viewport info
    results.spacing.viewportWidth = window.innerWidth;
    results.spacing.viewportHeight = window.innerHeight;
    
    return results;
  });
  
  console.log('\n=== CURRENT PAGE STATE ===');
  console.log(JSON.stringify(details, null, 2));
  
  // Save to file
  const fs = require('fs');
  fs.writeFileSync(
    path.join(__dirname, '../public/saut-enterprise-state.json'),
    JSON.stringify(details, null, 2)
  );
  
  await browser.close();
  console.log('\n✓ Analysis complete!');
})();
