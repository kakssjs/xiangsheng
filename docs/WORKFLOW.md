# Development Workflow

> **Status:** Draft v0.1 · 2026-12-04. Commands marked *(after P0)* work once Phase 0 has scaffolded the app.
> Companion docs: [README](../README.md) · [Project outline](PROJECT_OUTLINE.md)

## Contents

1. [Principles](#1-principles)
2. [Environment setup on Windows](#2-environment-setup-on-windows)
3. [Phase 0 bootstrap](#3-phase-0-bootstrap)
4. [Everyday commands](#4-everyday-commands)
5. [Conventions](#5-conventions)
6. [Task workflow](#6-task-workflow)
7. [Working with AI assistants](#7-working-with-ai-assistants)
8. [Git workflow](#8-git-workflow)
9. [Content production workflow](#9-content-production-workflow)
10. [Testing strategy](#10-testing-strategy)
11. [Definition of done](#11-definition-of-done)
12. [CI and releases](#12-ci-and-releases)
13. [Environments and configuration](#13-environments-and-configuration)

---

## 1. Principles

- **Build on what exists.** Extend existing modules, templates and helpers; don't create parallel versions.
- **Make the smallest change that solves the problem.** No drive-by refactors, and no whole-file rewrites for local changes.
- **Fix root causes, not symptoms.**
- **One way to do each thing:** one validation library (zod), one template engine (LiquidJS), one styling approach (Tailwind with design tokens), one unit/e2e test runner (Vitest), plus Playwright for browser tests.
- **Verify before calling something done**, and report what was actually checked.
- **Rights first.** No content is merged without its rights information.

## 2. Environment setup on Windows

| Tool | Version | Check |
|---|---|---|
| Node.js | 24 LTS (this machine: 24.15.0) | `node -v` |
| npm | Bundled with Node (this machine: 11.12.1) | `npm -v` |
| Git | Any recent version (this machine: 2.53) | `git --version` |
| Editor | VS Code with the oxc (oxlint), Prettier, Tailwind CSS IntelliSense, YAML and Liquid extensions | n/a |

**Optional:** ffmpeg (media preparation, §9); Subtitle Edit or Aegisub (script timing, §9); Docker Desktop for PostgreSQL and Redis from Phase 2 (not needed in Phases 0–1).

**Windows notes**

- **Encoding:** all text files are UTF-8 without a BOM. Windows PowerShell 5.1's `Set-Content` and `Out-File` write ANSI or UTF-8 *with* a BOM, so create and edit content files in VS Code rather than with shell redirection. The content validator rejects BOMs.
- **Line endings:** LF everywhere. Set `git config core.autocrlf false` in this repository; `.gitattributes` and `.editorconfig` enforce it.
- **Non-ASCII path:** the project lives under `D:\cladue文件夹\`. If a tool fails with path errors, move the project to an ASCII-only path such as `D:\dev\xiangsheng`.
- **npm in mainland China (optional):** if installs are slow, switch to the mirror and back when needed:

```powershell
npm config set registry https://registry.npmmirror.com
```

```powershell
npm config set registry https://registry.npmjs.org
```

## 3. Phase 0 bootstrap

`nest new` generates its own `README.md`, `AGENTS.md` and `CLAUDE.md`. To keep this repository's README, scaffold into a temporary folder and copy everything except the scaffold's README. Run these from the project folder in PowerShell.

**1. Put the planning docs under version control first.**

```powershell
git init -b main
git config core.autocrlf false
git add README.md docs
git commit -m "docs: add project outline, workflow and README"
```

**2. Scaffold NestJS 12 (ESM with Vitest) in a temporary folder, without installing.** The CLI only writes below the folder it runs in, so it runs from `%TEMP%`. `--skills claude` makes the generated `AGENTS.md` mention the NestJS agent skills, which are installed in step 5.

```powershell
Push-Location $env:TEMP; npx @nestjs/cli@latest new xiangsheng --directory xiangsheng-scaffold --type esm --package-manager npm --skip-git --skip-install --no-observe --skills claude --no-interactive; Pop-Location
```

**3. Drop the scaffold's README, copy the rest in, and remove the temporary folder.** Robocopy exit codes 0–7 mean success.

```powershell
Remove-Item "$env:TEMP\xiangsheng-scaffold\README.md"
robocopy "$env:TEMP\xiangsheng-scaffold" . /E
Remove-Item -Recurse -Force "$env:TEMP\xiangsheng-scaffold"
```

**4. Make sure `.gitignore` contains at least the following** (Git setup was skipped, so check that it exists):

```gitignore
node_modules/
dist/
coverage/
.env
.env.*
!.env.example
media/
public/assets/
playwright-report/
test-results/
```

**5. Install, add the NestJS agent skills (under `.claude/skills`; they need the installed packages), check that the sample app runs, then commit.** The sample route at http://localhost:3000 returns "Hello World!".

```powershell
npm install
npx @nestjs/skills@latest add --agent claude
npm run lint
npm test
npm run start:dev
```

```powershell
git add .
git commit -m "chore: scaffold NestJS 12 app"
```

**Then finish Phase 0** (outline §16), in this order:

- [x] Append project rules to the generated `AGENTS.md`: links to these docs and the key conventions from §5. The generated `CLAUDE.md` already imports it (`@AGENTS.md`).
- [ ] The generated `AGENTS.md` also describes NestJS Observe, an optional hosted telemetry service. Nothing is sent unless you link it; keep or delete that section (for now `AGENTS.md` says it is an option, not a decision).
- [x] Add `.editorconfig` and `.env.example`.
- [x] Config module with a zod-validated environment.
- [x] Views: LiquidJS engine, base layout, header and footer partials, 404 and 500 pages.
- [x] Client build: Vite and Tailwind; `client/main.ts` mounts islands; a manifest-based asset helper for templates.
- [x] `ContentModule`, its schemas and `content:validate`, plus one sample lesson with `timing.yaml`. Its placeholder video is git-ignored: create it with `npm run media:sample` (needs ffmpeg).
- [x] The lesson page with the demo player island (speed, skips, single-line and A-B loops, shadowing, keyboard shortcuts, a timeline with sections and beats, WebVTT captions, and a script that follows the video). This is the vertical slice.
- [x] `/healthz`, JSON logging in production, helmet with a CSP.
- [x] CI workflow (§12): `.github/workflows/ci.yml` runs `npm run check`.
- [x] ADRs: ADR-001 to ADR-006 stay in the outline's table; new decisions and revisions get their own file in `docs/adr/`, starting with ADR-007.

## 4. Everyday commands

*(after P0)* Scaffold scripts, plus project scripts added during Phase 0:

| Command | What it does | Source |
|---|---|---|
| `npm run dev` | Nest in watch mode and the Vite build in watch mode | Added in P0 |
| `npm run start:dev` | Nest server only, in watch mode | Scaffold |
| `npm run build` | Build the client (Vite) and the server (Nest) | Scaffold, extended in P0 |
| `npm run start:prod` | Run the built app | Scaffold |
| `npm run lint` | oxlint (type-aware) | Scaffold |
| `npm run format` | Prettier | Scaffold |
| `npm run typecheck` | `tsc --noEmit` | Added in P0 |
| `npm test` | Vitest unit tests | Scaffold |
| `npm run test:e2e` | Vitest and Supertest against the running app | Scaffold |
| `npm run check` | Everything CI runs: lint, typecheck, unit tests, content validation, build, e2e | Added in P0 |
| `npm run test:browser` | Playwright browser tests: the demo player's behaviour in a real browser, the lesson page at 360, 768 and 1280 px, and an axe accessibility scan. Starts the built app itself on port 3100. Needs `npm run media:sample` once and a fresh `npm run build` first (it runs `node dist/main`) | Added in P0 |
| `npm run test:browser:ui` | The same tests in Playwright's interactive window | Added in P0 |
| `npm run content:validate` | Validate every file under `content/` (runs directly with tsx, so it's safe while the dev server runs) | Added in P0 |
| `npm run media:sample` | Create the sample lesson's placeholder video and poster in `media/` (needs ffmpeg) | Added in P0 |
| `npm run content:import-srt -- <file.srt> <timing.yaml>` | Turn a subtitle file whose lines start with `甲：` or `乙：` into `timing.yaml` lines | Added in P1 |
| `npm run db:migrate`, `npm run db:seed` | Database migrations and seed data | Added in P2 |

The app runs at http://localhost:3000 (the scaffold's default `PORT`).

## 5. Conventions

**Code**

- ESM: relative imports end in `.js`; use `import.meta.dirname` instead of `__dirname`.
- File names are kebab-case (`lesson-player.ts`, `lesson.controller.ts`); classes are PascalCase; one module per feature folder (outline §8).
- Controllers stay thin and logic lives in services. Page controllers and API controllers share the same services.
- Configuration comes only from the typed config service. Don't read `process.env` anywhere else.
- Validation uses zod schemas with `StandardSchemaValidationPipe`. Don't add class-validator.
- Errors are Nest HTTP exceptions: rendered error pages for HTML routes, JSON for `/api`.
- Logging goes through Nest's `Logger`; no `console.log` in committed code.
- Before adding a dependency, check `package.json` and Nest's first-party packages, and record the reason in the commit or PR.

**Templates (LiquidJS)**

- Pages extend layouts and include partials; partials take explicit parameters (`{% render %}`).
- Output is escaped by default. Use `| raw` only for HTML the server generates itself: rendered Markdown (raw HTML disabled) and asset tags.
- No business logic in templates: controllers pass ready-to-render view models.

**Client islands**

- One entry per island in `client/islands/`, mounted on `[data-island="name"]` and loaded with a dynamic `import()` so each page downloads only what it uses.
- Islands enhance server-rendered markup and read their data from it (`data-*` attributes), from a `<script type="application/json">` block for data that isn't displayed, or from `/api/v1` (P2 onward). No global state library.
- Helpers shared by server and browser live in `src/common/`. Browser code may import them; server code never imports from `client/`.
- UI strings come from the page rather than being hard-coded, so the English UI needs no code changes.

**Styling**

- Tailwind utilities plus design tokens in `client/styles/tokens.css` (ink, paper, vermilion and tea colors; spacing; type scale). No second CSS framework and no inline styles.
- Mobile first: check widths of 360, 768 and 1280 px.

**Content**

- Slugs are ASCII pinyin in kebab-case without tone marks (`baocaiming`, `ma-sanli`).
- Every lesson, watch guide and piece has a `rights` block; every fact on history and performer pages has a source.
- Media is never committed; reference it by key.

## 6. Task workflow

Every task (feature, fix or content) follows the same loop:

1. **Inspect:** read the relevant outline section and ADRs; run `git status` to see uncommitted work; find the existing code for the feature by route, module or island name. Fix or extend it before adding anything new.
2. **Define:** write down the goal, the files you expect to touch, and how you will verify the result. For a decision with lasting impact, add or update an ADR.
3. **Implement:** the smallest change, one concern per commit.
4. **Review the diff** (`git diff`): no unrelated files, no rewritten files for local changes, no duplicate logic, no unused imports or dependencies, no `console.log`, no secrets.
5. **Verify:** run the checks that match the change (§10). If the UI changed, check it at mobile width.
6. **Deliver:** commit with a clear message, and note anything unverified or left over.

## 7. Working with AI assistants

This project is built with heavy AI assistance ("vibe coding"). These rules keep the codebase coherent:

- **One task per session or prompt**, scoped to one outline item.
- **Give context and boundaries.** For example:

```text
Context: Phase 1 · Outline §11 "Demo player" · A-B loop.
Existing code: client/islands/lesson-player.ts, views/pages/lesson.liquid
Goal: let the learner set A and B from two script lines and loop between them.
Constraints: no new dependencies; keep the existing keyboard shortcuts; follow AGENTS.md.
Done when: unit tests for the loop logic pass and the loop works at 390 px width.
```

- **Ask for a plan first** for anything that touches more than a couple of files, and approve it before any code is written.
- **Review every diff.** Reject whole-file rewrites for local changes, new dependencies without a reason, and second implementations of things that already exist.
- **Run the checks** yourself, or have the assistant run them and show the output. "It should work" is not verification.
- **Keep `AGENTS.md` current.** When an assistant repeats a mistake, add a one-line rule. The scaffold's `CLAUDE.md` imports `AGENTS.md`, so Claude Code and other agents read the same rules.
- **NestJS 12 is newer than most models' training data.** Point assistants to https://docs.nestjs.com/llms.txt (also referenced in the scaffold's `AGENTS.md`) and to the NestJS agent skills installed during the bootstrap.
- **Never paste secrets** (keys, passwords, `.env` contents) into prompts.

## 8. Git workflow

- `main` is always deployable. Work on short-lived branches: `feat/…`, `fix/…`, `content/…`, `docs/…`, `chore/…`.
- Use Conventional Commits: `feat(learn): add A-B loop to demo player`, `content(shuo-basics): add lesson 03 timing`, `fix(links): handle Bilibili short URLs`.
- Merge through a pull request even when working alone: it's where you review the full diff and where CI runs. Content PRs include the rights checklist (§9).
- Tag a release at each milestone (`v0.1.0` for M1, and so on) with short release notes.
- Never commit `.env`, media files, or the rights register.

## 9. Content production workflow

```mermaid
flowchart LR
  A["Plan the lesson"] --> B["Rights check"]
  B --> C["Record the demo"]
  C --> D["Edit and encode MP4"]
  D --> E["Time the script: SRT to timing.yaml"]
  E --> F["Write lesson.md"]
  F --> G["npm run content:validate"]
  G --> H["Preview locally"]
  H --> I["Teacher review"]
  I --> J["PR, merge, deploy"]
```

1. **Plan:** one skill per lesson, 3–8 minutes of demonstration; list the beats to annotate.
2. **Rights:** confirm the script source (traditional, original or licensed) and get the performer agreement ID from the rights register.
3. **Record:** two angles (a wide two-shot for the 甲/乙 interplay and a medium shot of the demonstrating performer); a lavalier microphone for each performer; a quiet room; 1080p; one clap at the start to sync audio. Record each key segment twice: slowly with exaggerated technique, then at performance speed.
4. **Encode for the web** (video, then a poster frame):

```powershell
ffmpeg -i input.mov -c:v libx264 -preset slow -crf 22 -vf "scale=-2:1080" -c:a aac -b:a 128k -movflags +faststart lesson.mp4
```

```powershell
ffmpeg -ss 00:00:05 -i lesson.mp4 -frames:v 1 -q:v 2 lesson.jpg
```

5. **Time the script:** in Subtitle Edit or Aegisub, type each line with a `甲：` or `乙：` prefix, time it, export SRT, then run `npm run content:import-srt` to produce the `timing.yaml` lines. Add sections and beats by hand.
6. **Write `lesson.md`** following the lesson template: goal, watch, break down, try, check, go further.
7. **Validate and preview:** run `npm run content:validate`, then open the lesson locally and play through every section.
8. **Teacher review:** accuracy of technique and terms, dialect notes, tone and etiquette.
9. **Merge** through a PR with this checklist:

- [ ] Script source recorded (traditional, original, or licensed with a permission ID)
- [ ] Performer agreement ID present; no third-party music
- [ ] External links point to official sources; facts cite their sources
- [ ] `content:validate` passes; played through on a phone
- [ ] Teacher review done (who and when goes in the PR, not in the repository)

## 10. Testing strategy

| Level | Tool | Covers |
|---|---|---|
| Unit | Vitest | Services, content schemas, platform registry (URL to embed), timing math (A-B loop, shadowing pauses), 贯口 trainer logic (phrases, hiding, characters per minute), SRT import |
| Content | `content:validate` | Schemas, unique slugs, references, timing order, rights, platform allowlist, encoding |
| E2E | Vitest and Supertest | Every route returns 200 with its key content; 404s; sitemap; from P2, sign-up, progress and events |
| Browser | Playwright | Demo player (speed, loop, click to seek) and trainers at mobile width; accessibility scan with `@axe-core/playwright` |
| Performance | Lighthouse | Budgets from outline §14 on the home and lesson pages |
| Manual | Test matrix | iOS Safari, Android Chrome, WeChat's in-app browser (iOS and Android), desktop Chrome and Edge; throttled 4G |

A bug fix starts with a failing test when practical. Never delete or skip a test to get a green build.

**Browser tests with video.** The player's tests play the sample video, which behaves differently from ordinary pages:

- `playFrom()` in `test/browser/lesson-player.browser-spec.ts` returns only once the clock has really moved. `paused` turns false the moment play is requested, while the video may still be loading; seeking again in that window stalls playback under load.
- Assert what an action does (the video moved by about five seconds; the playhead matches the video's position), not where the video ends up. The video keeps playing while a click travels.
- A test that must hold the video request back is annotated `navigates-itself` and opens the page itself, so its route is in place before the page asks for the video.
- When one fails, the report ends with the video's event timeline (`play`, `seeking`, `waiting`, `playing`, `pause` with `readyState`). Read it before changing anything: it tells a pause from a stall from missing data.

## 11. Definition of done

A change is done when:

- [ ] It meets its acceptance criteria (outline item or issue).
- [ ] Lint, typecheck, unit and e2e tests, and content validation pass; new behavior has tests.
- [ ] UI changes were checked at mobile width with no console errors.
- [ ] UI strings are externalized and accessibility basics hold (labels, keyboard, contrast).
- [ ] The diff was reviewed: no unrelated changes, duplicates, dead code or secrets.
- [ ] Docs and ADRs are updated if behavior or a decision changed.

## 12. CI and releases

CI runs on every pull request and on `main`, on GitHub Actions or Gitee Go (open decision D7):

1. `npm ci`
2. `npm run lint` and `npm run typecheck`
3. `npm test`
4. `npm run content:validate`
5. `npm run build`
6. `npm run test:e2e`
7. `npm run test:browser`, in a second CI job, after `npx playwright install --with-deps chromium` and `npm run media:sample`

**Release flow**

- A merge to `main` builds a Docker image tagged with the commit, deploys it to staging for a smoke test, and then the same image is promoted to production.
- **Rollback:** redeploy the previous image tag. Content is built into the image, so a rollback also restores the matching content.
- **From Phase 2:** run database migrations before switching traffic; nightly `pg_dump` to object storage; test a restore every month.
- **Mainland hosting:** the ICP filing must be approved before the domain points at the server (outline §15).

## 13. Environments and configuration

| Environment | Purpose | Media | Data |
|---|---|---|---|
| local | Development | `media/` folder | Content files; local PostgreSQL from P2 |
| staging | Pre-release checks | Object storage (staging bucket) | Separate database |
| production | Public site | Object storage and CDN | Production database |

Environment variables are documented in `.env.example`; real values are never committed.

| Variable | Phase | Purpose |
|---|---|---|
| `NODE_ENV`, `PORT` | P0 | Runtime mode; HTTP port (3000 by default) |
| `SITE_URL` | P0 | Canonical URLs and sitemap |
| `MEDIA_BASE_URL` | P0 | Where media keys resolve |
| `LOG_LEVEL` | P0 | Log verbosity |
| `ANALYTICS_*` | P1 | Analytics endpoint and site ID |
| `DATABASE_URL`, `SESSION_SECRET` | P2 | Database; session signing |
| `REDIS_URL`, `S3_*`, `LIVE_*` | P3 | Queues and chat; object storage; live-service credentials |
