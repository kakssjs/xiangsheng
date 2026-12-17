# 逗你学

**[打开在线展示](https://kakssjs.github.io/xiangsheng/)**：真人视频观摩配独立观摩问题、练习与自检。B站视频支持站内播放，其他视频可打开原站，不转载；旧无声样例只供播放器技术演示。站内搜索在浏览器运行，支持中文和拼音。

GitHub Pages 由 `.github/workflows/pages.yml` 在 `main` 更新后发布。手动构建时依次运行 `npm run build`、`npm run media:sample`、`npm run media:home`、`npm run build:pages`，产物为 `pages-dist/`。示例视频与首页插画只进入部署产物，不提交到 Git。

[学习路径](https://kakssjs.github.io/xiangsheng/learn/)现有3门课、12个正式课时：说的基本功6课、捧逗与包袱入门3课、人物与舞台表达3课。课时配观摩目标、原创练习与自检，沿用本地完成记录；旧无声技术样例不计入正式课时。

[相声剧场](https://kakssjs.github.io/xiangsheng/links/)集中点播15段官方视频，支持上一段/下一段、节目与演员搜索、本地收藏。首页展示5段精选，完整节目单在剧场内滚动浏览。收听模式保留官方播放器，收起介绍与节目单，切换模式不会重启当前节目；不抽取音频，锁屏和后台播放取决于浏览器与原平台。

课程页复用已接入的 `BilibiliService` 获取原片标题、UP主与时长。GitHub Pages 在构建时调用同一服务并保存页面结果与 `/links/<group>/<index>.json` 快照；这不是实时后端。平台拒绝请求时会明确显示暂不可核验，保留原站播放器与链接。`/version.json` 记录本次发布的提交与生成时间，可核对线上是否为最新版本。

观摩课仍使用 `content/courses/.../lesson.md`：以 `source` 记录来源平台、规范原片链接、标题、发布者与核对日期，声明 `rights.video: linked`；只提供独立观摩与练习文字，不要求或宣称拥有原片转载许可。B站使用原站播放器并提供直链，央视网打开官方原页。外部观摩课不得附加旧视频的 `timing.yaml`，本地示范视频仍执行原有权限校验。原片可能受登录、试看、地区或平台可用性限制，本次未取得逐字字幕或教师逐秒审定，不提供虚构时间戳。

> 通过示范教学学习天津相声：看示范、慢放、循环、模仿、练习，再去现场听。
>
> A website for learning Tianjin crosstalk (天津相声, *xiangsheng*) through demonstration: watch, slow down, loop, imitate and practice, then go and see it live.

**Status:** Phase 0 (foundations). The NestJS app runs locally with one sample lesson and its demo player: speed, skips, loops, shadowing, keyboard shortcuts, a timeline with sections and beats, captions and a script that follows the video (see the [roadmap](#roadmap)).

## Why

Crosstalk is learned by watching and imitating, traditionally under a master (师承). Online there is no shortage of classic performances, but few resources break the technique down: where the breath goes in a 贯口, how a 包袱 is set up, how the 捧哏 keeps the rhythm. This site turns demonstrations into lessons and practice, and points learners to the living art form in Tianjin's teahouses and on the platforms where it is shared.

## Planned features

- **Learn:** courses on 说学逗唱 (speaking, imitating, joking, singing) and partner work, built around demonstration videos and a player made for learning: slow motion, A-B loop, section and beat markers, and a script that highlights the 甲/乙 lines as they are spoken.
- **Practice:** a 贯口 trainer, 绕口令 drills and shadowing; later self-recording, a 捧逗 partner trainer and a 太平歌词 rhythm trainer.
- **Live:** a calendar of shows at Tianjin venues and live rooms on partner platforms; later, live classes and performances on the site itself.
- **Explore:** Tianjin crosstalk history, performers, pieces, venues and a glossary of trade terms.
- **Connect:** a curated directory of Tianjin crosstalk on Bilibili, Douyin, Ximalaya and other platforms, using official embeds and links only.

Phase-by-phase detail: [docs/PROJECT_OUTLINE.md §4](docs/PROJECT_OUTLINE.md#4-feature-map).

## Tech stack

| Layer | Choice |
|---|---|
| Runtime | Node.js 24 LTS |
| Framework | NestJS 12 (ESM, Express adapter), a server-rendered modular monolith |
| Front end | LiquidJS templates and small TypeScript islands bundled by Vite, styled with Tailwind CSS |
| Validation | zod (environment, content files, request input) |
| Content | Markdown and YAML files in `content/`, validated in CI |
| Data (Phase 2 onward) | PostgreSQL; ORM chosen at the start of Phase 2 |
| Tests | Vitest, Supertest, Playwright (with an axe accessibility scan) |
| Deployment | Docker and Caddy; object storage and a CDN for demonstration videos |

Rationale and alternatives: [outline §7](docs/PROJECT_OUTLINE.md#7-architecture-and-tech-stack).

## Project structure

```text
content/   editorial content: courses, lessons, timing, pieces to practise (later: glossary, performers, links)
src/       NestJS modules: config, content, learn, practice, health (later: explore, links, search, seo)
views/     LiquidJS layouts, partials and pages
client/    browser TypeScript islands and styles (built by Vite into public/assets)
public/    static files and built assets
media/     local demo videos for development (git-ignored)
scripts/   content and media tools
docs/      plan and workflow
test/      e2e tests
```

## Getting started

Prerequisites: Node.js 24 LTS, npm, Git, and ffmpeg for the sample video. How the project was bootstrapped: [docs/WORKFLOW.md §3](docs/WORKFLOW.md#3-phase-0-bootstrap).

Install dependencies:

```powershell
npm install
```

Create the sample lesson's placeholder video and fetch the homepage illustrations and site icons from the project's GitHub release. The site serves these files locally. `media:home` checks SHA-256 hashes and reuses matching files in `media/home/`. If a local file differs, move it aside before retrying.

```powershell
npm run media:sample
npm run media:home
```

Start the dev server, which rebuilds the server, browser code and content on every change:

```powershell
npm run dev
```

Then open http://localhost:3000; the sample lesson is at http://localhost:3000/learn/shuo-basics/baocaiming. Run `npm run check` before committing. Other commands: [WORKFLOW §4](docs/WORKFLOW.md#4-everyday-commands).

The browser tests exercise the demo player in a real browser. They need the Chromium build Playwright expects, and they start the built app themselves:

```powershell
npx playwright install chromium
npm run build
npm run test:browser
```

## Documentation

| Document | Contents |
|---|---|
| [docs/PROJECT_OUTLINE.md](docs/PROJECT_OUTLINE.md) | The overall plan: vision, audience, features, curriculum, architecture, content and data models, live-performance strategy, compliance, roadmap, risks, open decisions |
| [docs/WORKFLOW.md](docs/WORKFLOW.md) | How we work: setup, Phase 0 bootstrap, conventions, task loop, rules for AI-assisted coding, Git, content production, testing, CI and releases |

## Roadmap

| Phase | Goal | Status |
|---|---|---|
| P0 Foundations | Scaffold, and one lesson working end to end | In progress |
| P1 MVP: Learn and Explore | Two courses, trainers, history, external directory | Planned |
| P2 Practice and Find a Show | Accounts, recorder, partner trainer, performance calendar | Planned |
| P3 Live and Mentor | Live streaming with chat, teacher feedback (after a compliance review) | Planned |
| P4 Growth | WeChat, mini-program, English courses | Backlog |

## Content and copyright

- Classic performances are linked or embedded from official sources only; they are never downloaded or re-hosted.
- Demonstration videos are recorded with teachers and performers under written agreements.
- Every lesson declares its rights, and content without that information fails validation.
- Rights holders can request removal through the site's rights page (from Phase 1).

## Contributing

Read [docs/WORKFLOW.md](docs/WORKFLOW.md) first, especially the task loop (§6), the rules for AI-assisted coding (§7) and the content checklist (§9).

## License

To be decided (outline §19, decision D6). Until then, all rights reserved.
