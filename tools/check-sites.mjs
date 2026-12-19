#!/usr/bin/env node
// Open published sites in real browsers and report what goes wrong:  node tools/check-sites.mjs <url> [...]
// For each address, in Chromium and WebKit (Safari's engine): page errors, console errors, failed or refused requests,
// whether the 3D view started, and what the status line says after a while. Exits non-zero if any page failed.
import { chromium, webkit } from 'playwright';

// each site's live server: what each source last did (SOURCES=1 to print only this)
for (const url of process.argv.slice(2)) {
  const base = url.endsWith('/') ? url : url + '/';
  try {
    const h = await (await fetch(base + 'api/health')).json(), src = await (await fetch(base + 'api/sources')).json();
    console.log(`\nLIVE ${url}: ${JSON.stringify(h)}`);
    for (const r of src) if (r.health && r.health.state !== 'dormant') console.log(`  ${r.health.state.padEnd(8)} ${r.id} entities=${r.health.entities} ${(r.health.error ?? '').toString().slice(0, 160)}`);
  } catch (e) { console.log(`\nLIVE ${url}: ${e.message}`); }
}
if (process.env.SOURCES === '1') process.exit(0);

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
    let bytes = 0, reqs = 0, biggest = [0, ''];
    page.on('response', async (r) => {
      if (r.status() >= 400 && !r.url().includes('/api/')) out.push(`HTTP ${r.status()}: ${r.url()}`);
      if (r.url().includes('/api/')) return;
      reqs++; const n = +(await r.headerValue('content-length').catch(() => null) ?? 0) || (await r.body().catch(() => Buffer.alloc(0))).length;
      bytes += n; if (n > biggest[0]) biggest = [n, r.url()];
    });
    let loaded = true;
    try { await page.goto(url, { waitUntil: 'load', timeout: 60000 }); } catch (e) { loaded = false; out.push(`load: ${e.message.split('\n')[0]}`); }
    await page.waitForTimeout(3000);
    const anyway = page.getByRole('button', { name: /try it anyway/i });
    if (await anyway.count().catch(() => 0)) { out.length = 0; out.push('(no graphics card on this machine: pressed Try it anyway)'); await anyway.first().click().catch(() => {}); }
    await page.waitForTimeout(WAIT);
    const state = loaded ? await page.evaluate(() => ({
      canvas: !!document.querySelector('canvas'), status: document.querySelector('.status')?.textContent ?? '',
      heapMB: (performance).memory ? Math.round((performance).memory.usedJSHeapSize / 1048576) : null,
      text: document.body.innerText.slice(0, 200).replace(/\s+/g, ' '),
    })).catch((e) => ({ error: String(e) })) : {};
    const ok = loaded && state.canvas && !out.some((l) => l.startsWith('page error'));
    if (!ok) bad++;
    console.log(`\n${ok ? 'OK  ' : 'FAIL'} ${name} ${url}\n  ${JSON.stringify(state)}\n  ${reqs} files, ${(bytes / 1048576).toFixed(1)} MB; largest ${(biggest[0] / 1048576).toFixed(1)} MB ${biggest[1]}`);
    for (const l of [...new Set(out)].slice(0, 40)) console.log('  ' + l);
    await page.close();
  }
  await browser.close();
}
process.exit(bad ? 1 : 0);
