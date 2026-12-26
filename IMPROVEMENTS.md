# Improvements

A catalogue of open improvements for the aztecs.github.io codebase. Items are grouped by category and ordered High → Medium → Low within each group. Each one names the files involved so the work can be picked up without re-investigating.

---

## Security

- **[Low]** The refresh worker's 10-minute limiter (`workers/refresh/src/index.js`) claims its window before dispatching, which narrows the overlap to a single KV write, but KV still has no compare-and-set. Two requests landing inside that write would both dispatch. Closing it completely means a Durable Object, which is a lot of machinery for a duplicate workflow run.

## UX: empty and error states

- **[Medium]** There is no toast or snackbar. `RefreshDataButton.vue` communicates success and failure through its own ephemeral inline state. A small shared composable (or reka-ui's toast) would let those messages persist for a few seconds and be announced once, consistently.
- **[Low]** `src/views/NotFoundView.vue` reads as boilerplate. The guild's voice comes through strongly on About and In Memoriam, and the 404 page could use the same treatment.

## Performance

- **[Low]** `EmberParticles.vue` pauses on tab visibility, on the light theme, and under `prefers-reduced-motion`, but still runs at full frame rate on low-end hardware and in battery-saver mode.

## Testing and tooling

- **[Medium]** `npm run test:coverage` exists but nothing enforces a floor. Wiring a minimum (say 70% lines) into CI would stop coverage sliding back.
- **[Low]** There is no `typecheck` script despite extensive JSDoc and a configured `jsconfig.json`. `vue-tsc --noEmit` would catch type drift, at the cost of a new dev dependency.

## Scripts and data fetching

- **[Low]** `scripts/fetch-wcl-stats.js` still has two near-identical report loops (raid and M+) that differ only in which encounter-id set they filter by and which accumulators they write. The shared table and roster fetchers now live in `scripts/wcl-api.js`; unifying the loops as well would mean a boolean flag for the tank-name fetch that only the raid branch uses, which may not be worth it.
- **[Low]** `.github/workflows/fetch-data.yml` runs every 30 minutes. Data only moves on raid nights, and the fetchers now produce identical bytes for identical data, so most runs are already no-ops. Dropping to every two hours outside raid windows would save CI minutes and WCL API points.
