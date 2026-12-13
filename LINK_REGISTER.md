# 东申固定链接台账

| 编号 | 类型 | 展示名称 | 内容 | 固定网址 | 状态 | 印刷二维码 |
|---|---|---|---|---|---|---|
| Q001 | 作品导览 | 导览入口 A | 方寸天地 · 十万刀 · 万物共生 | [打开](https://dongshenzhou.com/q/001/) | active | 东申导览-A-二维码.svg |
| Q002 | 作品导览 | 导览入口 B | 三月的歌 | [打开](https://dongshenzhou.com/q/002/) | active | 东申导览-B-二维码.svg |
| Q003 | 作品导览 | 导览入口 C | 郁田果园的神医 | [打开](https://dongshenzhou.com/q/003/) | active | 东申导览-C-二维码.svg |
| Q004 | 作品导览 | 导览入口 D | 《堂吉诃德》 | [打开](https://dongshenzhou.com/q/004/) | active | 东申导览-D-二维码.svg |
| V001 | 视频 | 视频 1 | 木刻艺术影像 | [打开](https://dongshenzhou.com/v/001/) | active | 东申视频-V001-二维码.svg |

## 编号与更新规则

- 作品导览用 Q001、Q002……，沿用已印刷的 /q/001/、/q/002/……；A–D 是展示别名。
- 视频用 V001、V002……，对应 /v/001/、/v/002/……；第一条为“视频 1”。
- 各类型按现有最大序号递增，禁止随机命名、复用或删除已分配编号。
- 二维码只编码固定入口页，不能编码带摘要的 MP3/MP4 文件地址。
- 替换标题、正文或媒体时保留入口；媒体使用新的内容摘要文件名，旧文件保留。
- 停用内容时保留入口并显示说明，编号永久保留，不回收给另一入口。
- 维护源为 guide-content.json 和 video-content.json；本表与 link-registry.json 由 node scripts/build-link-registry.mjs 同步生成，不单独手改。
- 视频网页由 node scripts/build-videos.mjs 生成，导览网页由 node scripts/build-guides.mjs 生成；提交 main 后检查正式网址及二维码。
