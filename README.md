<div align="center">

<img src="docs/screenshots/home.jpg" alt="F1Lab landing page" width="100%">

# F1Lab

**Formula 1 from 1950 to today: an interactive season archive and an in-browser SQL playground.**

**فرمول ۱ از ۱۹۵۰ تا امروز: آرشیو تعاملی فصل‌ها و زمین‌بازی SQL که داخل مرورگر اجرا می‌شود.**

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2d3748?logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-F1DB-4169e1?logo=postgresql&logoColor=white)
![DuckDB](https://img.shields.io/badge/DuckDB-WASM-fff000?logo=duckdb&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06b6d4?logo=tailwindcss&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[**English**](#english) · [**فارسی**](#فارسی) · [Screenshots](#screenshots)

</div>

> [!NOTE]
> F1Lab is an unofficial fan project and a software portfolio piece. It is not affiliated with Formula 1, the FIA or any team. All data comes from open sources under their own licences (see [Data sources](#data-sources)); some of them, such as Jolpica and OpenF1, allow non-commercial use only.
>
> F1Lab یک پروژه‌ی غیررسمی و نمونه‌کار نرم‌افزاری است و هیچ ارتباطی با فرمول ۱، FIA یا تیم‌ها ندارد. همه‌ی داده‌ها از منابع باز و با مجوز خودشان می‌آیند؛ بعضی از آن‌ها مثل Jolpica و OpenF1 فقط استفاده‌ی غیرتجاری را مجاز می‌دانند.

---

<a id="english"></a>

## English

### Overview

F1Lab turns the full Formula 1 record, every season since 1950, into something you can browse and query. Each season has its drivers' grid, standings, seat changes, calendar and title fight. Every driver and constructor has a season-by-season career page, and every race weekend has its sessions, lap charts, tyre strategy and weather. The data playground goes further: it loads the archive into DuckDB inside your browser so you can write SQL against it, compare drivers, re-score championships under other points systems and overlay telemetry, with no queries sent to the server.

The whole interface is available in **English and Persian**, with a full right-to-left layout for Persian.

### Features

| Archive | Data playground |
|---|---|
| Season pages: drivers' grid, constructors' standings, seat changes, calendar and title-fight chart | **SQL** on 16 tables (results, laps, pit stops, standings, weather, ...) with DuckDB-WASM in the browser |
| Driver careers: hero for each season, career statistics, racing family, results per season | Shareable query links, CSV download and quick bar/line charts |
| Constructor careers: season rail with each era's badge, chassis, engines, tyres, line-ups and championship progression | **Compare** drivers: career stats side by side and teammate head-to-heads |
| Race weekends: race, sprint, qualifying, grid, practice, pit stops, fastest laps and standings | **What-if points:** re-score any season with another points system and see who would have won |
| Lap-by-lap position chart, tyre strategy and weather for each race | **Lap by lap** charts for any race with lap data |
| Circuits with track outline, layouts over the years and most wins and poles | **Telemetry:** overlay two laps (speed, throttle, brake, gear, time gap) from OpenF1, 2023 onward |
| All-time records, engine and tyre manufacturer pages, points systems since 1950 | Runs entirely on the visitor's device; shared links never run a query automatically |
| Site-wide search across drivers, teams and circuits | |

### Tech stack

| Layer | Tools |
|---|---|
| Framework | Next.js 16 (App Router, `cacheComponents`, `"use cache"` with cache tags), React 19 |
| Language | TypeScript (strict, no `any`) |
| Data | PostgreSQL with the [F1DB](https://github.com/f1db/f1db) dump, Prisma 7 with `@prisma/adapter-pg` |
| In-browser analytics | DuckDB-WASM over Parquet files exported from the database |
| i18n | next-intl (English, Persian with RTL) |
| UI | Tailwind CSS 4, ECharts, GSAP (respects `prefers-reduced-motion`), CodeMirror, Lucide icons |
| Validation | Zod (environment and inputs) |
| Tooling | ESLint with layer-boundary rules, `node:test` on the TypeScript sources, Playwright UI smoke checks |

### Architecture

```mermaid
flowchart LR
    B[Browser] -->|page request| P[Pages and layouts<br/>src/app]
    B -->|search| R[Route handlers<br/>/api/*]
    P --> Q[Queries<br/>src/server/queries<br/>use cache + tags]
    R --> Q
    Q --> S[Services<br/>view-model builders]
    S --> Repo[Repositories<br/>Repository base class]
    Repo --> DB[(PostgreSQL<br/>F1DB + f1lab schema)]
    B -->|playground| W[DuckDB-WASM<br/>in a Web Worker]
    W --> PQ[(Parquet files<br/>static / object storage)]
```

- **Layered, class-based data access.** Repositories (`DriverRepository`, `SeasonRepository`, ...) are the only code that talks to Prisma, and shared lookups such as countries and constructors live once on the `Repository` base class. Services receive their repositories through the constructor, and one composition root (`src/server/container.ts`) wires them together. Pages read data only through `src/server/queries`.
- **ESLint enforces the boundaries**: only repositories may import the database client, UI code may only use queries, and `src/lib` (shared with the browser) may not import server code.
- **Caching with tags.** Every query is a `"use cache"` function tagged with `f1db`, `laps`, `media`, `driver:<id>`, `season:<year>` and so on. After a data sync, `POST /api/revalidate` clears exactly the affected pages.
- **Shared career UI.** Drivers and constructors share one URL scheme (`src/lib/routes/career.ts`), one page frame with arrow-key and swipe navigation between seasons, and one search base class (`EntitySearch`).
- **Unit-testable services.** Tests run the real service classes against in-memory repositories.

### Data pipeline

```mermaid
flowchart LR
    F[F1DB release<br/>PostgreSQL dump] -->|f1db:update<br/>checksum + statement check| PUB[(public schema)]
    J[Jolpica<br/>lap times] --> I[scripts/ingest]
    O[OpenF1<br/>sessions, stints, weather] --> I
    M[Open-Meteo<br/>historical weather] --> I
    WK[Wikidata / Wikipedia /<br/>Wikimedia Commons] --> I
    I --> F1L[(f1lab schema)]
    PUB --> X[playground:export<br/>Parquet]
    F1L --> X
    PUB --> APP[Next.js app]
    F1L --> APP
    I -->|revalidate tags| APP
```

The F1DB import replaces only the `public` schema, in one transaction. Everything F1Lab adds lives in the separate `f1lab` schema, so a new F1DB release never touches it. Details: [docs/data-pipeline.md](docs/data-pipeline.md).

### Security

- Content-Security-Policy with a `connect-src` / `img-src` allowlist, HSTS, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`; no `X-Powered-By`
- Server-only data layer (`server-only` imports plus lint rules); no raw SQL in the app
- Route ids validated before they reach the cache or the database; search input clamped by length and word count
- Revalidation endpoint behind a bearer secret compared with `timingSafeEqual`, with an allowlist of cache tags
- F1DB import verifies the archive's SHA-256, downloads only from GitHub and rejects psql meta-commands and dangerous statements anywhere in the dump
- Playground links load shared SQL into the editor but never run it automatically
- Environment validated with Zod; no secrets in the repository
- Sandboxed systemd unit and rate-limited nginx config in [`ops/`](ops/README.md)

### Getting started

**Requirements:** Node.js 24, pnpm and PostgreSQL. The `tar` and `psql` command-line tools are needed for the data import.

```bash
git clone https://github.com/ilhandieji/F1Lab.git
cd F1Lab
cp .env.example .env   # then set DATABASE_URL
pnpm install
pnpm exec prisma generate --config prisma7.config.ts
```

Create the F1Lab tables, then import the latest F1DB release:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f prisma/manual/driver_portrait.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f prisma/manual/f1lab_schema.sql
pnpm f1db:update
```

Optional extras: lap times, weather, circuit outlines, Wikipedia summaries and the playground data.

```bash
pnpm ingest:laps
pnpm ingest:openf1
pnpm ingest:weather
pnpm ingest:circuits
pnpm ingest:wiki
pnpm playground:export
```

Start the app and open <http://localhost:3000>:

```bash
pnpm dev
```

Driver portraits and country flags are loaded from your own object storage (`NEXT_PUBLIC_DRIVER_IMAGE_BASE_URL`). Without it, drivers show their initials instead. See [docs/operations.md](docs/operations.md).

### Quality checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
```

`pnpm test` runs 103 unit tests and picks up every `*.test.ts` and `*.test.mjs` automatically. They cover search ranking, career routes, points systems, telemetry maths, neutralisation periods, portrait selection, cache tags, the F1DB dump safety check, the ingest helpers and the services running against fake repositories. `pnpm test:e2e` drives Chrome through every page in both languages, on desktop and mobile.

### Project structure

```text
src/
  app/            routes: /grid, /driver, /constructor, /race, /circuit, /records,
                  /engine, /tyre, /playground, /points, /credits, /api/*
  components/     UI. Domain folders (driver, constructor, grid, race, circuit, playground)
                  plus shared ones: career/, layout/, ui/, entity/, media/, search/, motion/
  lib/            shared with the browser: view-model types, routes, formatting,
                  search ranking, points engine, telemetry maths
  server/
    db/           Prisma client
    config/       validated environment
    repositories/ one class per area; the only code that talks to the database
    services/     view-model builders with injected repositories
    queries/      cached data API used by pages
    container.ts  composition root
scripts/          F1DB import, ingest, media, Parquet export, revalidate, e2e checks
prisma/           schema and hand-applied SQL for the f1lab schema
messages/         en.json and fa.json
ops/              systemd, nginx and deploy scripts
docs/             data pipeline, operations, screenshots
```

### Known limitations

An honest list of what is not done:

- **Not deployed right now.** The repository includes the VPS setup in `ops/`, but no public instance is running.
- **CSP still allows `'unsafe-inline'`.** A nonce-based CSP would make every page dynamic and defeat the cached static shells.
- **Portraits and flags need your own object storage**, and driver headshots are not covered by the open data licences listed below.
- **Telemetry** depends on the public OpenF1 API (2023 onward) and its rate limits.
- **Ingested data is optional.** Without it, races show no lap charts, strategy or weather.
- The playground uses a **development build of DuckDB-WASM**.
- On narrow phones the year picker in driver and team headers overlaps the F1Lab logo.

<a id="data-sources"></a>

### Data sources and credits

| Source | Used for | Licence |
|---|---|---|
| [F1DB](https://github.com/f1db/f1db) | Seasons, races, results, standings, drivers, teams | CC BY 4.0 |
| [Jolpica F1](https://github.com/jolpica/jolpica-f1) | Lap times | CC BY-NC-SA 4.0 |
| [OpenF1](https://openf1.org) | Sessions, stints, race control, telemetry | Non-commercial use |
| [Open-Meteo](https://open-meteo.com) (ERA5) | Historical race weather | CC BY 4.0 |
| [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) | Track outlines | MIT |
| [Wikipedia](https://www.wikipedia.org) / [Wikidata](https://www.wikidata.org) | Summaries and links | CC BY-SA 4.0 / CC0 |
| [Wikimedia Commons](https://commons.wikimedia.org) | Photos and team logos | Per file, credited on each image |

---

<a id="فارسی"></a>

<div dir="rtl">

## فارسی

### معرفی

F1Lab کل تاریخچه‌ی فرمول ۱، یعنی همه‌ی فصل‌ها از ۱۹۵۰ تا امروز، را قابل مرور و جستجو می‌کند. هر فصل جدول رانندگان، رده‌بندی، تغییر صندلی‌ها، تقویم و نمودار رقابت قهرمانی دارد. هر راننده و تیم یک صفحه‌ی کارنامه‌ی فصل‌به‌فصل دارد و هر آخر هفته‌ی مسابقه شامل همه‌ی جلسه‌ها، نمودار دوربه‌دور، استراتژی لاستیک و وضعیت هوا است. زمین‌بازی داده یک قدم جلوتر می‌رود: کل آرشیو را داخل مرورگر در DuckDB بارگذاری می‌کند تا بتوانید SQL بنویسید، رانندگان را مقایسه کنید، قهرمانی‌ها را با سیستم امتیازدهی دیگری دوباره حساب کنید و تله‌متری دو دور را روی هم ببینید؛ بدون اینکه هیچ کوئری‌ای به سرور برود.

کل رابط کاربری به **انگلیسی و فارسی** است و نسخه‌ی فارسی کاملاً راست‌به‌چپ است.

### امکانات

| آرشیو | زمین‌بازی داده |
|---|---|
| صفحه‌ی هر فصل: جدول رانندگان، رده‌بندی تیم‌ها، تغییر صندلی‌ها، تقویم و نمودار رقابت قهرمانی | **SQL** روی ۱۶ جدول (نتایج، دورها، پیت‌استاپ، رده‌بندی، هوا و ...) با DuckDB-WASM داخل مرورگر |
| کارنامه‌ی راننده: معرفی هر فصل، آمار کل دوران، خانواده‌ی مسابقه‌ای، نتایج هر فصل | لینک اشتراک کوئری، دانلود CSV و نمودار سریع |
| کارنامه‌ی تیم: نوار فصل‌ها با نشان هر دوره، شاسی، موتور، لاستیک، ترکیب رانندگان و روند قهرمانی | **مقایسه‌ی** رانندگان: آمار دوران کنار هم و رودررویی هم‌تیمی‌ها |
| آخر هفته‌ی مسابقه: مسابقه، اسپرینت، تعیین خط، خط شروع، تمرین، پیت‌استاپ، سریع‌ترین دور و رده‌بندی | **امتیاز «اگر...»:** محاسبه‌ی دوباره‌ی هر فصل با سیستم امتیازدهی دیگر |
| نمودار جایگاه دوربه‌دور، استراتژی لاستیک و هوای هر مسابقه | **دوربه‌دور** برای هر مسابقه‌ای که داده‌ی دور دارد |
| پیست‌ها با طرح مسیر، چیدمان‌ها در طول سال‌ها و بیشترین برد و پول | **تله‌متری:** مقایسه‌ی دو دور (سرعت، گاز، ترمز، دنده، اختلاف زمان) از OpenF1، از ۲۰۲۳ به بعد |
| رکوردهای همه‌ی دوران، صفحه‌ی سازندگان موتور و لاستیک، سیستم‌های امتیازدهی از ۱۹۵۰ | همه‌چیز روی دستگاه کاربر اجرا می‌شود؛ لینک اشتراکی هیچ‌وقت خودکار اجرا نمی‌شود |
| جستجوی سراسری رانندگان، تیم‌ها و پیست‌ها | |

### معماری

نمودار معماری و مسیر داده در [بخش انگلیسی](#architecture) آمده است. نکات اصلی:

- **دسترسی به داده لایه‌لایه و مبتنی بر کلاس است.** فقط Repositoryها (مثل `DriverRepository` و `SeasonRepository`) با Prisma کار می‌کنند و جستجوهای مشترک مثل کشورها و تیم‌ها یک بار در کلاس پایه‌ی `Repository` نوشته شده‌اند. سرویس‌ها Repository را از constructor می‌گیرند و یک composition root (`src/server/container.ts`) همه را به هم وصل می‌کند. صفحه‌ها فقط از `src/server/queries` داده می‌خوانند.
- **ESLint مرز لایه‌ها را اجبار می‌کند**: فقط Repositoryها به کلاینت دیتابیس دسترسی دارند، رابط کاربری فقط از queryها استفاده می‌کند و `src/lib` که در مرورگر هم اجرا می‌شود، به کد سرور دسترسی ندارد.
- **کش با تگ.** هر query یک تابع `"use cache"` با تگ‌هایی مثل `f1db`، `laps` و `driver:<id>` است. بعد از همگام‌سازی داده، `POST /api/revalidate` فقط صفحه‌های مربوط را پاک می‌کند.
- **رابط مشترک کارنامه.** راننده و تیم یک ساختار URL، یک قاب صفحه با جابه‌جایی بین فصل‌ها با کیبورد و کشیدن انگشت، و یک کلاس پایه‌ی جستجو (`EntitySearch`) دارند.
- **سرویس‌ها قابل تست هستند.** تست‌ها همان کلاس‌های سرویس را با Repositoryهای درون‌حافظه‌ای اجرا می‌کنند.

### امنیت

- Content-Security-Policy با فهرست مجاز منابع، HSTS، `X-Frame-Options`، `Referrer-Policy` و `Permissions-Policy`
- لایه‌ی داده فقط سمت سرور و بدون SQL خام در برنامه
- اعتبارسنجی شناسه‌ها پیش از رسیدن به کش یا دیتابیس، و محدودیت طول و تعداد کلمه در جستجو
- endpoint بازسازی کش پشت secret با مقایسه‌ی `timingSafeEqual` و فهرست مجاز تگ‌ها
- وارد کردن F1DB با بررسی SHA-256، دانلود فقط از GitHub و رد کردن دستورهای خطرناک در فایل dump
- لینک اشتراکی زمین‌بازی کوئری را فقط در ویرایشگر قرار می‌دهد و اجرا نمی‌کند
- systemd ایزوله و nginx با محدودیت نرخ درخواست در پوشه‌ی [`ops/`](ops/README.md)

### راه‌اندازی

پیش‌نیاز: Node.js 24، pnpm و PostgreSQL، به‌علاوه‌ی `psql` و `tar` برای وارد کردن داده. دستورها همان دستورهای [بخش انگلیسی](#getting-started) هستند:

</div>

```bash
cp .env.example .env
pnpm install
pnpm exec prisma generate --config prisma7.config.ts
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f prisma/manual/driver_portrait.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f prisma/manual/f1lab_schema.sql
pnpm f1db:update
pnpm dev
```

<div dir="rtl">

سپس <span dir="ltr">`http://localhost:3000`</span> را باز کنید. عکس رانندگان و پرچم‌ها از object storage خودتان خوانده می‌شوند؛ بدون آن، حروف اول نام راننده نمایش داده می‌شود.

### محدودیت‌ها

- **در حال حاضر روی هیچ سروری فعال نیست.** تنظیمات سرور در `ops/` هست، ولی نسخه‌ی عمومی در حال اجرا نیست.
- CSP هنوز `'unsafe-inline'` دارد، چون CSP مبتنی بر nonce همه‌ی صفحه‌ها را پویا می‌کند و کش صفحه‌ها از بین می‌رود.
- عکس رانندگان و پرچم‌ها به object storage خودتان نیاز دارد.
- تله‌متری به API عمومی OpenF1 (از ۲۰۲۳ به بعد) و محدودیت‌های آن وابسته است.
- داده‌های جانبی (دورها، هوا، استراتژی) اختیاری‌اند و بدون آن‌ها این بخش‌ها نمایش داده نمی‌شوند.
- زمین‌بازی از نسخه‌ی توسعه‌ی DuckDB-WASM استفاده می‌کند.

منابع داده و مجوزها در [جدول بخش انگلیسی](#data-sources) آمده است.

</div>

---

<a id="screenshots"></a>

## Screenshots · تصاویر

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/grid.jpg" alt="Season grid, drivers' standings"><br><sub>Season grid · جدول فصل</sub></td>
    <td width="50%"><img src="docs/screenshots/driver.jpg" alt="Driver career page"><br><sub>Driver career · کارنامه‌ی راننده</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/race-laps.jpg" alt="Lap-by-lap position chart"><br><sub>Lap by lap · دوربه‌دور</sub></td>
    <td><img src="docs/screenshots/playground-sql.jpg" alt="SQL playground"><br><sub>SQL playground · زمین‌بازی SQL</sub></td>
  </tr>
</table>

<details>
<summary><b>More screenshots · تصاویر بیشتر</b></summary>

<br>

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/home-fa.jpg" alt="Persian landing page, right to left"><br><sub>Persian, right to left · نسخه‌ی فارسی</sub></td>
    <td width="50%"><img src="docs/screenshots/grid-activity.jpg" alt="Seat changes timeline"><br><sub>Seat changes · تغییر صندلی‌ها</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/driver-results.jpg" alt="Driver season results"><br><sub>Driver results · نتایج راننده</sub></td>
    <td><img src="docs/screenshots/constructor.jpg" alt="Constructor career page"><br><sub>Constructor career · کارنامه‌ی تیم</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/race.jpg" alt="Race results with weather"><br><sub>Race results · نتایج مسابقه</sub></td>
    <td><img src="docs/screenshots/race-strategy.jpg" alt="Tyre strategy"><br><sub>Tyre strategy · استراتژی لاستیک</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/circuit.jpg" alt="Circuit page with track outline"><br><sub>Circuit · پیست</sub></td>
    <td><img src="docs/screenshots/records.jpg" alt="All-time records"><br><sub>All-time records · رکوردها</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/playground-whatif.jpg" alt="What-if points system"><br><sub>What-if points · امتیاز «اگر...»</sub></td>
    <td><img src="docs/screenshots/home.jpg" alt="Landing page"><br><sub>Landing page · صفحه‌ی اصلی</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/mobile-race.jpg" alt="Race weekend on mobile" width="30%">
  &nbsp;
  <img src="docs/screenshots/mobile-home-fa.jpg" alt="Persian landing page on mobile" width="30%">
</p>

</details>

---

## License

[MIT](LICENSE) © 2026 Ilhan Dieji
