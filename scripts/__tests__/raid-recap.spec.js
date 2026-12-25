import { describe, it, expect } from 'vitest'
import {
  collectPulls,
  lastFinishedNight,
  fightsByReport,
  mostDeaths,
  buildRecap,
} from '../raid-recap.js'

const MIN = 60_000
const HOUR = 60 * MIN
const T0 = Date.parse('2026-10-18T17:00:00Z')

const fight = (id, startMin, overrides = {}) => ({
  id,
  name: 'Sszorak',
  encounterID: 1,
  difficulty: 4,
  kill: false,
  fightPercentage: 50,
  startTime: startMin * MIN,
  endTime: (startMin + 5) * MIN,
  ...overrides,
})
const report = (code, startTime, fights) => ({ code, startTime, fights })

describe('collectPulls', () => {
  it('ignores trash and difficulties the site does not track', () => {
    const pulls = collectPulls([
      report('a', T0, [
        fight(1, 0, { encounterID: 0 }),
        fight(2, 10, { difficulty: 1 }),
        fight(3, 20),
      ]),
    ])
    expect(pulls.map((p) => p.fightId)).toEqual([3])
  })

  it('counts a pull once when two people logged it', () => {
    const reports = [
      report('b', T0 + 4000, [fight(1, 0), fight(2, 10)]),
      report('a', T0, [fight(7, 0), fight(8, 10)]),
    ]
    const pulls = collectPulls(reports)
    expect(pulls.map((p) => p.reportCode + p.fightId)).toEqual(['a7', 'a8'])
    expect(collectPulls(reports.reverse())).toEqual(pulls)
  })
})

describe('lastFinishedNight', () => {
  const pulls = collectPulls([
    report('old', T0, [fight(1, 0)]),
    report('new', T0 + 72 * HOUR, [fight(2, 0), fight(3, 60)]),
  ])
  const newEnd = T0 + 72 * HOUR + 65 * MIN

  it('returns the latest night once it has been over for an hour', () => {
    expect(lastFinishedNight(pulls, newEnd + HOUR).map((p) => p.fightId)).toEqual([2, 3])
  })

  it('keeps returning the previous night while a raid is running', () => {
    expect(lastFinishedNight(pulls, newEnd + 59 * MIN).map((p) => p.fightId)).toEqual([1])
  })

  it('returns null without a finished night', () => {
    expect(lastFinishedNight([], T0)).toBeNull()
    expect(lastFinishedNight(pulls.slice(0, 1), T0 + 6 * MIN)).toBeNull()
  })

  it('joins a night that was split over two reports', () => {
    const split = collectPulls([
      report('a', T0, [fight(1, 0)]),
      report('b', T0 + HOUR, [fight(1, 0)]),
    ])
    expect(lastFinishedNight(split, T0 + 24 * HOUR)).toHaveLength(2)
  })
})

describe('mostDeaths', () => {
  const guild = new Set(['Agro', 'Aerioth', 'Daruni'])
  const died = (name, type = 'Priest') => ({ name, type })

  it('leaves out tanks and players outside the guild', () => {
    const entries = [died('Agro'), died('Agro'), died('Guest'), died('Guest'), died('Aerioth')]
    expect(mostDeaths(entries, new Set(['Agro']), guild)).toEqual({
      name: 'Aerioth',
      class: 'priest',
      count: 1,
    })
  })

  it('breaks ties by name whatever order the entries arrive in', () => {
    const entries = [died('Daruni', 'Druid'), died('Aerioth')]
    expect(mostDeaths(entries, new Set(), guild).name).toBe('Aerioth')
    expect(mostDeaths(entries.reverse(), new Set(), guild).name).toBe('Aerioth')
  })

  it('returns null when nobody died', () => {
    expect(mostDeaths([], new Set(), guild)).toBeNull()
  })
})

describe('buildRecap', () => {
  it('summarises the night per boss and difficulty', () => {
    const night = collectPulls([
      report('a', T0, [fight(1, 0)]),
      report('b', T0, [
        fight(1, 10, { fightPercentage: 12.345 }),
        fight(2, 20, { kill: true }),
        fight(3, 30, { name: "Ula'tek", fightPercentage: 40 }),
        fight(4, 40, { name: "Ula'tek", fightPercentage: 33.33 }),
      ]),
    ])
    expect(buildRecap(night, null)).toEqual({
      startedAt: '2026-10-18T17:00:00.000Z',
      durationMinutes: 45,
      report: 'https://www.warcraftlogs.com/reports/b',
      pulls: 5,
      bosses: [
        { name: 'Sszorak', difficulty: 'heroic', killed: true, pulls: 3, bestPercent: null },
        { name: "Ula'tek", difficulty: 'heroic', killed: false, pulls: 2, bestPercent: 33.3 },
      ],
      mostDeaths: null,
    })
    expect(fightsByReport(night).get('b')).toEqual([1, 2, 3, 4])
  })
})
