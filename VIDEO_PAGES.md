# 视频入口与链接管理

当前固定入口为 [视频 1 · V001](https://dongshenzhou.com/v/001/)，内容描述为“木刻艺术影像”。它与作品导览 Q001–Q004 分开编号，统一记录在 `LINK_REGISTER.md` 和 `link-registry.json`。入口编号永久保留，二维码不能直接绑定某一版 MP4。

## 替换或新增

1. 修改 `video-content.json`。替换 V001 只改标题、视频、封面与时长，保留 `id: "001"`；下一条新增 `id: "002"`、展示名“视频 2”。
2. 使用 MP4（H.264 视频、AAC 音轨），把 `moov` 元数据放在文件开头，以支持逐步加载。V001 已约为 402 kbps，总长 265.2 秒，因此只重新封装、没有重新压缩视频或音轨。页面使用原生控件、`playsinline` 和 `preload="metadata"`，不自动播放。
3. 视频及封面放在 `media/videos/`，使用内容摘要文件名，例如 `v001-<sha256前12位>.mp4`。该目录采用一年不可变缓存，禁止覆盖同名文件；旧版本保留。
4. 依次运行 `node scripts/build-videos.mjs`、`node scripts/build-link-registry.mjs`。后者检查编号/路径重复，禁止改动已有编号的固定路径，或直接删除已登记入口。
5. 提交 main 后检查正式网页、MP4 类型、缓存和 HTTP 206 分段读取，并以实际微信网络播放确认。替换视频不需要重新印二维码。
6. 新入口按链接台账生成二维码：在项目资料目录运行 `work/qr-venv/bin/python assets/qr/generate-registry-qr.py V002`，再独立解码、核对、归档并交付。

台账由配置自动生成，是维护清单；当前尚无登录式可视化后台。不要手工编辑生成的 HTML、Markdown 台账或 JSON 快照。

## V001 文件记录

- 用户原始文件摘要：`5f0b8b286456a21f9c2f9ffe4485930c1fd5316dddb06382ea61fd76bebf0104`。
- 发布视频：`/media/videos/v001-dad66dce4736.mp4`，13,414,836 字节，960×544，H.264/AAC，265.2 秒。
- 片头原本为黑帧，封面提取自原视频 200 秒处，保留原画面和标识；未新增旁白或改动节目内容。
- 处理依赖：`imageio-ffmpeg==0.6.0` 提供 FFmpeg。复现重新封装的核心参数为 `-map 0:v:0 -map 0:a:0 -c copy -movflags +faststart`。
