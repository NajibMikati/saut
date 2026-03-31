#!/usr/bin/env node
/**
 * Patches @the-convocation/twitter-scraper with the latest SearchTimeline query ID.
 * Twitter rotates GraphQL query IDs frequently. When search returns 404,
 * update CURRENT_QUERY_ID from: https://github.com/fa0311/TwitterInternalAPIDocument
 * Run: node scripts/patch-twitter.js
 */

const fs = require('fs')
const path = require('path')

const STALE_IDS = [
  'ML-n2SfAxx5S_9QMqNejbg',
  'fZK7JipRBWP-jVsD4fM5iw',
  'nK1dw4oV3k4w5TdtcAdSww',
]

const CURRENT_QUERY_ID = 'XM0urMMfseSQYH5yohYHuQ'

const distDir = path.join(__dirname, '..', 'node_modules', '@the-convocation', 'twitter-scraper', 'dist')

if (!fs.existsSync(distDir)) {
  console.log('[patch-twitter] Library not installed, skipping')
  process.exit(0)
}

let patched = 0

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(full)
    } else if (/\.(mjs|cjs|js)$/.test(entry.name) && !entry.name.endsWith('.map')) {
      let content = fs.readFileSync(full, 'utf8')
      let changed = false
      for (const stale of STALE_IDS) {
        if (content.includes(stale)) {
          content = content.replaceAll(stale, CURRENT_QUERY_ID)
          changed = true
        }
      }
      if (changed) {
        fs.writeFileSync(full, content)
        patched++
      }
    }
  }
}

walk(distDir)
console.log(`[patch-twitter] Patched ${patched} files with queryId ${CURRENT_QUERY_ID}`)
