import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const data = JSON.parse(await readFile(path.join(root, 'guide-content.json'), 'utf8'));
const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));
const ids = new Set();
const validParagraphs = value => Array.isArray(value) && value.every(p => typeof p === 'string');
const renderParagraphs = paragraphs => paragraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('\n      ');

// Validate the complete input before writing any output.
for (const location of data.locations) {
  if (!/^\d{3}$/.test(location.id) || ids.has(location.id)) throw new Error('Invalid or duplicate location ID');
  ids.add(location.id);
  const content = data.contents[location.contentId];
  if (!content || typeof content.title !== 'string' || !validParagraphs(content.paragraphs)
      || (content.subtitle !== undefined && typeof content.subtitle !== 'string')
      || (content.sections !== undefined && (!Array.isArray(content.sections)
        || !content.sections.every(s => typeof s.title === 'string' && validParagraphs(s.paragraphs))))) {
    throw new Error(`Invalid content for ${location.id}`);
  }
}

for (const location of data.locations) {
  const content = data.contents[location.contentId];
  const title = escapeHtml(content.title);
  const label = escapeHtml(location.label);
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  ${content.draft ? '<meta name="robots" content="noindex, nofollow">' : ''}
  <meta name="description" content="周东申艺术 · ${title}">
  <title>${title} · ${label} · 周东申</title>
  <link rel="icon" href="data:,">
  <style>
    * { box-sizing: border-box; }
    html { background: #fff; color: #242424; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; }
    body { margin: 0; border-top: 5px solid #9b2929; }
    main { max-width: 740px; margin: 0 auto; padding: 36px 24px 56px; }
    header { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; padding-bottom: 22px; border-bottom: 1px solid #ddd; font-size: 16px; line-height: 1.6; }
    .brand { font-weight: 650; letter-spacing: .12em; }
    .location { color: #626262; }
    .status { display: inline-block; margin: 30px 0 0; color: #8c2525; font-size: 14px; line-height: 1.5; }
    h1 { font-family: "Songti SC", "STSong", "SimSun", serif; font-size: 2rem; line-height: 1.4; margin: 22px 0 28px; overflow-wrap: anywhere; }
    .subtitle { font-size: 1.0625rem; color: #555; line-height: 1.8; margin: -12px 0 32px; }
    h2 { font-size: 1.375rem; line-height: 1.6; margin: 40px 0 20px; padding-top: 24px; border-top: 1px solid #ddd; }
    article { font-size: 1.125rem; line-height: 1.9; overflow-wrap: anywhere; }
    p { margin: 0 0 1.25em; white-space: pre-line; }
    footer { margin-top: 52px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #626262; line-height: 1.7; }
    @media (min-width: 700px) { main { padding-top: 56px; } h1 { font-size: 2.4rem; } }
  </style>
</head>
<body>
  <main>
    <header><span class="brand">周东申艺术</span><span class="location">${label}</span></header>
    ${content.draft ? `<span class="status">${escapeHtml(content.statusLabel || '内容准备中')}</span>` : ''}
    <h1>${title}</h1>
    ${content.subtitle ? `<p class="subtitle">${escapeHtml(content.subtitle)}</p>` : ''}
    <article aria-label="导览正文">
      ${renderParagraphs(content.paragraphs)}
      ${(content.sections || []).map(section => `<section><h2>${escapeHtml(section.title)}</h2>\n      ${renderParagraphs(section.paragraphs)}</section>`).join('\n      ')}
    </article>
    <footer>周东申 · 木刻艺术</footer>
  </main>
</body>
</html>
`.replace(/[\t ]+$/gm, '');
  const directory = path.join(root, 'q', location.id);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, 'index.html'), html);
  console.log(`/q/${location.id}/ — ${Buffer.byteLength(html)} bytes`);
}
