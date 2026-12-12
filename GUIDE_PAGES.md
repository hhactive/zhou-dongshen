# 固定导览入口

- A：`https://dongshenzhou.com/q/001/`
- B：`https://dongshenzhou.com/q/002/`

入口路径应永久保留。A 已录入用户提供的《绿色保姆》讲解正文；B 为明确标注的测试页。二维码尚未生成，国内微信访问尚待现场确认。

## 更新内容

1. 在 `guide-content.json` 的 `contents` 中编辑标题和段落。
   可选的 `subtitle` 为副标题，`sections` 为章节标题和段落数组；`statusLabel` 设置测试页提示。
2. `locations` 中的 `contentId` 独立决定每个入口展示哪份内容。共用内容编辑后会影响所有引用入口；仅改某个入口时先复制一份内容，再修改它的绑定。
3. 正式内容确认后，将对应内容的 `draft` 改为 `false`。
4. 执行 `node scripts/build-guides.mjs`，把 JSON、生成器和生成的 HTML 一起提交。
5. 更新 `main` 会触发现有 Vercel 生产部署；发布后检查两个实际网址。

页面是独立的静态 HTML，内联少量样式，不依赖 JavaScript、外部字体、图片或第三方接口即可显示文字。现阶段由代码维护，不是已建成的可视化后台。

后续加入音频时，保留入口地址，以用户点击播放为准，避免预加载整段音频拖慢文字。大陆可达性必须单独实测，静态页面减重不等于托管网络已获得保证。
