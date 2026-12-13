# 固定导览入口

所有已分配入口统一记录在 `LINK_REGISTER.md` 和 `link-registry.json`。作品导览编号 Q001–Q004 对应现有 A–D；视频另用 V001 起编号，见 `VIDEO_PAGES.md`。新增或改名后运行 `node scripts/build-link-registry.mjs` 同步台账，已印刷的固定路径不可改动。

| 入口 | 内容 | 固定网址 | 内容 ID |
|---|---|---|---|
| A | 绿色保姆 | `https://dongshenzhou.com/q/001/` | `green-nanny` |
| B | 三月的歌 | `https://dongshenzhou.com/q/002/` | `song-of-march` |
| C | 郁田果园的神医 | `https://dongshenzhou.com/q/003/` | `orchard-healer` |
| D | 堂吉诃德 | `https://dongshenzhou.com/q/004/` | `don-quixote` |

入口路径应永久保留。四个入口均录入用户提供的正式正文，并可独立管理。用户反馈文字页在国内访问很快。各入口的 PNG/SVG 印刷二维码已生成，归档于「东申」资料项目的 `assets/qr/`；音频播放和实际印刷纸样需在用户的微信里继续实测。

## 更新内容

1. 在 `guide-content.json` 的 `contents` 中编辑标题和段落。
   可选的 `subtitle` 为副标题，`sections` 为章节标题和段落数组；`statusLabel` 设置测试页提示。
2. `locations` 中的 `contentId` 独立决定每个入口展示哪份内容。共用内容编辑后会影响所有引用入口；仅改某个入口时先复制一份内容，再修改它的绑定。
3. 正式内容确认后，将对应内容的 `draft` 改为 `false`。
4. 执行 `node scripts/build-guides.mjs`，把 JSON、生成器和生成的 HTML 一起提交。
5. 更新 `main` 会触发现有 Vercel 生产部署；发布后检查受影响的实际网址及原有入口。

页面是独立的静态 HTML，内联少量样式，不依赖 JavaScript、外部字体、图片或第三方接口即可显示文字。现阶段由代码维护，不是已建成的可视化后台。

## 音频播放与更换

手机布局在 2026-12-13 统一增加了标题下的整行深红色“播放讲解”按钮，最小高度 76 px、大字与播放图标。按钮同步显示播放、加载（可暂停）、暂停、继续、重播和重试状态；用户点击事件中直接调用播放以兼容手机的手势要求，不自动播放。原生播放器保留进度与独立操作，音质、重连和备用链接收在“音质与播放帮助”中，慢网或播放失败时自动展开。无 JavaScript 时隐藏大按钮，原生播放器和备用链接仍可使用。

各入口均使用完整普通话男声讲解。页面采用浏览器原生音频控件，支持播放、暂停和拖动进度，无自动播放，明确标注 AI 配音。默认使用 24 kbps 单声道流畅版：优先 AAC/M4A，提供低码率 MP3 兼容来源和单独打开链接。原 48 kbps MP3 保留，可手动选择“原音质”。

M4A 的时长等元数据放在媒体数据之前，`preload="metadata"` 提示浏览器提前读取信息；具体预加载行为由浏览器和网络策略决定，不保证只下载固定字节数。播放器用同页内联 JavaScript 增强：切换音质或重新连接时保留进度，等待约 8 秒仍未就绪时提示重试，AAC 解码失败时尝试低码率 MP3。文字和基本原生播放不依赖 JavaScript。没有播放中自动升档，以免切换文件带来新的等待；也不依赖 iPhone 未普遍支持的网络速度检测接口。

`vercel.json` 对 `/audio/` 设置一年不可变缓存，所有音频必须使用新的版本文件名（脚本自动加内容摘要），不可覆盖同名文件。页面继续使用正常更新策略。首次加载仍可能受大陆到托管服务的首包延迟影响，压缩和缓存不能保证解决线路问题。

`contents` 中每份内容可独立设置 `audio`：

```json
{
  "src": "/audio/green-nanny-v2.mp3",
  "durationSeconds": 300
}
```

实际文件名使用英文字母、数字、点和连字符。把剪映导出的 MP3 放到 `audio/` 下，使用新的文件名（避免旧缓存），修改对应内容的 `audio.src` 和真实时长。随后执行下方流畅版转换，再运行页面生成器和提交发布。若暂不转换，必须删除旧的 `fastSrc`、`fastMp3Src` 和 `fastBitrateKbps`，避免新旧稿混播。各入口可以独立更换，也可以绑定相同内容。不要修改上述 `/q/001/` 至 `/q/004/` 入口。

当前使用 [edge-tts](https://github.com/rany2/edge-tts) 开源客户端生成，普通话男声 `zh-CN-YunjianNeural`，语速 `-10%`、音高 `-6Hz`，通过标题和收尾处的标点调整朗读停顿，方向为成熟、浑厚、有叙述感。当前接口不支持单独的情绪或年龄控制，听感需以实际试听为准。第一版曾使用女声，现已替换。客户端调用在线语音服务，并非本地开源语音模型；无需新增付费账户或 API 密钥。观众只从本站读取提前生成的 MP3，播放不调用该语音服务。

复现生成：在网站仓库外创建 Python 虚拟环境，安装 `scripts/requirements-voice.txt` 和 `scripts/requirements-audio.txt`。只更新 A 时执行 `python scripts/generate-guide-audio.py green-nanny`；只更新 B 时传入 `song-of-march`；不传内容 ID 时会重新生成所有入口绑定的内容。脚本检查结尾语句和 MP3 时长，生成带内容摘要的新文件名，最后写入所选内容的音频绑定。生成时将尺寸、年份和日期转换为中文读法，网页仍保留数字。

流畅版转换：在 macOS 执行 `python scripts/prepare-guide-audio.py green-nanny`（B 用 `song-of-march`，不传 ID 则处理全部绑定内容）。脚本使用系统 `afconvert` 和开源 `lameenc`，从当前原音频生成 24 kbps AAC/M4A 及 MP3，核对时长和 M4A 元数据位置，写入 `fastSrc`、`fastMp3Src` 和 `fastBitrateKbps`。最后执行 `node scripts/build-guides.mjs` 和 `node --test scripts/audio-player.test.mjs`，提交配置、音频、生成的 HTML 及相关脚本。已有音频保留，防止旧页面缓存引用失效。

A 当前采用用户在 2026-12-12 提供的新版讲解：副标题为“——世界纪录作品《绿色保姆》”，正文共 18 段，不再使用原先的三个章节。B 已从测试内容换为同日提供的《三月的歌》，正文共 13 段，内容 ID 改为 `song-of-march`，入口仍为 `/q/002/`，不再显示测试标记。旧测试音频保留以兼容旧页面缓存。

C、D 在 2026-12-13 新增。C 正文共 15 段；D 正文共 11 段，副标题字段另保留“——理想与现实之间的人生哲思”及“周东申｜木面木刻｜1996年”署名信息。音频朗读将署名分隔线转换为停顿，网页保留原文。只更新 C、D 时，依次执行 `python scripts/generate-guide-audio.py orchard-healer don-quixote`、`python scripts/prepare-guide-audio.py orchard-healer don-quixote` 和 `node scripts/build-guides.mjs`；不要重新生成无需修改的 A、B 音频。

大陆可达性与微信播放应在展馆网络实测，静态页面减重不等于托管网络已获得保证。

## A 的局部停顿修正

2026-12-13 用户确认“大英图／书馆”之间存在不自然间隔。第一次仅缩短 125 ms，用户复听后仍觉得有停顿；目前采用第二次修正 `python scripts/apply-audio-edit.py a-british-library-connected`。从摘要锁定的原始 MP3 重新解码，去除 70.077–70.249 秒的完整词内低电平空隙，以 12 ms 交叉淡化衔接“图”的尾音与“书”的起音，合计缩短 184 ms。不是对已经压缩过的修正版再次剪切。两次配方均保存在 `audio-edits.json`；新配方明确声明可以替换的前一版本。随后执行流畅版转换与页面生成，更新所有音质的文件名。脚本核对源文件摘要、空白音量和当前音频版本，防止误剪新版文件或重复叠加修正。正文和其他句子不变。若未来重生成整段 TTS，应重新复听此词，不能把旧音频的绝对时间套到新录音。
