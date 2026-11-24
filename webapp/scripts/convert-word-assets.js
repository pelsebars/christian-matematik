// Run after import-word-bank.py has extracted legacy media into tmp/word-import.
// Requires libwmf (wmf2svg), libemf2svg (emf2svg-conv) and Playwright.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const execute = promisify(execFile);
const source = new URL('../../tmp/word-import/media/', import.meta.url);
const output = new URL('../tasks/word/assets/', import.meta.url);
const browser = await chromium.launch({ headless:true });
try {
  const page = await browser.newPage();
  for (const name of await readdir(source)) {
    if (!/\.(wmf|emf)$/.test(name)) continue;
    const input = fileURLToPath(new URL(name, source));
    const target = fileURLToPath(new URL(name.replace(/\.[^.]+$/,'.svg'), output));
    const wmf = name.endsWith('.wmf');
    await execute(wmf ? 'wmf2svg' : 'emf2svg-conv', wmf ? ['--inline','-o',target,input] : ['-i',input,'-o',target]);
    let svg = (await readFile(target,'utf8')).replace(/<!DOCTYPE[^>]+>/,'');
    if (!svg.includes('xmlns="http://www.w3.org/2000/svg"')) svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    if (wmf) {
      await page.setContent(svg);
      const bounds = await page.locator('svg').evaluate(el => {
        const b = el.getBBox(); return { x:b.x, y:b.y, w:b.width, h:b.height };
      });
      if (!(bounds.w > 0 && bounds.h > 0)) throw Error(`Empty conversion: ${name}`);
      const x=Math.floor(bounds.x-4), y=Math.floor(bounds.y-4), width=Math.ceil(bounds.w+8), height=Math.ceil(bounds.h+8);
      // libwmf's nominal canvas can clip italic f and the last digit. Measure
      // the rendered glyph bounds and retain the complete expression.
      svg=svg.replace(/<svg[^>]*>/,`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}">`);
    }
    await writeFile(target,svg);
    console.log(name);
  }
} finally { await browser.close(); }
