/**
 * Build-time script that recaps the last finished raid night from Warcraft Logs.
 * Writes to src/data/wcl-recap.json: bosses pulled, kills, pull counts, length of
 * the night and who died most. A raid still in progress is left out until an hour
 * after its last pull.
 *
 * Requires WCL_CLIENT_ID and WCL_CLIENT_SECRET env vars.
 * Usage: node scripts/fetch-wcl-recap.js
 */

import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { loadEnv } from './load-env.js'
import { writeFallback } from './write-fallback.js'
import { fetchGuildRoster } from './guild-roster.js'
import {
  GUILD_ID,
  CURRENT_ZONE_IDS,
  getToken,
  graphql,
  fetchReportTable,
  fetchTankNames,
} from './wcl-api.js'
import {
  collectPulls,
  lastFinishedNight,
  fightsByReport,
  mostDeaths,
  buildRecap,
} from './raid-recap.js'

loadEnv()

const IS_CI = !!process.env.CI
// Enough to reach past tonight's raid to the previous night, even with several
// loggers uploading.
const REPORT_LIMIT = 10
const LOG_PREFIX = '[wcl-recap]'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUTPUT_PATH = join(__dirname, '..', 'src', 'data', 'wcl-recap.json')
const EMPTY_OUTPUT = { recap: null }

/** @param {string} token */
async function fetchReports(token) {
  const reportsByCode = new Map()
  for (const zoneId of CURRENT_ZONE_IDS) {
    const query = `{
      reportData {
        reports(guildID: ${GUILD_ID}, zoneID: ${zoneId}, limit: ${REPORT_LIMIT}) {
          data {
            code
            startTime
            fights {
              id
              name
              encounterID
              kill
              difficulty
              startTime
              endTime
              fightPercentage
            }
          }
        }
      }
    }`
    const result = await graphql(token, query, { logPrefix: LOG_PREFIX })
    // A raid session can span two zones and come back from both queries.
    for (const report of result.data?.reportData?.reports?.data || []) {
      reportsByCode.set(report.code, report)
    }
  }
  return [...reportsByCode.values()]
}

/** @param {string} token */
async function fetchRecap(token) {
  const night = lastFinishedNight(collectPulls(await fetchReports(token)), Date.now())
  if (!night) return null

  const guildMembers = await fetchGuildRoster(LOG_PREFIX)
  // Counting guests during a Raider.IO outage could change the winner and then
  // change it back, at the cost of two deploys. Keep the previous recap instead.
  if (guildMembers.size === 0) throw new Error('guild roster unavailable')

  const deaths = []
  const tankNames = new Set()
  for (const [code, fightIDs] of fightsByReport(night)) {
    deaths.push(...(await fetchReportTable(token, code, fightIDs, 'Deaths', LOG_PREFIX)))
    for (const name of await fetchTankNames(token, code, fightIDs, LOG_PREFIX)) tankNames.add(name)
  }
  return buildRecap(night, mostDeaths(deaths, tankNames, guildMembers))
}

async function main() {
  try {
    const token = await getToken(LOG_PREFIX)
    if (!token) {
      writeFallback(OUTPUT_PATH, EMPTY_OUTPUT, LOG_PREFIX, 'No credentials')
      if (IS_CI) process.exitCode = 1
      return
    }

    const recap = await fetchRecap(token)
    if (!recap) {
      writeFallback(OUTPUT_PATH, EMPTY_OUTPUT, LOG_PREFIX, 'No finished raid night found')
      return
    }
    writeFileSync(OUTPUT_PATH, JSON.stringify({ recap }, null, 2) + '\n')
    console.log(
      `${LOG_PREFIX} Wrote recap: ${recap.startedAt}, ${recap.bosses.length} bosses, ${recap.pulls} pulls`,
    )
  } catch (err) {
    writeFallback(OUTPUT_PATH, EMPTY_OUTPUT, LOG_PREFIX, `Failed to fetch recap: ${err.message}`)
    // Automated runs must go red; a local run without credentials should not.
    if (IS_CI) process.exitCode = 1
  }
}

main().catch((err) => {
  console.error(`${LOG_PREFIX} Unexpected failure: ${err.message}`)
  process.exitCode = 1
})
