import { chromium } from 'playwright-core';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(process.argv[2]); await p.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 90000 });
const A = await p.evaluate(() => window.__audit());
for (const g of A) console.log(`${g.at.toFixed(1).padStart(6)} ${g.scene.padEnd(4)} ${g.kind.padEnd(5)} ${g.hint}\n        ` + (g.rows[0].say === false ? '(no tap sound — the narrator answers)' : g.rows.map(r => `${r.k}${r.q} ${r.f} → ${r.out} dBFS (target ${r.target}, peak ${r.peak})`).join('\n        ')));
console.log('errors:', errs.join('\n') || 'none'); await b.close();
