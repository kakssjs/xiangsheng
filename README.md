# 津门相声学堂 · Tianjin Crosstalk Academy

> 通过示范教学学习天津相声：看示范、慢放、循环、模仿、练习，再去现场听。
>
> A website for learning Tianjin crosstalk (天津相声, *xiangsheng*) through demonstration: watch, slow down, loop, imitate and practice, then go and see it live.

**Status:** planning. This repository contains planning documents only; the NestJS application is created in Phase 0 (see the [roadmap](#roadmap)). The name is a working title.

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
| Tests | Vitest, Supertest, Playwright |
| Deployment | Docker and Caddy; object storage and a CDN for demonstration videos |

Rationale and alternatives: [outline §7](docs/PROJECT_OUTLINE.md#7-architecture-and-tech-stack).

## Project structure (planned)

```text
content/   editorial content: courses, lessons, timing, glossary, performers, links
src/       NestJS modules (content, learn, practice, explore, links, search, seo, health, ...)
views/     LiquidJS layouts, partials and pages
client/    browser TypeScript islands and styles (built by Vite)
public/    static files and built assets
docs/      plan, workflow, architecture decision records
test/      e2e and browser tests
```

## Getting started

Prerequisites: Node.js 24 LTS, npm and Git. Phase 0 setup: [docs/WORKFLOW.md §3](docs/WORKFLOW.md#3-phase-0-bootstrap).

After Phase 0, install and start the dev server:

```powershell
npm install
```

```powershell
npm run dev
```

Then open http://localhost:3000. Other commands: [WORKFLOW §4](docs/WORKFLOW.md#4-everyday-commands).

## Documentation

| Document | Contents |
|---|---|
| [docs/PROJECT_OUTLINE.md](docs/PROJECT_OUTLINE.md) | The overall plan: vision, audience, features, curriculum, architecture, content and data models, live-performance strategy, compliance, roadmap, risks, open decisions |
| [docs/WORKFLOW.md](docs/WORKFLOW.md) | How we work: setup, Phase 0 bootstrap, conventions, task loop, rules for AI-assisted coding, Git, content production, testing, CI and releases |

## Roadmap

| Phase | Goal | Status |
|---|---|---|
| P0 Foundations | Scaffold, and one lesson working end to end | Next |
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
