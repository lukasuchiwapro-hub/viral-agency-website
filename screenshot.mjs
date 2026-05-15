import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const url = process.argv[2] || 'http://localhost:3000';
const label = process.argv[3] ? `-${process.argv[3]}` : '';
const outDir = './temporary screenshots';

if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

// Find next available N
let n = 1;
while (fs.existsSync(path.join(outDir, `screenshot-${n}${label}.png`))) n++;
const outFile = path.join(outDir, `screenshot-${n}${label}.png`);

const browser = await puppeteer.launch({
  executablePath: (() => {
    const candidates = [
      'C:/Users/lukas/.cache/puppeteer/chrome/win64-136.0.7103.92/chrome-win64/chrome.exe',
      'C:/Users/nateh/.cache/puppeteer/chrome/win64-136.0.7103.92/chrome-win64/chrome.exe',
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    ];
    for (const c of candidates) { if (fs.existsSync(c)) return c; }
    return undefined; // let Puppeteer find its own
  })(),
  headless: 'new',
  args: ['--no-sandbox'],
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });

// Force all reveal elements visible (IntersectionObserver doesn't fire reliably in headless)
await page.evaluate(() => {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
  // Also trigger counters
  document.querySelectorAll('.counter').forEach(el => {
    el.textContent = el.dataset.target;
  });
});
// Wait for CSS transitions + WebGL shader to render several frames
await new Promise(r => setTimeout(r, 2500));

await page.screenshot({ path: outFile, fullPage: true });
await browser.close();

console.log(`Screenshot saved: ${outFile}`);
