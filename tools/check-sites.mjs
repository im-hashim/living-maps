#!/usr/bin/env node
// Open published sites in real browsers and report what goes wrong:  node tools/check-sites.mjs <url> [...]
// For each address, in Chromium and WebKit (Safari's engine): page errors, console errors, failed or refused requests,
// whether the 3D view started, and what the status line says after a while. Exits non-zero if any page failed.
import { chromium, webkit } from 'playwright';

const urls = process.argv.slice(2), WAIT = +(process.env.WAIT_MS || 25000);
if (!urls.length) { console.error('usage: node tools/check-sites.mjs <url> [...]'); process.exit(2); }
let bad = 0;
for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
  const browser = await type.launch({ args: name === 'chromium' ? ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] : [] });
  for (const url of urls) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), out = [];
    page.on('pageerror', (e) => out.push(`page error: ${String(e.stack || e).slice(0, 600)}`));
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') out.push(`console ${m.type()}: ${m.text().slice(0, 300)}`); });
    page.on('requestfailed', (r) => out.push(`request failed: ${r.url()} ${r.failure()?.errorText}`));
    page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('/api/')) out.push(`HTTP ${r.status()}: ${r.url()}`); });
    let loaded = true;
    try { await page.goto(url, { waitUntil: 'load', timeout: 60000 }); } catch (e) { loaded = false; out.push(`load: ${e.message.split('\n')[0]}`); }
    await page.waitForTimeout(WAIT);
    const state = loaded ? await page.evaluate(() => ({
      canvas: !!document.querySelector('canvas'), status: document.querySelector('.status')?.textContent ?? '',
      text: document.body.innerText.slice(0, 200).replace(/\s+/g, ' '),
    })).catch((e) => ({ error: String(e) })) : {};
    const ok = loaded && state.canvas && !out.some((l) => l.startsWith('page error'));
    if (!ok) bad++;
    console.log(`\n${ok ? 'OK  ' : 'FAIL'} ${name} ${url}\n  ${JSON.stringify(state)}`);
    for (const l of [...new Set(out)].slice(0, 40)) console.log('  ' + l);
    await page.close();
  }
  await browser.close();
}
process.exit(bad ? 1 : 0);
