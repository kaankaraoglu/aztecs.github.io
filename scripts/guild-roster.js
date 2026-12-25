const RIO_GUILD_URL =
  'https://raider.io/api/v1/guilds/profile?region=eu&realm=al-akir&name=Aztecs&fields=members'

/**
 * Fetches the current Aztecs guild roster from Raider.IO.
 * @param {string} logPrefix
 * @param {number} [limit] - keep only the first N members, for quick local runs
 * @returns {Promise<Set<string>>} character names, or an empty set when the fetch fails
 */
export async function fetchGuildRoster(logPrefix, limit = Infinity) {
  try {
    const res = await fetch(RIO_GUILD_URL, { signal: AbortSignal.timeout(15_000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    const members = data.members || []
    let memberNames = members.map((m) => m.character.name)
    if (memberNames.length > limit) {
      console.log(
        `${logPrefix} Local mode: limiting roster to ${limit} of ${memberNames.length} members`,
      )
      memberNames = memberNames.slice(0, limit)
    }
    const names = new Set(memberNames)
    console.log(`${logPrefix} Fetched guild roster: ${names.size} members from Raider.IO`)
    return names
  } catch (err) {
    console.warn(`${logPrefix} Failed to fetch guild roster: ${err.message}`)
    return new Set()
  }
}
