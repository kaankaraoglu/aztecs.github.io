/**
 * Pure helpers that turn Warcraft Logs reports into a recap of the last raid
 * night. Kept apart from fetch-wcl-recap.js so they can be tested without
 * credentials or network access.
 */

import { CLASS_MAP, DIFF_NAME } from './wcl-api.js'

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS

/** Pulls further apart than this belong to different raid nights. */
const NIGHT_GAP_MS = 4 * HOUR_MS

/**
 * How long after its last pull a night counts as over. Publishing sooner would
 * change the JSON, and so redeploy the site, every 30 minutes during a raid.
 */
const NIGHT_OVER_MS = HOUR_MS

/** Two loggers record the same pull with slightly different clocks. */
const SAME_PULL_MS = 30_000

/**
 * @typedef {{
 *   name: string, difficulty: string, kill: boolean, percent: number | null,
 *   start: number, end: number, reportCode: string, fightId: number
 * }} Pull
 */

/**
 * Flattens reports into boss pulls in chronological order, dropping pulls that
 * a second logger also recorded.
 * @param {any[]} reports
 * @returns {Pull[]}
 */
export function collectPulls(reports) {
  const pulls = reports
    .flatMap((report) =>
      (report.fights || [])
        .filter((f) => f.encounterID > 0 && DIFF_NAME[f.difficulty])
        .map((f) => ({
          name: f.name,
          difficulty: DIFF_NAME[f.difficulty],
          kill: !!f.kill,
          percent: f.fightPercentage ?? null,
          start: report.startTime + f.startTime,
          end: report.startTime + f.endTime,
          reportCode: report.code,
          fightId: f.id,
        })),
    )
    .sort((a, b) => a.start - b.start || (a.reportCode < b.reportCode ? -1 : 1))

  /** @type {Pull[]} */
  const unique = []
  for (const pull of pulls) {
    const isDuplicate = unique.some(
      (p) =>
        p.reportCode !== pull.reportCode &&
        p.name === pull.name &&
        p.difficulty === pull.difficulty &&
        pull.start - p.start < SAME_PULL_MS,
    )
    if (!isDuplicate) unique.push(pull)
  }
  return unique
}

/**
 * The most recent raid night that has finished, or null when there is none.
 * While a raid is running this keeps returning the previous night.
 * @param {Pull[]} pulls - in chronological order
 * @param {number} now - epoch milliseconds
 * @returns {Pull[] | null}
 */
export function lastFinishedNight(pulls, now) {
  /** @type {Pull[][]} */
  const nights = []
  for (const pull of pulls) {
    const current = nights.at(-1)
    if (current && pull.start - current.at(-1).end <= NIGHT_GAP_MS) current.push(pull)
    else nights.push([pull])
  }
  return nights.findLast((night) => now - night.at(-1).end >= NIGHT_OVER_MS) ?? null
}

/**
 * Groups a night's pulls by report, for the per-report API queries.
 * @param {Pull[]} night
 * @returns {Map<string, number[]>} report code to fight ids
 */
export function fightsByReport(night) {
  const byReport = new Map()
  for (const { reportCode, fightId } of night) {
    if (!byReport.has(reportCode)) byReport.set(reportCode, [])
    byReport.get(reportCode).push(fightId)
  }
  return byReport
}

/**
 * The player with the most deaths. Ties go to the first name alphabetically, so
 * the order WCL returns entries in cannot change the output.
 * @param {Array<{ name?: string, type?: string }>} entries - one per death
 * @param {Set<string>} tankNames - excluded, as in the all-time death record
 * @param {Set<string>} guildMembers - only these are counted
 * @returns {{ name: string, class: string | null, count: number } | null}
 */
export function mostDeaths(entries, tankNames, guildMembers) {
  const tally = new Map()
  for (const { name, type = '' } of entries) {
    if (!name || tankNames.has(name) || !guildMembers.has(name)) continue
    const player = tally.get(name) ?? {
      name,
      class: CLASS_MAP[type] || type.toLowerCase() || null,
      count: 0,
    }
    player.count++
    tally.set(name, player)
  }
  const ranked = [...tally.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'en'),
  )
  return ranked[0] ?? null
}

/**
 * Shapes a night into the record the UI renders. Bosses keep pull order.
 * @param {Pull[]} night
 * @param {{ name: string, class: string | null, count: number } | null} deaths
 */
export function buildRecap(night, deaths) {
  const bosses = new Map()
  for (const pull of night) {
    const key = `${pull.name}|${pull.difficulty}`
    const boss = bosses.get(key) ?? {
      name: pull.name,
      difficulty: pull.difficulty,
      killed: false,
      pulls: 0,
      bestPercent: null,
    }
    boss.pulls++
    if (pull.kill) boss.killed = true
    else if (pull.percent !== null) {
      const percent = Math.round(pull.percent * 10) / 10
      boss.bestPercent = Math.min(boss.bestPercent ?? percent, percent)
    }
    bosses.set(key, boss)
  }

  // Link the report that covers most of the night when it was split over several.
  const [reportCode] = [...fightsByReport(night)].sort(
    ([codeA, a], [codeB, b]) => b.length - a.length || (codeA < codeB ? -1 : 1),
  )[0]

  return {
    startedAt: new Date(night[0].start).toISOString(),
    durationMinutes: Math.round((night.at(-1).end - night[0].start) / MINUTE_MS),
    report: `https://www.warcraftlogs.com/reports/${reportCode}`,
    pulls: night.length,
    bosses: [...bosses.values()].map((b) => (b.killed ? { ...b, bestPercent: null } : b)),
    mostDeaths: deaths,
  }
}
