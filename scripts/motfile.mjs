/** Gộp dist/ thành một tệp ghe-nong.html chạy được ngay khi mở, không cần máy chủ. */
import { readFileSync, writeFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../dist/${p}`, import.meta.url));
let html = read('index.html').toString();
let css = '';
let js = '';
html = html.replace(/\s*<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, p) => ((css += read(p)), ''));
html = html.replace(/\s*<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_, p) => ((js += read(p)), ''));
css = css.replace(/,\s*url\([^)]*\.woff\)\s*format\(["']?woff["']?\)/g, '');
css = css.replace(/url\(["']?(?:\.\/)?([^)"']+\.woff2)["']?\)/g, (_, p) => `url(data:font/woff2;base64,${read(`assets/${p.split('/').pop()}`).toString('base64')})`);
html = html.replace(/href="\.\/icon\.svg"/, `href="data:image/svg+xml;base64,${read('icon.svg').toString('base64')}"`);
html = html.replace('</head>', () => `<style>${css}</style>\n</head>`).replace('</body>', () => `<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>\n</body>`);
writeFileSync(new URL('../dist/ghe-nong.html', import.meta.url), html);
console.log(`dist/ghe-nong.html ${(html.length / 1024).toFixed(0)} KB`);
