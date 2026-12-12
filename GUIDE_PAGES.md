# 固定导览入口

- A：`https://dongshenzhou.com/q/001/`
- B：`https://dongshenzhou.com/q/002/`

入口路径应永久保留。A 已录入用户提供的《绿色保姆》讲解正文；B 为明确标注的测试页。用户反馈文字页在国内访问很快。A、B 的 PNG/SVG 印刷二维码已生成，归档于「东申」资料项目的 `assets/qr/`；音频播放和实际印刷纸样需在用户的微信里继续实测。

## 更新内容

1. 在 `guide-content.json` 的 `contents` 中编辑标题和段落。
   可选的 `subtitle` 为副标题，`sections` 为章节标题和段落数组；`statusLabel` 设置测试页提示。
2. `locations` 中的 `contentId` 独立决定每个入口展示哪份内容。共用内容编辑后会影响所有引用入口；仅改某个入口时先复制一份内容，再修改它的绑定。
3. 正式内容确认后，将对应内容的 `draft` 改为 `false`。
4. 执行 `node scripts/build-guides.mjs`，把 JSON、生成器和生成的 HTML 一起提交。
5. 更新 `main` 会触发现有 Vercel 生产部署；发布后检查两个实际网址。

页面是独立的静态 HTML，内联少量样式，不依赖 JavaScript、外部字体、图片或第三方接口即可显示文字。现阶段由代码维护，不是已建成的可视化后台。

## 音频播放与更换

A 使用完整普通话讲解，B 使用短测试语音。页面采用浏览器原生音频控件，支持播放、暂停和拖动进度；`preload="none"`、无自动播放，点击后才加载音频。另有直接打开 MP3 的备用链接。页面明确标注 AI 配音。

`contents` 中每份内容可独立设置 `audio`：

```json
{
  "src": "/audio/green-nanny-v2.mp3",
  "durationSeconds": 300
}
```

实际文件名使用英文字母、数字、点和连字符。把剪映导出的 MP3 放到 `audio/` 下，使用新的文件名（避免旧缓存），修改对应内容的 `audio.src` 和真实时长，再运行生成器和提交发布。A、B 可以独立更换，也可以绑定相同内容。不要修改 `/q/001/`、`/q/002/` 入口。

第一版使用 [edge-tts](https://github.com/rany2/edge-tts) 开源客户端生成，普通话女声 `zh-CN-XiaoxiaoNeural`，语速 `-8%`。客户端调用在线语音服务，并非本地开源语音模型；本次无需新增付费账户或 API 密钥。观众只从本站读取提前生成的 MP3，播放不调用该语音服务。

复现生成：在网站仓库外创建 Python 虚拟环境，安装 `scripts/requirements-voice.txt`，执行 `scripts/generate-guide-audio.py`。脚本会重新生成所有入口当前绑定的内容、检查结尾语句和 MP3 时长，生成带内容摘要的新文件名，最后写入音频绑定；再执行 `node scripts/build-guides.mjs`。已有音频保留，防止旧页面缓存引用失效。生成时将尺寸和年份转换为中文读法，网页仍保留数字。

大陆可达性与微信播放应在展馆网络实测，静态页面减重不等于托管网络已获得保证。
