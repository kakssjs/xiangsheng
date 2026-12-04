# 津门相声学堂 · Tianjin Crosstalk Academy — Project Outline and Overall Plan

> **Status:** Draft v0.1 · 2026-12-04 · Planning stage (no application code yet)
> **Working title** (see open decision D5). Companion docs: [README](../README.md) · [Development workflow](WORKFLOW.md)

**Plan at a glance**

- **What:** a website that teaches Tianjin crosstalk (天津相声) through annotated demonstration videos and practice tools, plus a live-show calendar and a curated directory of Tianjin crosstalk on other platforms.
- **How:** a NestJS 12 modular monolith that renders pages on the server and adds small TypeScript "islands" for the interactive tools. Editorial content lives as files in Git; PostgreSQL arrives in Phase 2 for accounts and live-show data.
- **First:** Phase 0 builds one lesson end to end (the vertical slice). Phase 1 ships two courses with no accounts and no database.
- **Biggest dependency:** a teacher or performer pair to record the demonstrations.
- **Biggest risks:** rights, and mainland China compliance (ICP filing, live-streaming licenses). Phase gating handles both.

## Contents

1. [Vision and goals](#1-vision-and-goals)
2. [Audience](#2-audience)
3. [Scope and MVP boundary](#3-scope-and-mvp-boundary)
4. [Feature map](#4-feature-map)
5. [Curriculum outline](#5-curriculum-outline)
6. [Site map and routes](#6-site-map-and-routes)
7. [Architecture and tech stack](#7-architecture-and-tech-stack)
8. [NestJS modules and folder layout](#8-nestjs-modules-and-folder-layout)
9. [Content model](#9-content-model)
10. [Data model (Phase 2 and later)](#10-data-model-phase-2-and-later)
11. [Demo player and practice tools](#11-demo-player-and-practice-tools)
12. [Live performances](#12-live-performances)
13. [External platforms](#13-external-platforms)
14. [Non-functional requirements](#14-non-functional-requirements)
15. [Rights and compliance](#15-rights-and-compliance)
16. [Roadmap](#16-roadmap)
17. [Risks](#17-risks)
18. [Success metrics](#18-success-metrics)
19. [Open decisions](#19-open-decisions)
20. [Glossary of terms used here](#20-glossary-of-terms-used-here)

---

## 1. Vision and goals

**Vision.** Make Tianjin crosstalk learnable online. Break performances down into demonstrations a learner can watch, slow down, loop and imitate; give them tools to practice; then connect them to the living art form: live shows, teahouses, and the best Tianjin crosstalk on other platforms.

| # | Goal | What it means |
|---|---|---|
| G1 | Teach | Structured, demonstration-led lessons covering 说学逗唱 (speaking, imitating, joking, singing) and partner work between 逗哏 and 捧哏. |
| G2 | Practice | Tools that turn watching into doing: shadowing, 贯口 memorization, tongue-twister drills, partner drills, self-recording. |
| G3 | Connect | A performance calendar, live streams, and a curated directory of Tianjin crosstalk on other platforms. |
| G4 | Explain and preserve | Tianjin crosstalk history, performers, venues and terminology: accurate, sourced, and respectful of the tradition. |

**Non-goals** (within this plan's horizon):

- Re-hosting classic performances. We link to or embed official sources; we never download, clip or re-upload recordings we have no rights to.
- Replacing apprenticeship (师承). The site supports self-study and points learners to real teachers and venues.
- Open user uploads, comments or chat before moderation and compliance are in place (not before Phase 3).
- Payments, e-commerce, native apps. A WeChat mini-program can reuse the API later.

## 2. Audience

| Persona | Needs | Typical context |
|---|---|---|
| Curious beginner (相声爱好者) | Try 绕口令 and short pieces; understand why something is funny | Phone, 10–20 minute sessions, often opened from a WeChat link |
| Amateur performer (业余演员) | Repertoire, partner drills, stagecraft, places to perform | Rehearses with a partner; evenings and weekends |
| Fan and explorer (观众) | History, performers, where to see live shows, best clips | Browsing and sharing links |
| Teacher or mentor (老师), Phase 3 | Share demonstrations; review students' recordings | Desktop and phone |
| Learner of Chinese (中文学习者), secondary | Pinyin, translation, slow playback, Tianjin dialect notes | Desktop; English UI from Phase 2 |

## 3. Scope and MVP boundary

**The MVP in one sentence:** an open-access (no sign-up), mobile-first website with an orientation course and a speaking-fundamentals course built from annotated demonstration videos, a 贯口 and 绕口令 trainer, a glossary, Tianjin crosstalk history, performer and venue pages, and a curated directory of external platforms, with all content authored as files and no database.

- **In the MVP:** every row tagged P1 in the [feature map](#4-feature-map).
- **Not in the MVP:** accounts, a database, recording uploads, comments, live streaming on our own site, payments, English course content.

## 4. Feature map

Phase tags: **P0** foundations · **P1** MVP · **P2** practice and find a show · **P3** live and mentor · **P4** growth (backlog).

| Area | Feature | Phase |
|---|---|---|
| Learn | Course catalog filtered by skill (说, 学, 逗, 唱, 捧逗, 段子, 舞台) and level | P1 |
| Learn | Lesson page: demonstration video, teaching notes, practice tasks, "go further" links | P1 |
| Learn | Demo player: 0.5–1.25× speed, A-B loop, section and beat markers, captions | P1 |
| Learn | Synced script: 甲/乙 lines highlighted as they are spoken, click to seek, pinyin and dialect-note toggles | P1 |
| Learn | Shadowing mode: pause after each line so the learner can repeat it | P1 |
| Learn | Watch guides (观摩课): our own commentary on classic performances, with timestamped deep links to the official upload | P1 |
| Practice | 绕口令 drills with speed targets | P1 |
| Practice | 贯口 trainer: progressive hiding, first-character hints, breath marks, timer, characters per minute | P1 |
| Practice | Progress saved in the browser (no account needed) | P1 |
| Practice | Record yourself and A/B compare with the demo (stored on the device) | P2 |
| Practice | 捧逗 partner trainer: the app plays the other role and pauses for yours | P2 |
| Practice | 太平歌词 rhythm trainer (板眼 metronome, 玉子 click) | P2 |
| Practice | 包袱 workshop: a guided worksheet for writing your own gag | P2 |
| Practice | Submit a recording to a teacher and get timestamped feedback | P3 |
| Live | Performance calendar: venue, troupe, time, official ticket link; ICS feed; Event structured data | P2 |
| Live | "Live now" cards for official live rooms on partner platforms, embedded or linked | P2 |
| Live | Live classes and performances on our site with chat, 弹幕 and moderation | P3 (compliance-gated) |
| Live | Replays | P3 |
| Explore | Tianjin crosstalk history timeline | P1 |
| Explore | Performer profiles: style, lineage, signature pieces, sourced facts, external links | P1 |
| Explore | 段子 catalog tagged by type (贯口活, 柳活, 腿子活, 子母哏, 一头沉) | P1 |
| Explore | Venue guide (teahouses and theaters) | P1; linked to the calendar in P2 |
| Explore | Glossary of 行话 (trade terms) | P1; audio pronunciations in P2 |
| Connect | Curated directory of external platforms (by platform, type, performer, piece) | P1 |
| Connect | Embed adapters for official players (Bilibili and YouTube first) | P1; more in P2 |
| Connect | Weekly link-health check with an admin report | P2 |
| Accounts | Accounts, synced progress, bookmarks; browser progress merged on sign-up | P2 |
| Accounts | Phone/SMS or WeChat sign-in | P4 |
| Admin | Content as files, a validator, and local preview | P0–P1 |
| Admin | Admin pages for events, links, users and moderation, with an audit log | P2 |
| Admin | Timing tool for syncing scripts to video | P2 |
| Platform | Server-rendered pages, sitemap, structured data | P1 |
| Platform | Search: in memory with pinyin-initial matching (P1), then Meilisearch (P3) | P1, P3 |
| Platform | UI languages: zh-CN (P1), English UI (P2), English course content (P4) | P1–P4 |
| Platform | Privacy-friendly analytics | P1 |

## 5. Curriculum outline

> This is a draft. A qualified crosstalk teacher must review the curriculum and every lesson before publication (see §15 and §17).

**Every lesson uses the same template:**

1. **Goal:** one skill, one sentence.
2. **Watch:** the full demonstration at performance speed.
3. **Break down:** annotated sections and beats, with slowed and looped segments.
4. **Try:** shadowing or a drill.
5. **Check:** a short self-assessment checklist.
6. **Go further:** watch guides and external links.

**Tracks:**

| Track | Content | Phase |
|---|---|---|
| 0 入门 Orientation | What crosstalk is; 说学逗唱; 单口, 对口 and 群口; the roles 逗哏 and 捧哏 and the 甲/乙 script convention; anatomy of a piece (垫话 → 瓢把儿 → 正活 → 底, and the 定场诗 of solo pieces); what makes Tianjin crosstalk distinctive (dialect, local life, demanding teahouse audiences, the saying 北京学艺，天津练活); how to watch a classic; tradition and etiquette (师承, 大褂, 扇子, 手绢, 醒木) | P1, course 1 |
| 1 说 Speaking | Articulation (吐字归音), breath support (气息), 绕口令, pace (尺寸), pauses and breathing points (气口), 贯口 basics with short traditional excerpts | P1, course 2 |
| 2 学 Imitating | Street vendors' cries (叫卖), Tianjin dialect basics (tones and common words), imitating characters, simple sound imitation | P2 |
| 3 逗 Comedy craft | Anatomy of a 包袱 (铺平垫稳 → 系 → 抖), 三翻四抖, timing and the pause, 现挂 and 砸挂 (and where taste draws the line), reading the room | P2 |
| 4 唱 Singing | 太平歌词 basics (keeping time on the 玉子, breathing, short traditional passages); 学唱 of other forms such as 京剧, 评剧, 天津时调 and 天津快板 rhythm | P2 |
| 5 捧逗配合 Partner work | Listening and reacting, the rhythm of interjections, amplifying a 包袱 without stepping on it, recovering from mistakes, rehearsing as a pair | P2 |
| 6 段子 Repertoire workshops | One traditional piece per workshop, broken into segments with demo, script, beats and drills; covers 贯口活, 柳活, 腿子活, 子母哏 and 一头沉 | P2–P3 |
| 7 创作与舞台 Writing and stage | Writing your own 垫话 and 包袱, adapting a traditional piece, stage presence (台风), microphones and rooms, preparing for an open mic | P3 |

**Suggested Phase 1 lessons:**

| # | Course 1 · 入门 Orientation | Course 2 · 说的基本功 Speaking fundamentals |
|---|---|---|
| 1 | 相声是什么 · What crosstalk is | 吐字归音 · Articulation |
| 2 | 逗哏与捧哏 · The two roles | 气息与气口 · Breath and breathing points |
| 3 | 一段相声的结构 · Anatomy of a piece | 绕口令：慢、稳、快 · Tongue twisters: slow, steady, fast |
| 4 | 天津相声的味儿 · The Tianjin flavor | 尺寸：快慢与停顿 · Pace and pauses |
| 5 | 怎么看懂一个包袱 · How a gag works | 贯口入门 · Recitation basics |
| 6 | 行里的规矩与行头 · Etiquette, costume and props | 《报菜名》选段 · Excerpt: Reciting Dish Names |

Phase 1 also includes two watch guides on classic Tianjin performances, deep-linked to official uploads.

## 6. Site map and routes

Server-rendered pages:

```text
/                              Home
/learn                         Course catalog (filter: skill, level)
/learn/:course                 Course overview
/learn/:course/:lesson         Lesson: demo player, synced script, notes, practice
/watch/:guide                  Watch guide (观摩课)
/practice                      Practice hub
/practice/raokouling           Tongue-twister drills
/practice/guankou/:piece       贯口 trainer
/practice/partner/:lesson      捧逗 partner trainer                  (P2)
/explore/history               Tianjin crosstalk timeline
/explore/performers[/:slug]    Performers
/explore/pieces[/:slug]        段子 catalog
/explore/venues[/:slug]        Venues
/glossary                      行话 glossary
/links                         External platform directory
/live                          Calendar and "live now"               (P2)
/live/calendar.ics             Calendar feed                         (P2)
/live/rooms/:room              Live room                             (P3)
/search?q=                     Search
/about, /about/rights          About; rights and takedown policy
/account/...                   Sign-in, profile, progress            (P2)
/admin/...                     Events, links, users, moderation      (P2)
/healthz                       Health check
/sitemap.xml, /robots.txt
```

Slugs are ASCII pinyin without tone marks (for example `baocaiming` for 《报菜名》): readable when shared, and safe in every tool.

**JSON API.** In Phase 1 the interactive islands read data embedded in the page (`<script type="application/json">`), so there is no public API to secure yet. A versioned API under `/api/v1` arrives in Phase 2 with accounts (progress, bookmarks, events); it is also what a future mini-program or app would use. The `/live` WebSocket namespace arrives in Phase 3.

## 7. Architecture and tech stack

A NestJS **modular monolith** that renders HTML on the server and adds small TypeScript islands for the interactive tools.

```mermaid
flowchart LR
  subgraph Browser
    Page["Server-rendered page (LiquidJS)"]
    Islands["TS islands: demo player, trainers, recorder"]
  end
  subgraph App["NestJS app (one deployable)"]
    PageCtl["Page controllers"]
    ApiCtl["/api/v1 controllers (P2)"]
    Gateway["Live gateway (P3)"]
    Services["Domain services"]
    Index["Content index (loaded from content/)"]
  end
  DB[("PostgreSQL (P2)")]
  Redis[("Redis (P3)")]
  CDN["Object storage + CDN (demo media)"]
  Ext["Official players: Bilibili, YouTube, ..."]

  Page --> PageCtl
  Islands --> ApiCtl
  Islands --> Gateway
  PageCtl --> Services
  ApiCtl --> Services
  Gateway --> Services
  Services --> Index
  Services --> DB
  Gateway --> Redis
  Islands --> CDN
  Page --> Ext
```

**Stack** (versions checked on npm on 2026-12-04):

| Layer | Choice | Why |
|---|---|---|
| Runtime | Node.js 24 LTS (this machine: 24.15.0) | Meets the NestJS CLI (≥ 20.11) and Prisma (^22.18, ^24.11 or ≥ 26) requirements |
| Framework | NestJS 12 (ESM), Express 5 adapter | Your choice. Modules and dependency injection; the Express adapter (the scaffold default) supports server-side views via `setViewEngine` |
| Language | TypeScript 6, strict mode | Scaffold default |
| Views | LiquidJS 10 | Actively maintained; layouts, blocks and isolated partials; logic-light templates; escapes all output when configured with `outputEscape: 'escape'`. Nunjucks was considered, but it has had no release since 2023. |
| Interactivity | Plain TypeScript islands bundled by Vite 8 | No SPA framework; each page downloads only what it uses; content stays crawlable |
| Styling | Tailwind CSS 4 (Vite plugin) and design tokens | Fast iteration; scans the server templates through `@source` |
| Validation | zod 4 for everything: environment, content files, and request input through Nest's built-in `StandardSchemaValidationPipe` | One validation library. No class-validator; no nestjs-zod, which doesn't support Nest 12 yet |
| Content | YAML and Markdown files, parsed with `yaml` and `markdown-it` (raw HTML disabled); pinyin pre-computed on the server with `pinyin-pro` | Content is versioned and reviewed like code; the pinyin dictionary never ships to the browser |
| Config and health | `@nestjs/config`, `@nestjs/terminus` | First-party |
| Logging | Nest's built-in `ConsoleLogger` with JSON output in production | No extra dependency until one is needed |
| Security | `helmet` (CSP); `@nestjs/throttler` from P2 | |
| Tests | Vitest and Supertest (scaffold default); Playwright for browser flows | |
| Lint and format | oxlint and Prettier (scaffold default) | Don't add ESLint alongside them |
| Database (P2) | PostgreSQL. The ORM is chosen at the start of Phase 2 (ADR-007): default Prisma pinned to its stable major (npm's `latest` tag currently points to an 8.0 release candidate); alternative Drizzle through `@nestjs/drizzle` (version 0.0.x today) | Only user and operational data lives in the database |
| Jobs and realtime (P2–P3) | `@nestjs/schedule` (link checks); `@nestjs/bullmq` and Redis (transcoding); `@nestjs/websockets` and Socket.IO (chat) | First-party integrations |
| Media | Phase 1: MP4 (H.264/AAC) from a local folder in development and object storage plus CDN in production. Phase 3: HLS with hls.js | Self-hosted demos are required for the A-B loop and script sync |
| Search (P3) | Meilisearch | Good Chinese tokenization |
| Deployment | Docker image, Caddy reverse proxy (automatic HTTPS) on one server; CDN for media | Simple to run and to roll back |

Newer first-party Nest packages (`@nestjs/i18n`, `@nestjs/storage`, `@nestjs/authentication`, `@nestjs/authorization`, all at 1.0.0) are evaluated at the start of the phase that needs them, before any third-party alternative.

### Key decisions (ADR-lite)

This table is the record for ADR-001 to ADR-006. New decisions, and later revisions of these, each get a file in `docs/adr/`, starting with ADR-007.

| ID | Decision | Rationale | Revisit when |
|---|---|---|---|
| ADR-001 | Server-rendered NestJS monolith with islands, rather than a NestJS API plus a separate SPA or Next.js app | SEO (Baidu's crawler renders JavaScript less reliably than Google's); one deployable; simplest for one developer; fast on mobile | The interactive surface outgrows islands, or a mini-program needs the API. Services are shared, so adding `/api/v1` needs no rewrite. |
| ADR-002 | Editorial content lives in `content/` as files; the database holds only user and operational data | Versioned and reviewable; no admin UI or database for the MVP; a rollback restores matching content | Non-developers need to edit lessons often |
| ADR-003 | Self-host our own demonstration videos; only link to or embed classic performances | The A-B loop and synced script need a `<video>` element we control; rights | n/a |
| ADR-004 | Live: calendar and partner-platform embeds first; our own streaming only after a compliance sign-off | Licensed platforms already handle streaming licenses, moderation and scale | Compliance and budget are in place |
| ADR-005 | zod is the only validation library | Avoids two parallel validation systems | n/a |
| ADR-006 | Learners' recordings stay in the browser (IndexedDB) and are uploaded only with explicit consent (P3) | Privacy; no early storage or moderation burden | Teacher feedback (P3) |
| ADR-007 | ORM: open, decided at Phase 2 kickoff | See the stack table | Phase 2 kickoff |

## 8. NestJS modules and folder layout

| Module | Responsibility | Phase |
|---|---|---|
| `ConfigModule` | Typed, zod-validated environment | P0 |
| `ContentModule` | Load, validate and index `content/`; reload on change in development; read-only queries | P0 |
| `HealthModule` | `/healthz` through terminus | P0 |
| `LearnModule` | Courses, lessons, watch guides | P1 |
| `PracticeModule` | Drill and trainer pages and their data | P1 |
| `ExploreModule` | History, performers, pieces, venues, glossary | P1 |
| `LinksModule` | Directory, platform registry (embed and link rules), link checker (P2) | P1 |
| `SearchModule` | In-memory search over the content index (P1), then Meilisearch (P3) | P1 |
| `SeoModule` | `sitemap.xml`, `robots.txt`, structured data helpers | P1 |
| `DatabaseModule` | ORM client provider and migrations | P2 |
| `AuthModule`, `UsersModule` | Sign-up and sign-in, sessions, roles (learner, teacher, editor, admin) | P2 |
| `ProgressModule` | Progress, practice logs, bookmarks | P2 |
| `EventsModule` | Shows, calendar, ICS feed | P2 |
| `AdminModule` | Admin pages for events, links, users and moderation; audit log | P2 |
| `MediaModule` | Media URLs, signed uploads, transcoding jobs | P2–P3 |
| `LiveModule` | Live rooms, chat and 弹幕 gateway, moderation | P3 |
| `FeedbackModule` | Recording submissions and teacher feedback | P3 |

Controllers stay thin. Page controllers and API controllers call the same services, and templates contain no business logic.

**Planned layout:**

```text
xiangsheng/
├── README.md
├── AGENTS.md, CLAUDE.md     # generated by the Nest scaffold, extended with project rules in P0
├── docs/
│   ├── PROJECT_OUTLINE.md   # this file
│   ├── WORKFLOW.md
│   └── adr/                 # one file per decision, from Phase 0
├── content/                 # editorial content, the source of truth (§9)
├── src/
│   ├── main.ts              # bootstrap: helmet, views, static assets
│   ├── app.module.ts
│   ├── config/
│   ├── common/              # filters, guards, pipes, view helpers
│   ├── content/
│   ├── learn/
│   ├── practice/
│   ├── explore/
│   ├── links/
│   ├── search/
│   ├── seo/
│   └── health/
├── views/                   # LiquidJS templates
│   ├── layouts/
│   ├── partials/
│   └── pages/
├── client/                  # browser TypeScript and CSS, built by Vite
│   ├── islands/             # lesson-player.ts, guankou-trainer.ts, ...
│   ├── lib/
│   └── styles/
├── public/                  # static files; Vite writes hashed bundles to public/assets
├── media/                   # local demo videos for development (git-ignored)
├── scripts/                 # content tools: validate, import-srt
├── test/                    # e2e (Vitest + Supertest) and browser (Playwright) tests
└── .env.example
```

## 9. Content model

Files under `content/` are the source of truth for editorial content. At startup (and on every change in development), `ContentModule` parses them, validates them against zod schemas, resolves cross-references, pre-computes pinyin, and builds an in-memory index. `npm run content:validate` runs the same checks in CI, so invalid content can't be deployed.

```text
content/
├── courses/<course>/course.yaml
├── courses/<course>/lessons/<nn>-<lesson>/lesson.md     # metadata and teaching notes
├── courses/<course>/lessons/<nn>-<lesson>/timing.yaml   # sections, beats, timed script
├── watch-guides/<guide>.md
├── pieces/<piece>.yaml
├── performers/<performer>.md
├── venues/<venue>.yaml
├── history/timeline.yaml
├── glossary/terms.yaml
└── links/<group>.yaml
```

**Example `lesson.md`:**

```markdown
---
title: 报菜名（一）：气口与节奏
title_en: "Reciting Dish Names (1): Breath and Rhythm"
skill: shuo              # shuo | xue | dou | chang | pengdou | repertoire | stage
level: 2                 # 0–4
duration_min: 12
video: lessons/shuo-basics/baocaiming-01.mp4    # media key, resolved against MEDIA_BASE_URL
poster: lessons/shuo-basics/baocaiming-01.jpg
performers: [demo-teacher-a]                     # slugs in content/performers
rights:
  script: traditional    # traditional | original | licensed
  video: original        # original | licensed
  permission: PERM-0001  # ID in the private rights register (kept outside this repo)
---

## 本课目标
...
```

**Example `timing.yaml`:**

```yaml
duration: 312.4
sections:
  - { start: 0,    label: 垫话 }
  - { start: 41.5, label: 正活 }
beats:
  - { at: 47.8,  kind: breath, note: 句尾偷气，不要停顿 }
  - { at: 290.0, kind: baofu,  note: 停半拍再抖 }
lines:
  - { start: 41.5, end: 45.0, role: 甲, text: 蒸羊羔、蒸熊掌、蒸鹿尾儿 }
  - { start: 45.0, end: 48.2, role: 甲, text: 烧花鸭、烧雏鸡、烧子鹅 }
  - { start: 70.3, end: 71.6, role: 乙, text: 您先喘口气儿。 }
```

Beat kinds: `breath` (气口), `baofu` (包袱 setup or payoff), `rhythm` (change of 尺寸), `gesture` (movement), `dialect` (Tianjin pronunciation or word), `note`.

**Validation rules** (enforced by `content:validate` and at startup):

- Slugs are unique, ASCII and kebab-case; every reference (performer, piece, course) resolves.
- Every lesson, watch guide and piece has a complete `rights` block. Anything missing fails the build.
- Timing: `start < end`, lines sorted, nothing beyond `duration`; roles are 甲, 乙, 丙 and so on (solo pieces use 甲 only).
- Links: the platform must be in the provider registry (§13), and each link has a `checked_at` date.
- Files are UTF-8 without a BOM (Git normalizes line endings to LF).

**Other content types:**

| Type | Key fields |
|---|---|
| Course | slug, title, title_en, skill, level, summary, ordered lessons, prerequisites |
| Watch guide | title, source link (platform and URL), our commentary with timestamped deep links (`?t=` seconds), rights |
| Piece (段子) | title, type (贯口活, 柳活, 腿子活, 子母哏, 一头沉, 单口), form (单口, 对口, 群口), origin (traditional or attributed author), related lessons and links, rights note |
| Performer | name, years, style, lineage, signature pieces, sources (required), image and its license, links |
| Venue | name, district, address, map link, website or official account, notes, last verified |
| Glossary term | term, pinyin, plain-language definition (zh, en), example, related lessons, audio (P2) |
| Link | title, platform, URL, type (video, audio, live, account, article), performers, pieces, language, embeddable, checked_at |
| Timeline entry | date, title, description, sources |

**Media is never committed.** Videos, posters and captions are referenced by key and resolved against `MEDIA_BASE_URL`: a git-ignored `media/` folder in development, object storage plus CDN in production. WebVTT captions are generated from `timing.yaml`.

## 10. Data model (Phase 2 and later)

Editorial content stays in files. Tables refer to it by slug, and services check that a slug exists in the content index before writing it.

| Entity | Key fields | Phase |
|---|---|---|
| User | id, email, password hash (argon2id), display name, role, locale, created at | P2 |
| Session | id, user, expires at (server-side session store) | P2 |
| LessonProgress | user, lesson slug, status, last position (seconds), completed at | P2 |
| PracticeLog | user, tool, item slug, duration, metrics (JSON: characters per minute, accuracy) | P2 |
| Bookmark | user, target type, target slug | P2 |
| Event | id, title, venue slug, start and end, performers, ticket URL, live URL, status, source, verified at | P2 |
| LinkCheck | link URL, checked at, HTTP status, ok | P2 |
| AuditLog | actor, action, target, time | P2 |
| LiveRoom | id, title, status, provider (embed or self-hosted), schedule, stream key (secret, encrypted) | P3 |
| ChatMessage | room, user, body, time, moderation status | P3 |
| Submission | user, lesson slug, media key, consent time, status | P3 |
| Feedback | submission, teacher, comments with timestamps | P3 |

## 11. Demo player and practice tools

The demonstration player is the core of the product. Build it first, and build it best.

**Demo player** (the lesson island)

- Controls: play and pause, back and forward 5 seconds, speed 0.5 / 0.75 / 0.9 / 1.0 / 1.25×, A-B loop (from two markers or a selected line), fullscreen.
- The progress bar shows section chips (垫话, 瓢把儿, 正活, 底) and beat markers colored by kind.
- Synced script: the current line is highlighted; clicking a line seeks to it; 甲 and 乙 are shown with text labels as well as colors; toggles for pinyin, dialect notes and annotations.
- Shadowing mode: pause after each line (or after each line of the role being practiced) for about 1.2 times the line's length, then continue.
- Keyboard: Space, ← and →, `[` and `]` for speed, `L` for loop. On phones the video sticks to the top and the script scrolls below it.
- Captions: WebVTT generated from `timing.yaml`; an English track is optional.

**贯口 trainer**

- The text is split into phrases at 、，。, with breath marks taken from the demo's `breath` beats.
- Stages: read, hide 30%, hide 60%, first-character hints, full recall (self-checked), speed run.
- Speed run: a timer and characters per minute, compared with the demo's pace (computed from `timing.yaml`).

**绕口令 drills:** a graded set with three targets per item (slow and clear, natural, fast) and a timer.

**Partner trainer (P2):** choose 甲 or 乙. The app plays the other role's lines straight from the demo video's time ranges (no extra audio files) and pauses for yours, with your line hidden, hinted or shown.

**Recorder (P2):** MediaRecorder; record a line or a segment; alternate playback between the demo and your take; stored in IndexedDB; nothing leaves the device unless you submit it (P3). Microphone support is feature-detected because in-app browsers vary.

**太平歌词 rhythm trainer (P2):** a metronome with a configurable 板眼 pattern and a 玉子 click; lyrics with beat marks.

**包袱 workshop (P2):** a guided worksheet (premise, setup lines 铺平垫稳, three turns 三翻, payoff 抖, review checklist), saved in the browser and synced to an account if the learner has one.

## 12. Live performances

Three stages. Each is useful on its own.

| Stage | What | Phase | Notes |
|---|---|---|---|
| A. Find a show | Calendar of shows at Tianjin teahouses and theaters: venue, troupe, performers, time, official ticket or booking link, "last verified" date. Filters (this weekend, by venue), "add to calendar", an ICS feed, schema.org `Event` data. | P2 | Entered by admins through a form or CSV import. Confirm details with venues; never resell tickets. |
| B. Watch live elsewhere | "Live now" and "coming up" cards for the official live rooms of troupes and teahouses on partner platforms: embedded where the platform offers an official embed, otherwise linked. | P2 | Schedules entered by hand; no scraping of live status. |
| C. Live on our site | OBS sends RTMP or SRT to a cloud live-streaming service (transcoding, CDN, recording); playback is HLS with hls.js. Nest issues signed playback URLs and stream keys. A Socket.IO gateway carries chat and 弹幕 with rate limits, keyword filtering, mute and ban, and slow mode. Replays go to on-demand video. Optional small-group interactive classes through a third-party real-time video service. | P3 | Starts only after the compliance check in §15. |

## 13. External platforms

- Directory data lives in `content/links/*.yaml`, curated and versioned.
- A **platform registry** is the single source of truth for each platform: how to recognize its URLs, whether and how to build an official embed, and which origins the Content-Security-Policy `frame-src` allows. Nothing else hard-codes platform rules.
- Embeds use official players only. Phase 1: Bilibili (`player.bilibili.com`) and YouTube (`youtube-nocookie.com`). YouTube isn't reachable from mainland China, so a plain link is always shown as well. Other platforms appear as link cards until their official embed options and terms are confirmed.
- Link cards use our own text and, at most, our own thumbnail. Never hotlink images; many platforms block it.
- Watch guides deep-link to a timestamp (`?t=` seconds) on the official upload.
- Phase 2: a weekly job checks every link (HEAD, then GET), records the result and lists failures on an admin page. Links are never removed automatically.

**Candidate platforms** (confirm each one's embed support and terms before relying on it): Bilibili, Douyin, Kuaishou, Xigua Video, Ximalaya (audio), Tencent Video, iQIYI, Youku, CCTV (央视网), WeChat Channels (link only; opens in WeChat), YouTube, and the official accounts of troupes and teahouses.

**Rules:** official sources first; credit performers and sources; no download links; no re-hosting; no scraping.

## 14. Non-functional requirements

**Performance (mobile first)**

- LCP under 2.5 s on a mid-range Android phone over 4G. JavaScript budget: 50 KB gzipped on content pages, 150 KB on the lesson page (excluding video).
- System font stack for Chinese body text (PingFang SC, Microsoft YaHei, Noto Sans CJK) and at most one subset webfont for headings. Self-host every asset: Google Fonts and some public CDNs are blocked or unreliable in mainland China.
- Video: `preload="metadata"`, poster images, faststart MP4, CDN in production.

**Compatibility:** iOS Safari, Android Chrome, desktop Chrome, Edge and Safari, and WeChat's in-app browser on iOS and Android, where inline playback, microphone access and autoplay behave differently.

**Accessibility:** captions on every demo (they also help learners); a keyboard-operable player; WCAG 2.2 AA contrast; roles identified by text, not color alone; `prefers-reduced-motion` respected, including for 弹幕.

**Internationalization:** zh-CN by default; English UI in Phase 2 under `/en/...` routes; UI strings in locale files, never hard-coded in islands; optional `*_en` fields in content.

**SEO:** fully server-rendered HTML; a unique title and description per page; canonical URLs; `sitemap.xml` generated from the content index; structured data (`Course`, `VideoObject`, `Event`, `BreadcrumbList`); Open Graph tags; sitemaps submitted to Baidu and Bing webmaster tools.

**Security:** helmet with a strict CSP (self, the media CDN, allowlisted `frame-src`); Markdown rendered with raw HTML disabled; all input validated with zod; rate limiting; CSRF protection and secure, httpOnly, SameSite session cookies (P2); argon2id password hashing (P2); presigned uploads checked for type and size (P3); role guards and an audit log for admin actions; secrets only in environment variables; dependency audit in CI.

**Privacy:** collect the minimum; publish a privacy notice; require explicit consent before any recording leaves the device; support data export and deletion (P2); use privacy-friendly, self-hosted analytics (for example Umami) without personal data.

**Operations:** JSON logs with request IDs; `/healthz`; error tracking through a service reachable from the hosting region; an uptime monitor; nightly database backups with a tested restore (P2).

## 15. Rights and compliance

This section flags risks; it is not legal advice. Confirm with a qualified advisor before Phase 2 (accounts) and Phase 3 (live streaming and uploads).

- **Recordings** of performances, classic or modern, are protected. Embed them through official players or link out; never download, clip or re-host without a license.
- **Scripts:** traditional pieces (传统段子) can generally be taught, but specific published versions, and transcriptions of particular performances, may be protected. Modern pieces need the rights holder's permission. Prefer scripts our teachers provide under agreement, or traditional texts from sources we can cite.
- **Demonstrations** are recorded with performers or teachers under a written agreement covering scope, duration, credit and withdrawal. Each agreement gets an ID in a private rights register kept outside the repository. Content files reference that ID, and the validator rejects content without one.
- **Facts:** performer and history pages cite their sources; images are used only with a license.
- **Takedown:** a rights and takedown page with a contact address; act on valid notices promptly.
- **Mainland China hosting:** ICP filing (ICP备案) must be completed before the domain points at a mainland server, plus the public-security filing (公安备案) for the website. Accounts that can post content bring real-name verification duties. Publicly streaming audiovisual programs or online performances may require licenses such as 《信息网络传播视听节目许可证》 or 《网络文化经营许可证》. The Personal Information Protection Law (PIPL) applies to learner data. This is why Phase 1 has no accounts and Phase 2 relies on licensed partner platforms for live video.
- **Licenses** for our code and original content are open decisions (§19).

## 16. Roadmap

Sizes assume one developer working with AI assistance. Re-estimate after Phase 0.

| Phase | Goal | Rough size |
|---|---|---|
| P0 Foundations | Running skeleton and one lesson end to end | About 1 week |
| P1 MVP: Learn and Explore | Public launch with two courses | 4–6 weeks, plus content production |
| P2 Practice and Find a Show | Accounts, more practice tools, performance calendar | 6–8 weeks |
| P3 Live and Mentor | Own live streaming, teacher feedback | 8–12 weeks, after compliance sign-off |
| P4 Growth | Backlog | n/a |

### Phase 0: Foundations

**Deliverables**

- A Git repository and the NestJS 12 scaffold (ESM, Vitest, oxlint, Prettier), merged in without overwriting these docs. Steps: [WORKFLOW.md §3](WORKFLOW.md#3-phase-0-bootstrap).
- Typed config, helmet, a LiquidJS layout and partials, static assets, and the Vite and Tailwind build for `client/`.
- `ContentModule` with zod schemas, `content:validate`, and one sample lesson with timing.
- **The vertical slice:** that lesson renders with a working demo player (speed, A-B loop, synced script).
- `/healthz`, JSON logging, CI (lint, typecheck, test, content validation, build), and project rules appended to the scaffold's `AGENTS.md`.

**Exit criteria:** `npm run dev` serves the home page and the sample lesson; lint, typecheck, tests, content validation and build pass locally and in CI.

### Phase 1: MVP, Learn and Explore

**Deliverables:** every P1 row in §4. Content targets, to be adjusted to what can actually be produced: courses 1 and 2 (12 lessons), 2 watch guides, 50 glossary terms, 8 performer profiles, a history timeline, 6 venues, 30 curated links. Staging and production deployments, analytics, a privacy notice, and the rights page.

**Exit criteria:** all content passes validation, including rights; Lighthouse mobile scores of at least 90 for performance and accessibility on the home and lesson pages; the manual test matrix (§14) passes; a crosstalk teacher has reviewed every lesson.

### Phase 2: Practice and Find a Show

**Deliverables:** PostgreSQL and the ORM (ADR-007); accounts, sessions and roles; synced progress and bookmarks; the recorder, partner trainer, 太平歌词 trainer and 包袱 workshop; the calendar with ICS and structured data; "live now" cards; admin pages and the audit log; the link checker; English UI; data export and deletion; content for tracks 2–5.

**Exit criteria:** e2e tests for sign-up, progress and events; backup and restore tested; compliance review for accounts complete.

### Phase 3: Live and Mentor

**Deliverables:** compliance sign-off; live-streaming integration; the chat and 弹幕 gateway with moderation; replays; submissions and teacher feedback; Meilisearch; an HLS pipeline (BullMQ and ffmpeg, or the cloud provider's on-demand video service); a better timing tool.

**Exit criteria:** a load test (for example 500 concurrent viewers and 50 chat messages per second); moderation and incident runbooks.

### Phase 4: Growth (backlog)

WeChat sign-in and share cards; a WeChat mini-program on `/api/v1`; full English courses; community Q&A; speech-recognition-assisted timing; offline lessons (PWA).

### Milestones

| Milestone | Meaning | Phase |
|---|---|---|
| M0 | Scaffold running | P0 |
| M1 | First lesson end to end (the vertical slice) | P0 |
| M2 | MVP content complete | P1 |
| M3 | Public launch | P1 |
| M4 | Accounts and calendar live | P2 |
| M5 | First live class on the site | P3 |

## 17. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| No teacher or performer to record demonstrations | The core feature can't exist | Recruit early (university crosstalk clubs, amateur troupes, teahouse performers); until then, ship watch guides and drills |
| Copyright of recordings and scripts | Takedowns, legal exposure | Embed and link only; written agreements; rights block enforced by the validator |
| Inaccurate or disrespectful content | Lost credibility with the crosstalk community | Teacher review gate; cited sources; a correction channel |
| Slow demo production (filming, editing, timing) | Content bottleneck | Short lessons; batch filming days; SRT-based timing import; timing tool in P2 |
| Regulation (ICP filing, real-name rules, streaming licenses) | Launch or features blocked | Phase gating; partner platforms for live video; start the ICP filing early |
| Scope creep (social features and live streaming too early) | The MVP never ships | The MVP boundary (§3) and phase exit criteria |
| In-app browser quirks (microphone, autoplay) | Practice tools break inside WeChat | Feature detection, fallbacks, the test matrix |
| Platform embed changes | Broken embeds | Platform registry, link checker, link-card fallback |
| AI-assisted code drift | Duplicate code and regressions | WORKFLOW rules, small changes, tests, ADRs, diff review |
| Media bandwidth costs | Running costs | CDN, efficient encoding, lazy loading, an HLS bitrate ladder later |

## 18. Success metrics

Measured in aggregate only.

- **Learning:** lesson completion rate; share of learners who finish course 1; practice sessions per active learner per week.
- **Content:** published lessons with demo and timing; teacher-review pass rate.
- **Connection:** outbound clicks to platforms and ticket links; calendar adds (P2).
- **Quality:** Core Web Vitals, error rate, broken-link count.

## 19. Open decisions

| # | Decision | Recommended default |
|---|---|---|
| D1 | Hosting region: mainland China (ICP filing required; fast domestic access) or Hong Kong/overseas (no ICP; slower from the mainland) | Mainland China if most learners are there. Start the ICP filing as soon as the domain is registered; it takes weeks. |
| D2 | Who records the demonstrations? | Secure one teacher or performer pair before Phase 1 content work |
| D3 | Frontend approach (ADR-001) | Server-rendered pages with islands |
| D4 | Languages | zh-CN first; English UI in Phase 2 |
| D5 | Name and brand | Working title 津门相声学堂; check name and domain availability |
| D6 | Licenses for code and original content | Code: MIT or proprietary. Original lessons: all rights reserved, or CC BY-NC |
| D7 | Repository host and CI | GitHub with GitHub Actions, or Gitee with Gitee Go if GitHub access is unreliable |
| D8 | Phase 2 sign-in method | Email and password first; phone/SMS needs an SMS provider and an approved signature |
| D9 | ORM (ADR-007) | Decide at Phase 2 kickoff |

## 20. Glossary of terms used here

| Term | Pinyin | Meaning |
|---|---|---|
| 相声 | xiàngsheng | Crosstalk, a traditional Chinese comic performing art |
| 说学逗唱 | shuō xué dòu chàng | The four basic skills: speaking, imitating, joking, singing |
| 单口 / 对口 / 群口 | dānkǒu / duìkǒu / qúnkǒu | Solo / duo / group crosstalk |
| 逗哏 / 捧哏 | dòugén / pěnggén | Lead comic / supporting partner (甲 / 乙 in scripts) |
| 包袱 | bāofu | A gag. 系包袱 sets it up; 抖包袱 delivers it |
| 铺平垫稳 | pū píng diàn wěn | Laying the setup carefully before the payoff |
| 三翻四抖 | sān fān sì dǒu | Build three times, pay off on the fourth |
| 贯口 | guànkǒu | Rapid, unbroken recitation of a long passage |
| 气口 | qìkǒu | Breathing points |
| 尺寸 | chǐcun | Pace and timing |
| 垫话 / 瓢把儿 / 正活 / 底 | diànhuà / piáobàr / zhènghuó / dǐ | Warm-up / transition / main body / closing punchline |
| 定场诗 | dìngchǎngshī | Opening verse of a solo piece |
| 现挂 | xiànguà | An ad-lib about the moment |
| 砸挂 | záguà | Teasing a partner or colleague for laughs |
| 贯口活 / 柳活 / 腿子活 | guànkǒu huó / liǔhuó / tuǐzi huó | Pieces built on recitation / on singing / on acting out roles |
| 子母哏 / 一头沉 | zǐmǔgén / yītóuchén | Evenly matched argument pieces / pieces carried mainly by the 逗哏 |
| 太平歌词 | tàipíng gēcí | Traditional songs sung by crosstalk performers, accompanied by 玉子, a pair of small clappers |
| 板眼 | bǎnyǎn | Strong and weak beats (meter) in Chinese music |
| 大褂 / 醒木 | dàguà / xǐngmù | Performer's long gown / wooden block used by solo performers |
| 师承 | shīchéng | Master–apprentice lineage |
| 弹幕 | dànmù | Viewer comments that scroll across a video |
