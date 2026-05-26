#!/usr/bin/env node
/**
 * Rasterizes public/og-assets/og-enterprise.svg → public/og-enterprise.png.
 * Embeds Inter as @font-face data URIs so the rendered glyphs match the
 * brand exactly (librsvg/sharp would otherwise fall back to a system sans).
 */
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const svgPath = path.join(root, 'public/og-assets/og-enterprise.svg');
const outPath = path.join(root, 'public/og-enterprise.png');
const logoPath = path.join(root, 'public/logo-black.svg');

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

let svg = fs.readFileSync(svgPath, 'utf8');

const logoSvg = fs.readFileSync(logoPath, 'utf8');
const logoDataUri = 'data:image/svg+xml;base64,' + Buffer.from(logoSvg).toString('base64');
svg = svg
  .replace(/href="\/logo-black\.svg"/g, `href="${logoDataUri}"`)
  .replace(/xlink:href="\/logo-black\.svg"/g, `xlink:href="${logoDataUri}"`);

svg = svg.replace(/(<svg[^>]*>)/, `$1${fontDefs}`);

await sharp(Buffer.from(svg), { density: 300 })
  .resize(2400, 1260)
  .png({ quality: 95, compressionLevel: 9 })
  .toFile(outPath);

const { size } = fs.statSync(outPath);
console.log(`✓ Wrote ${path.relative(root, outPath)} — ${(size / 1024).toFixed(1)}kb`);
