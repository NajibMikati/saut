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
  
  console.log('Navigating to Linear.app...');
  await page.goto('https://linear.app', {
    waitUntil: 'networkidle2',
    timeout: 30000
  });
  
  console.log('Waiting for page load...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Take initial screenshot
  console.log('Taking initial hero screenshot...');
  const screenshot1Path = path.join(__dirname, '../public/linear-hero-top.png');
  await page.screenshot({
    path: screenshot1Path,
    fullPage: false
  });
  console.log('Saved: linear-hero-top.png');
  
  // Scroll down 600px to see product screenshot
  console.log('Scrolling down to see product screenshot...');
  await page.evaluate(() => {
    window.scrollTo(0, 600);
  });
  
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  // Take second screenshot
  console.log('Taking product screenshot view...');
  const screenshot2Path = path.join(__dirname, '../public/linear-hero-bottom.png');
  await page.screenshot({
    path: screenshot2Path,
    fullPage: false
  });
  console.log('Saved: linear-hero-bottom.png');
  
  // Extract detailed measurements
  console.log('Extracting hero section details...');
  const heroDetails = await page.evaluate(() => {
    // Find hero elements
    const results = {
      nav: {},
      hero: {},
      spacing: {},
      fonts: {}
    };
    
    // Nav bar analysis
    const nav = document.querySelector('header') || document.querySelector('nav');
    if (nav) {
      const navRect = nav.getBoundingClientRect();
      results.nav.height = Math.round(navRect.height);
      results.nav.links = [];
      const navLinks = nav.querySelectorAll('a, button');
      navLinks.forEach(link => {
        const text = link.innerText?.trim();
        if (text && text.length < 30) {
          results.nav.links.push(text);
        }
      });
    }
    
    // Find hero headline (usually h1)
    const h1 = document.querySelector('h1');
    if (h1) {
      results.hero.headlineText = h1.innerText?.trim();
      const h1Styles = window.getComputedStyle(h1);
      results.fonts.headlineFontSize = h1Styles.fontSize;
      results.fonts.headlineLineHeight = h1Styles.lineHeight;
      results.fonts.headlineFontWeight = h1Styles.fontWeight;
      results.fonts.headlineLetterSpacing = h1Styles.letterSpacing;
      
      const h1Rect = h1.getBoundingClientRect();
      results.spacing.headlineTop = Math.round(h1Rect.top);
      results.spacing.headlineHeight = Math.round(h1Rect.height);
    }
    
    // Find subtitle/description (usually p after h1)
    const hero = document.querySelector('main') || document.querySelector('[class*="hero"]') || document.body;
    const paragraphs = hero.querySelectorAll('p');
    if (paragraphs.length > 0) {
      // Get the first substantial paragraph
      for (let p of paragraphs) {
        const text = p.innerText?.trim();
        if (text && text.length > 20 && text.length < 200) {
          results.hero.subtitleText = text;
          const pStyles = window.getComputedStyle(p);
          results.fonts.subtitleFontSize = pStyles.fontSize;
          results.fonts.subtitleLineHeight = pStyles.lineHeight;
          results.fonts.subtitleColor = pStyles.color;
          
          const pRect = p.getBoundingClientRect();
          results.spacing.subtitleTop = Math.round(pRect.top);
          break;
        }
      }
    }
    
    // Find any pills/badges
    const badges = document.querySelectorAll('[class*="badge"], [class*="pill"], [class*="tag"]');
    if (badges.length > 0) {
      results.hero.badgeText = badges[0].innerText?.trim();
      const badgeStyles = window.getComputedStyle(badges[0]);
      results.fonts.badgeFontSize = badgeStyles.fontSize;
    }
    
    // Find CTA buttons
    const buttons = document.querySelectorAll('button, a[class*="button"], a[class*="btn"]');
    results.hero.ctaButtons = [];
    buttons.forEach(btn => {
      const text = btn.innerText?.trim();
      const rect = btn.getBoundingClientRect();
      if (text && text.length > 0 && text.length < 30 && rect.top < 800) {
        results.hero.ctaButtons.push({
          text: text,
          top: Math.round(rect.top),
          width: Math.round(rect.width),
          height: Math.round(rect.height)
        });
      }
    });
    
    // Find main container width
    const mainContainer = document.querySelector('main') || document.querySelector('[class*="container"]');
    if (mainContainer) {
      const containerRect = mainContainer.getBoundingClientRect();
      results.spacing.containerWidth = Math.round(containerRect.width);
      results.spacing.containerPaddingLeft = Math.round(containerRect.left);
    }
    
    // Find product screenshot/image
    const heroImages = document.querySelectorAll('img, video, [class*="screenshot"]');
    if (heroImages.length > 0) {
      const img = heroImages[0];
      const imgRect = img.getBoundingClientRect();
      results.spacing.productScreenshotTop = Math.round(imgRect.top);
      results.spacing.productScreenshotHeight = Math.round(imgRect.height);
    }
    
    return results;
  });
  
  console.log('\n=== HERO SECTION DETAILS ===');
  console.log(JSON.stringify(heroDetails, null, 2));
  
  // Save to file
  const fs = require('fs');
  fs.writeFileSync(
    path.join(__dirname, '../public/linear-hero-details.json'),
    JSON.stringify(heroDetails, null, 2)
  );
  
  await browser.close();
  console.log('\n✓ Analysis complete!');
})();
