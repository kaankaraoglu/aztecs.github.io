<!-- markdownlint-disable-file MD041 no-emphasis-as-heading -->
<!-- markdownlint-disable-file MD033 -->

<div align="center">

# ⚔️ `aztecs.github.io`

**Guild website for Aztecs — an established Horde guild on Al'Akir (EU) since 2005**

[![PR Checks](https://github.com/kaankaraoglu/aztecs.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/kaankaraoglu/aztecs.github.io/actions/workflows/ci.yml)
[![Build & Deploy](https://github.com/kaankaraoglu/aztecs.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/kaankaraoglu/aztecs.github.io/actions/workflows/deploy.yml)
[![Fetch Data](https://github.com/kaankaraoglu/aztecs.github.io/actions/workflows/fetch-data.yml/badge.svg)](https://github.com/kaankaraoglu/aztecs.github.io/actions/workflows/fetch-data.yml)
[![GitHub Pages](https://github.com/kaankaraoglu/aztecs.github.io/actions/workflows/pages/pages-build-deployment/badge.svg)](https://github.com/kaankaraoglu/aztecs.github.io/actions/workflows/pages/pages-build-deployment)

![Vue](https://img.shields.io/badge/Vue%203-4FC08D?logo=vuedotjs&logoColor=fff)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=fff)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-06B6D4?logo=tailwindcss&logoColor=fff)
![Node 22](https://img.shields.io/badge/Node-22-339933?logo=nodedotjs&logoColor=fff)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=fff)
![Cloudflare Workers](https://img.shields.io/badge/CF%20Workers-F38020?logo=cloudflareworkers&logoColor=fff)

[**aztecs.se**](https://aztecs.se)

</div>

---

## Overview

Raiding, Mythic+, and good times. The site features live raid progression pulled from [Warcraft Logs](https://www.warcraftlogs.com/), Mythic+ data from [Raider.IO](https://raider.io/), historical kill screenshots with rosters, guild info, and more.

**Key features:**

- **Live raid progression** — per-boss kill status, pull counts, best %, and full kill rosters fetched from the WCL API every 30 minutes
- **Mythic+ rankings** — current season scores and run data from Raider.IO
- **Raid statistics** — highest single-fight damage and healing in raids and Mythic+, plus most deaths
- **Raid night recap** — bosses pulled, kills, and pull counts from the last finished raid night, hidden once it is over 14 days old
- **Kill archive** — screenshot cards with date, roster, and class-colored player names
- **On-demand refresh** — Cloudflare Worker + Turnstile lets users trigger a data update from the site
- **Splash text** — rotating guild inside jokes on the header

## Getting Started

Use Node 22.22.1 or newer (CI runs Node 22).

```sh
git clone git@github.com:kaankaraoglu/aztecs.github.io.git
cd aztecs.github.io
npm ci
npm run dev
```

> Warcraft Logs credentials are optional for local dev, and Raider.IO needs none. Without them, or when a fetch fails, the site uses the JSON files committed in `src/data/`. To fetch fresh Warcraft Logs data, copy `.env.example` to `.env` and add your credentials. Set `SKIP_DATA_FETCH=true` to skip fetching altogether.

### Commands

| Command                 | Description                                                                 |
| ----------------------- | --------------------------------------------------------------------------- |
| `npm run dev`           | Fetch latest data, then start dev server (skips fetch if `SKIP_DATA_FETCH`) |
| `npm run build`         | Production build (skips fetch if `SKIP_DATA_FETCH`)                         |
| `npm run preview`       | Serve the production build locally                                          |
| `npm test`              | Run all tests (Vitest)                                                      |
| `npm run test:watch`    | Watch mode                                                                  |
| `npm run lint`          | ESLint with auto-fix                                                        |
| `npm run lint:check`    | ESLint zero-warning gate (what CI runs)                                     |
| `npm run format`        | Prettier format all files                                                   |
| `npm run format:check`  | Check formatting (what CI runs)                                             |
| `npm run fetch-data`    | Fetch progression, M+, recap, and stats data manually                       |
| `npm run test:coverage` | Run tests with a coverage report                                            |
| `npm run build:analyze` | Build and write a bundle report to `stats.html`                             |

### Environment Variables

| Variable                  | Required        | Description                                                 |
| ------------------------- | --------------- | ----------------------------------------------------------- |
| `WCL_CLIENT_ID`           | Data fetch only | Warcraft Logs OAuth client ID                               |
| `WCL_CLIENT_SECRET`       | Data fetch only | Warcraft Logs OAuth client secret                           |
| `VITE_FIREBASE_*`         | Deploy only     | Firebase Analytics config (7 vars)                          |
| `VITE_REFRESH_WORKER_URL` | Deploy only     | Cloudflare Worker URL for on-demand data refresh            |
| `VITE_TURNSTILE_SITE_KEY` | Deploy only     | Cloudflare Turnstile site key for bot protection            |
| `SKIP_DATA_FETCH`         | Optional        | Skip the data fetch before `dev` and `build` (CI sets this) |
| `SKIP_RIO_FETCH`          | Optional        | Skip only the Raider.IO fetch                               |
| `WCL_REPORT_LIMIT`        | Optional        | Reports per zone the progression fetch scans                |

## Architecture

```
src/
├── assets/styles/       # SCSS variables, WoW class colors, design tokens, theme
├── components/          # Reusable components (HeaderView, KillCard, InfoBox, etc.)
│   └── ui/              # Base UI primitives (shadcn/reka style)
├── composables/         # Composition API hooks
│   ├── useProgression   # Raid progression from WCL data
│   ├── useMythicPlus    # M+ data from Raider.IO
│   ├── useRaidStats     # Damage, healing, and death records
│   ├── useRaidRecap     # Last raid night, hidden after 14 days
│   ├── useAnalytics     # Firebase Analytics (prod only)
│   ├── useTheme         # Dark/light theme toggle
│   ├── useSplashText    # Rotating header jokes
│   ├── useScrollReveal  # Scroll-based reveal animations
│   └── useTiltEffect    # Card tilt interaction
├── data/                # Static kills, upcoming raids, progression fallback, route list, fetched JSON
├── lib/                 # Shared helpers
├── views/               # Route-level pages
│   ├── HomeView         # Landing page
│   ├── RaidingView      # Raid schedule + loot rules
│   ├── AchievementsView # Kill archive
│   ├── AboutView        # Guild info
│   ├── ContactView      # Officers and how to join
│   ├── InMemoriamView   # Memorial page
│   └── NotFoundView     # 404 page
└── router/              # Vue Router, built from src/data/site-routes.js

scripts/
├── fetch-wcl-data.js    # Fetch raid progression from WCL GraphQL API
├── fetch-rio-data.js    # Fetch M+ data from Raider.IO API
├── fetch-wcl-stats.js   # Fetch raid statistics from WCL
├── fetch-wcl-recap.js   # Fetch the last raid night from WCL
├── fetch-wcl-history.js # One-time manual script: historical kills to stdout
├── raid-recap.js        # Pure helpers behind the recap
├── report-fingerprint.js # Hash of the logs, to skip unchanged stats runs
├── guild-roster.js      # Guild member names from Raider.IO
├── wcl-api.js           # Shared WCL OAuth + GraphQL client
├── write-fallback.js    # Keep the last good JSON when a fetch produces nothing
├── postbuild.js         # 404.html, per-route HTML, sitemap.xml
└── load-env.js          # Environment variable loader

workers/
└── refresh/             # Cloudflare Worker for on-demand data refresh
```

### Data Flow

`fetch-data.yml` runs every 30 minutes. Each script writes one JSON file in `src/data/`, which a composable reads for a box on the home page:

| Script               | JSON file              | Composable         | Component            |
| -------------------- | ---------------------- | ------------------ | -------------------- |
| `fetch-wcl-data.js`  | `wcl-progression.json` | `useProgression()` | `RaidProgressionBox` |
| `fetch-rio-data.js`  | `rio-mythicplus.json`  | `useMythicPlus()`  | `MythicPlusBox`      |
| `fetch-wcl-recap.js` | `wcl-recap.json`       | `useRaidRecap()`   | `RaidRecapBox`       |
| `fetch-wcl-stats.js` | `wcl-stats.json`       | `useRaidStats()`   | `RaidStatsBox`       |

- The recap covers a raid night once an hour has passed since its last pull.
- The stats fetch skips its expensive scan when there are no new logs. Bump `STATS_VERSION` in the script to force a recompute.
- Announced raids that are not on Warcraft Logs yet go in `src/data/upcoming.js`.

If WCL data is empty at runtime, `useProgression` falls back to the static `progression.js`.

## CI/CD

| Workflow           | Trigger                                            | What it does                                    |
| ------------------ | -------------------------------------------------- | ----------------------------------------------- |
| **PR Checks**      | Pull requests to `main`                            | Format, lint, test, build (4 parallel jobs)     |
| **Build & Deploy** | Push to `main` or manual                           | Build with committed data, deploy to `gh-pages` |
| **Fetch Data**     | Every 30 min, manual, or the site's refresh button | Fetch WCL/RIO data, commit if changed           |
| **Refresh Data**   | Manual                                             | Triggers the Fetch Data workflow                |

Data fetching and deployment are decoupled: `fetch-data.yml` commits updated JSON to `main`, which triggers `deploy.yml` automatically. The fetchers write byte-identical output for identical data, so a cron run that finds nothing new produces no commit and no deploy.

## Contributing

The pre-commit hook runs `lint-staged` (Prettier + ESLint) once Husky is activated. CI enforces zero warnings.

```sh
npm ci           # Install dependencies
npx husky        # Activate the git hooks (once per clone)
npm run dev      # Start developing
npm test         # Run tests before pushing
```

The hooks also discard local changes to the fetched JSON files after a checkout or merge, since only the Fetch Data workflow should commit them.
