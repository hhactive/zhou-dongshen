import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const guides=JSON.parse(await readFile(path.join(root,'guide-content.json'),'utf8'));
const { videos }=JSON.parse(await readFile(path.join(root,'video-content.json'),'utf8'));
let previous={entries:[]};
try { previous=JSON.parse(await readFile(path.join(root,'link-registry.json'),'utf8')); } catch(error) { if(error.code!=='ENOENT') throw error; }
const entries=[
  ...guides.locations.map(location=>({code:`Q${location.id}`,kind:'guide',label:location.label,title:guides.contents[location.contentId].title,path:`/q/${location.id}/`,contentId:location.contentId,status:'active',qrFile:`东申导览-${location.label.replace('导览入口 ','')}-二维码.svg`})),
  ...videos.map(video=>({code:`V${video.id}`,kind:'video',label:video.label,title:video.title,path:`/v/${video.id}/`,contentId:`video-${video.id}`,status:video.status,qrFile:`东申视频-V${video.id}-二维码.svg`}))
];
const codes=new Set(); const paths=new Set();
for(const entry of entries) {
  if(!/^[QV]\d{3}$/.test(entry.code)||!['active','retired'].includes(entry.status)) throw new Error('Invalid registry ID/status');
  if(codes.has(entry.code)||paths.has(entry.path)) throw new Error('Duplicate registry ID/path');
  codes.add(entry.code); paths.add(entry.path);
  entry.url=`https://dongshenzhou.com${entry.path}`;
  const old=previous.entries.find(item=>item.code===entry.code);
  if(old&&old.path!==entry.path) throw new Error(`Printed URL cannot change: ${entry.code}`);
}
for(const old of previous.entries) if(!codes.has(old.code)) throw new Error(`Keep allocated ID and its landing page: ${old.code}`);
const data={schemaVersion:1,domain:'dongshenzhou.com',entries};
await writeFile(path.join(root,'link-registry.json'),JSON.stringify(data,null,2)+'\n');
const rows=entries.map(e=>`| ${e.code} | ${e.kind==='guide'?'作品导览':'视频'} | ${e.label} | ${e.title.replace(/\|/g,'\\|')} | [打开](${e.url}) | ${e.status} | ${e.qrFile} |`).join('\n');
await writeFile(path.join(root,'LINK_REGISTER.md'),`# 东申固定链接台账\n\n| 编号 | 类型 | 展示名称 | 内容 | 固定网址 | 状态 | 印刷二维码 |\n|---|---|---|---|---|---|---|\n${rows}\n\n## 编号与更新规则\n\n- 作品导览用 Q001、Q002……，沿用已印刷的 /q/001/、/q/002/……；A–D 是展示别名。\n- 视频用 V001、V002……，对应 /v/001/、/v/002/……；第一条为“视频 1”。\n- 各类型按现有最大序号递增，禁止随机命名、复用或删除已分配编号。\n- 二维码只编码固定入口页，不能编码带摘要的 MP3/MP4 文件地址。\n- 替换标题、正文或媒体时保留入口；媒体使用新的内容摘要文件名，旧文件保留。\n- 停用内容时保留入口并显示说明，编号永久保留，不回收给另一入口。\n- 维护源为 guide-content.json 和 video-content.json；本表与 link-registry.json 由 node scripts/build-link-registry.mjs 同步生成，不单独手改。\n- 视频网页由 node scripts/build-videos.mjs 生成，导览网页由 node scripts/build-guides.mjs 生成；提交 main 后检查正式网址及二维码。\n`);
console.log(`Registered ${entries.length} fixed links`);
