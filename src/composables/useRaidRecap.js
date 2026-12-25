import recapData from '@/data/wcl-recap.json'
import progressionData from '@/data/wcl-progression.json'

const DAY_MS = 24 * 60 * 60 * 1000

/** Older recaps are hidden so a break from raiding does not make the site look abandoned. */
const MAX_AGE_DAYS = 14

/**
 * @typedef {{ name: string, difficulty: 'normal'|'heroic'|'mythic', killed: boolean, pulls: number, bestPercent: number|null, mythicFlex: boolean }} RecapBoss
 * @typedef {{ startedAt: string, durationMinutes: number, report: string, pulls: number, bosses: RecapBoss[], mostDeaths: { name: string, class: string|null, count: number }|null }} RaidRecap
 */

/**
 * The last raid night, or null when there is none from the past two weeks. Age is
 * checked in the visitor's browser, so the recap expires without a new deploy.
 * @returns {{ recap: RaidRecap | null }}
 */
export function useRaidRecap() {
  const { recap } = recapData
  if (!recap || Date.now() - Date.parse(recap.startedAt) > MAX_AGE_DAYS * DAY_MS) {
    return { recap: null }
  }

  const flexBosses = new Set(
    progressionData.raids.filter((r) => r.mythicFlex).flatMap((r) => r.bosses.map((b) => b.name)),
  )
  return {
    recap: {
      ...recap,
      bosses: recap.bosses.map((b) => ({ ...b, mythicFlex: flexBosses.has(b.name) })),
    },
  }
}
