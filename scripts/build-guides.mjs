import { readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const data = JSON.parse(await readFile(path.join(root, 'guide-content.json'), 'utf8'));
const playerScript = await readFile(path.join(root, 'scripts', 'audio-player.js'), 'utf8');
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
  if (content.audio !== undefined) {
    const audio = content.audio;
    if (!audio || !/^\/audio\/[a-z0-9][a-z0-9.-]*\.mp3$/.test(audio.src)
        || !Number.isFinite(audio.durationSeconds) || audio.durationSeconds <= 0
        || (audio.voiceLabel !== undefined && typeof audio.voiceLabel !== 'string')) {
      throw new Error(`Invalid audio for ${location.id}`);
    }
    const audioFile = await stat(path.join(root, audio.src));
    if (!audioFile.isFile() || audioFile.size === 0) throw new Error(`Missing audio for ${location.id}`);
    if (audio.fastSrc !== undefined || audio.fastMp3Src !== undefined) {
      if (!/^\/audio\/[a-z0-9][a-z0-9.-]*\.m4a$/.test(audio.fastSrc)
          || !/^\/audio\/[a-z0-9][a-z0-9.-]*\.mp3$/.test(audio.fastMp3Src)) {
        throw new Error(`Invalid fast audio for ${location.id}`);
      }
      for (const source of [audio.fastSrc, audio.fastMp3Src]) {
        const file = await stat(path.join(root, source));
        if (!file.isFile() || file.size === 0) throw new Error(`Missing fast audio for ${location.id}`);
      }
    }
  }
}

for (const location of data.locations) {
  const content = data.contents[location.contentId];
  const title = escapeHtml(content.title);
  const label = escapeHtml(location.label);
  const seconds = content.audio ? Math.ceil(content.audio.durationSeconds) : 0;
  const duration = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const fastAudio = content.audio && content.audio.fastSrc && content.audio.fastMp3Src;
  const directSource = content.audio && (fastAudio ? content.audio.fastMp3Src : content.audio.src);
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
    .audio-guide { margin: 28px 0 36px; padding: 20px; border: 1px solid #e7dfd4; border-radius: 12px; background: #faf7f2; }
    .audio-guide h2 { margin: 0 0 6px; padding: 0; border: 0; font-size: 1.125rem; }
    .audio-note { margin: 0 0 14px; color: #626262; font-size: .875rem; line-height: 1.7; }
    audio { display: block; width: 100%; min-width: 0; }
    .audio-link { display: inline-block; margin-top: 14px; color: #8c2525; font-size: .875rem; text-underline-offset: 3px; }
    .audio-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 16px; font-size: .875rem; }
    .audio-tools[hidden] { display: none; }
    .audio-tools select, .audio-tools button { font: inherit; font-size: 16px; min-height: 44px; padding: 8px 12px; color: #242424; background: #fff; border: 1px solid #bfb6aa; border-radius: 6px; }
    .audio-tools button { cursor: pointer; }
    .audio-status { margin: 14px 0 0; font-size: .875rem; line-height: 1.7; color: #555; min-height: 1.7em; }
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
    ${content.audio ? `<section class="audio-guide" aria-labelledby="audio-title" data-audio-guide data-original-src="${escapeHtml(content.audio.src)}"${fastAudio ? ` data-fast-src="${escapeHtml(content.audio.fastSrc)}" data-fast-mp3-src="${escapeHtml(content.audio.fastMp3Src)}"` : ''}>
      <h2 id="audio-title">${content.draft ? '试听测试语音' : '聆听作品讲解'}</h2>
      <p class="audio-note">${escapeHtml(content.audio.voiceLabel || '普通话')} · AI 配音 · ${duration}<br>${fastAudio ? '优先使用流畅版，减少加载等待。' : '点击播放按钮收听，可暂停或拖动进度。'}</p>
      <audio controls preload="metadata" aria-label="${title}，普通话讲解">
        ${fastAudio ? `<source src="${escapeHtml(content.audio.fastSrc)}" type="audio/mp4">\n        <source src="${escapeHtml(content.audio.fastMp3Src)}" type="audio/mpeg">` : `<source src="${escapeHtml(content.audio.src)}" type="audio/mpeg">`}
        您的浏览器暂不支持内嵌播放，请使用下方链接收听。
      </audio>
      <div class="audio-tools" data-audio-tools hidden>
        ${fastAudio ? '<label for="audio-quality">音质 <select id="audio-quality" data-audio-quality><option value="fast">流畅（默认）</option><option value="original">原音质</option></select></label>' : ''}
        <button type="button" data-audio-retry>重新连接</button>
      </div>
      <p class="audio-status" data-audio-status role="status" aria-live="polite">点击播放器中的播放按钮开始收听。</p>
      <a class="audio-link" data-audio-direct href="${escapeHtml(directSource)}">无法播放？单独打开${fastAudio ? '流畅版' : ''}音频</a>
    </section>` : ''}
    <article aria-label="导览正文">
      ${renderParagraphs(content.paragraphs)}
      ${(content.sections || []).map(section => `<section><h2>${escapeHtml(section.title)}</h2>\n      ${renderParagraphs(section.paragraphs)}</section>`).join('\n      ')}
    </article>
    <footer>周东申 · 木刻艺术</footer>
  </main>
  ${content.audio ? `<script>\n${playerScript}\n</script>` : ''}
</body>
</html>
`.replace(/[\t ]+$/gm, '');
  const directory = path.join(root, 'q', location.id);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, 'index.html'), html);
  console.log(`/q/${location.id}/ — ${Buffer.byteLength(html)} bytes`);
}
