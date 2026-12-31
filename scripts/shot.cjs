const { chromium } = require('playwright');
(async () => { const [, , src, out, w = '1640', h = '1000'] = process.argv; const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } }); await p.goto('file://' + src); await p.screenshot({ path: out, fullPage: true }); await b.close(); })();
