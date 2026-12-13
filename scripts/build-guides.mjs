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
    main { max-width: 740px; margin: 0 auto; padding: 24px 20px 48px; }
    header { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; padding-bottom: 16px; border-bottom: 1px solid #ddd; font-size: 15px; line-height: 1.6; }
    .brand { font-weight: 650; letter-spacing: .12em; }
    .location { color: #626262; }
    .status { display: inline-block; margin: 30px 0 0; color: #8c2525; font-size: 14px; line-height: 1.5; }
    h1 { font-family: "Songti SC", "STSong", "SimSun", serif; font-size: 1.75rem; line-height: 1.4; margin: 20px 0 12px; overflow-wrap: anywhere; }
    .subtitle { font-size: 1rem; color: #555; line-height: 1.7; margin: 0 0 20px; }
    .audio-guide { margin: 22px 0 30px; padding: 18px 16px 6px; border: 1px solid #e7dfd4; border-radius: 16px; background: #faf7f2; }
    .audio-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .audio-guide h2 { margin: 0; padding: 0; border: 0; font-size: 1.125rem; }
    .audio-duration { color: #626262; font-size: .9375rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .audio-note { margin: 4px 0 14px; color: #626262; font-size: .8125rem; line-height: 1.6; }
    .audio-primary { display: flex; justify-content: center; align-items: center; gap: 14px; width: 100%; min-height: 76px; padding: 16px 12px; border: 0; border-radius: 12px; background: #8c2525; color: #fff; font: inherit; font-size: 1.375rem; font-weight: 650; line-height: 1.4; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; box-shadow: 0 3px 8px #8c252522; }
    .audio-primary:active { background: #6f1d1d; }
    .audio-primary:focus-visible, summary:focus-visible { outline: 3px solid #242424; outline-offset: 4px; }
    .audio-primary svg { flex: 0 0 28px; width: 28px; height: 28px; fill: currentColor; }
    .audio-primary[hidden], .audio-primary svg[hidden], .audio-tools[hidden] { display: none; }
    .audio-primary[data-state="loading"] { font-size: 1.125rem; }
    audio { display: block; width: 100%; min-width: 0; height: 44px; margin-top: 14px; }
    .audio-link { display: inline-flex; align-items: center; min-height: 44px; color: #8c2525; font-size: .875rem; line-height: 1.6; text-underline-offset: 3px; }
    .audio-options { margin-top: 12px; border-top: 1px solid #e7dfd4; }
    .audio-options summary { min-height: 48px; padding: 13px 0; color: #626262; font-size: .875rem; line-height: 1.6; cursor: pointer; }
    .audio-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin: 0 0 6px; font-size: .875rem; }
    .audio-tools select, .audio-tools button { font: inherit; font-size: 16px; min-height: 44px; padding: 8px 12px; color: #242424; background: #fff; border: 1px solid #bfb6aa; border-radius: 6px; }
    .audio-tools button { cursor: pointer; }
    .audio-status { margin: 8px 0 0; font-size: .8125rem; line-height: 1.7; color: #626262; min-height: 1.7em; }
    h2 { font-size: 1.375rem; line-height: 1.6; margin: 40px 0 20px; padding-top: 24px; border-top: 1px solid #ddd; }
    article { font-size: 1.125rem; line-height: 1.9; overflow-wrap: anywhere; }
    p { margin: 0 0 1.25em; white-space: pre-line; }
    footer { margin-top: 52px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #626262; line-height: 1.7; }
    @media (min-width: 700px) { main { padding: 48px 24px 56px; } h1 { font-size: 2.4rem; } .audio-guide { padding: 22px 24px 8px; } }
  </style>
</head>
<body>
  <main>
    <header><span class="brand">周东申艺术</span><span class="location">${label}</span></header>
    ${content.draft ? `<span class="status">${escapeHtml(content.statusLabel || '内容准备中')}</span>` : ''}
    <h1>${title}</h1>
    ${content.subtitle ? `<p class="subtitle">${escapeHtml(content.subtitle)}</p>` : ''}
    ${content.audio ? `<section class="audio-guide" aria-labelledby="audio-title" data-audio-guide data-original-src="${escapeHtml(content.audio.src)}"${fastAudio ? ` data-fast-src="${escapeHtml(content.audio.fastSrc)}" data-fast-mp3-src="${escapeHtml(content.audio.fastMp3Src)}"` : ''}>
      <div class="audio-heading"><h2 id="audio-title">${content.draft ? '试听测试语音' : '聆听作品讲解'}</h2><span class="audio-duration">${duration}</span></div>
      <p class="audio-note">${escapeHtml(content.audio.voiceLabel || '普通话')} · AI 配音</p>
      <button class="audio-primary" type="button" data-audio-primary hidden>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" data-audio-play-icon><path d="M7 3.5v17L21 12z"/></svg>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" data-audio-pause-icon hidden><path d="M5 4h5v16H5zm9 0h5v16h-5z"/></svg>
        <span data-audio-primary-label>播放讲解</span>
      </button>
      <audio controls preload="metadata" aria-label="${title}，普通话讲解">
        ${fastAudio ? `<source src="${escapeHtml(content.audio.fastSrc)}" type="audio/mp4">\n        <source src="${escapeHtml(content.audio.fastMp3Src)}" type="audio/mpeg">` : `<source src="${escapeHtml(content.audio.src)}" type="audio/mpeg">`}
        您的浏览器暂不支持内嵌播放，请使用下方链接收听。
      </audio>
      <p class="audio-status" data-audio-status role="status" aria-live="polite">点击播放开始收听，可随时暂停。</p>
      <details class="audio-options" data-audio-options>
        <summary>音质与播放帮助</summary>
        <div class="audio-tools" data-audio-tools hidden>
        ${fastAudio ? '<label for="audio-quality">音质 <select id="audio-quality" data-audio-quality><option value="fast">流畅（默认）</option><option value="original">原音质</option></select></label>' : ''}
        <button type="button" data-audio-retry>重新连接</button>
        </div>
        <a class="audio-link" data-audio-direct href="${escapeHtml(directSource)}">无法播放？单独打开${fastAudio ? '流畅版' : ''}音频</a>
      </details>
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
