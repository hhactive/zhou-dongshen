import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const { videos }=JSON.parse(await readFile(path.join(root,'video-content.json'),'utf8'));
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const ids=new Set();
for (const video of videos) {
  if (!/^\d{3}$/.test(video.id)||ids.has(video.id)||typeof video.title!=='string'||typeof video.label!=='string'
      ||!Number.isFinite(video.durationSeconds)||video.durationSeconds<=0||video.width<=0||video.height<=0
      ||!/^\/media\/videos\/[a-z0-9.-]+\.mp4$/.test(video.src)||!/^\/media\/videos\/[a-z0-9.-]+\.jpg$/.test(video.poster)) throw new Error('Invalid video');
  ids.add(video.id);
  for (const asset of [video.src,video.poster]) {
    const file=await stat(path.join(root,asset));
    if (!file.isFile()||!file.size) throw new Error('Missing video asset');
  }
}
for (const video of videos) {
  const seconds=Math.round(video.durationSeconds);
  const duration=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
  const html=`<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="description" content="周东申艺术 · ${escape(video.label)} · ${escape(video.title)}">
  <title>${escape(video.label)} · ${escape(video.title)} · 周东申</title>
  <link rel="icon" href="data:,">
  <style>
    *{box-sizing:border-box}html{background:#fff;color:#242424;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}
    body{margin:0;border-top:5px solid #9b2929}main{max-width:900px;margin:auto;padding:32px 20px 50px}
    header{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;padding-bottom:20px;border-bottom:1px solid #ddd;font-size:16px;line-height:1.6}
    .brand{font-weight:650;letter-spacing:.12em}.label,.note{color:#626262}
    h1{font-family:"Songti SC","STSong","SimSun",serif;font-size:2rem;line-height:1.4;margin:26px 0 10px}
    .note{font-size:15px;line-height:1.8;margin:0 0 22px}video{display:block;width:100%;height:auto;aspect-ratio:${video.width}/${video.height};background:#171717;border-radius:8px}
    .help{font-size:15px;line-height:1.8;margin:20px 0}a{color:#8c2525;text-underline-offset:3px}footer{margin-top:44px;padding-top:20px;border-top:1px solid #ddd;font-size:14px;color:#626262}
  </style>
</head>
<body>
  <main>
    <header><span class="brand">周东申艺术</span><span class="label">${escape(video.label)} · V${video.id}</span></header>
    <h1>${escape(video.title)}</h1>
    <p class="note">时长 ${duration} · 点击播放，可横屏或全屏观看。</p>
    <video controls playsinline webkit-playsinline preload="metadata" poster="${escape(video.poster)}" width="${video.width}" height="${video.height}" aria-label="${escape(video.label)}：${escape(video.title)}">
      <source src="${escape(video.src)}" type="video/mp4">
      您的浏览器暂不支持内嵌播放，请使用下方链接观看。
    </video>
    <p class="help">播放卡顿时，可暂停片刻后继续。<br><a href="${escape(video.src)}">无法播放？单独打开视频</a></p>
    <footer>周东申 · 木刻艺术</footer>
  </main>
</body>
</html>
`;
  const dir=path.join(root,'v',video.id);
  await mkdir(dir,{recursive:true});
  await writeFile(path.join(dir,'index.html'),html);
  console.log(`/v/${video.id}/ — ${Buffer.byteLength(html)} bytes`);
}
