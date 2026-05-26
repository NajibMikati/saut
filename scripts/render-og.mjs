#!/usr/bin/env node
/**
 * Rasterizes the static OG SVGs in public/og-assets/ to public/*.png.
 * Embeds Inter as @font-face data URIs so the rendered glyphs match the
 * brand exactly (librsvg/sharp would otherwise fall back to a system sans).
 *
 * Usage:
 *   node scripts/render-og.mjs            # render all
 *   node scripts/render-og.mjs enterprise # render just the enterprise OG
 *   node scripts/render-og.mjs home       # render just the home OG
 */
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const TARGETS = {
  enterprise: { svg: 'public/og-assets/og-enterprise.svg', png: 'public/og-enterprise.png' },
  home: { svg: 'public/og-assets/og-home.svg', png: 'public/og-home.png' },
};

const fonts = [
  { weight: 500, style: 'normal', file: 'public/fonts/Inter-Medium.ttf' },
  { weight: 500, style: 'italic', file: 'public/fonts/Inter-MediumItalic.ttf' },
  { weight: 600, style: 'normal', file: 'public/fonts/Inter-SemiBold.ttf' },
  { weight: 700, style: 'normal', file: 'public/fonts/Inter-Bold.ttf' },
];

const fontFaces = fonts
  .map(({ weight, style, file }) => {
    const data = fs.readFileSync(path.join(root, file)).toString('base64');
    return `@font-face { font-family: 'Inter'; font-style: ${style}; font-weight: ${weight}; src: url(data:font/ttf;base64,${data}) format('truetype'); }`;
  })
  .join('\n');

const fontDefs = `<defs><style type="text/css"><![CDATA[\n${fontFaces}\n]]></style></defs>`;

const logoSvg = fs.readFileSync(path.join(root, 'public/logo-black.svg'), 'utf8');
const logoDataUri = 'data:image/svg+xml;base64,' + Buffer.from(logoSvg).toString('base64');

async function render(name, { svg: svgPath, png: pngPath }) {
  let svg = fs.readFileSync(path.join(root, svgPath), 'utf8');
  svg = svg
    .replace(/href="\/logo-black\.svg"/g, `href="${logoDataUri}"`)
    .replace(/xlink:href="\/logo-black\.svg"/g, `xlink:href="${logoDataUri}"`);
  svg = svg.replace(/(<svg[^>]*>)/, `$1${fontDefs}`);

  await sharp(Buffer.from(svg), { density: 300 })
    .resize(2400, 1260)
    .png({ quality: 95, compressionLevel: 9 })
    .toFile(path.join(root, pngPath));

  const { size } = fs.statSync(path.join(root, pngPath));
  console.log(`✓ ${name.padEnd(11)} → ${pngPath} (${(size / 1024).toFixed(1)}kb)`);
}

const arg = process.argv[2];
const targets = arg ? { [arg]: TARGETS[arg] } : TARGETS;

for (const [name, t] of Object.entries(targets)) {
  if (!t) {
    console.error(`Unknown target: ${name}. Available: ${Object.keys(TARGETS).join(', ')}`);
    process.exit(1);
  }
  await render(name, t);
}
