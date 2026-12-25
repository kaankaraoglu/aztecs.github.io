import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const mockRecap = { recap: null }
vi.mock('@/data/wcl-recap.json', () => ({ default: mockRecap }))
vi.mock('@/data/wcl-progression.json', () => ({
  default: { raids: [{ name: 'Sporefall', mythicFlex: true, bosses: [{ name: 'Rotmire' }] }] },
}))

const { useRaidRecap } = await import('../useRaidRecap')

describe('useRaidRecap', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    mockRecap.recap = {
      startedAt: '2026-10-18T17:00:00.000Z',
      bosses: [{ name: 'Rotmire' }, { name: 'Sszorak' }],
    }
  })
  afterEach(() => vi.useRealTimers())

  it('returns null when there is no recap', () => {
    mockRecap.recap = null
    expect(useRaidRecap().recap).toBeNull()
  })

  it('hides the recap once it is more than 14 days old', () => {
    vi.setSystemTime(new Date('2026-11-01T17:00:00.000Z'))
    expect(useRaidRecap().recap).not.toBeNull()
    vi.setSystemTime(new Date('2026-11-01T17:00:01.000Z'))
    expect(useRaidRecap().recap).toBeNull()
  })

  it('flags bosses from Mythic Flex raids', () => {
    vi.setSystemTime(new Date('2026-10-19T00:00:00.000Z'))
    expect(useRaidRecap().recap.bosses.map((b) => b.mythicFlex)).toEqual([true, false])
  })
})
