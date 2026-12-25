import { createHash } from 'node:crypto'

/**
 * Short hash identifying a set of Warcraft Logs reports by code and fight count.
 * It ignores the order WCL returns reports in, and changes when a report is added
 * or removed, or when one still being uploaded gains fights.
 * @param {Array<{ code: string, fights?: any[] }>} reports
 * @param {number} version - changes the hash when the script using it changes
 * @returns {string}
 */
export function reportFingerprint(reports, version) {
  const parts = reports.map((r) => `${r.code}:${r.fights?.length ?? 0}`).sort()
  return createHash('sha256')
    .update([version, ...parts].join('|'))
    .digest('hex')
    .slice(0, 16)
}
