import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import RaidProgressionBox from '../RaidProgressionBox.vue'

const mockObserve = vi.fn()
const mockDisconnect = vi.fn()

vi.stubGlobal(
  'IntersectionObserver',
  vi.fn(function () {
    this.observe = mockObserve
    this.disconnect = mockDisconnect
    this.unobserve = vi.fn()
  }),
)

describe('RaidProgressionBox', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })
  const mockRaids = [
    {
      name: 'Test Raid',
      bosses: [
        {
          name: 'Boss 1',
          normal: true,
          heroic: false,
          killedAt: '2026-03-18T19:29:48.000Z',
          pullsByDifficulty: { normal: 3 },
          roster: {
            tanks: [{ name: 'Phruity', class: 'druid', spec: 'Guardian' }],
            healers: [{ name: 'Proto', class: 'evoker', spec: 'Preservation' }],
            dps: [{ name: 'Aurielle', class: 'paladin', spec: 'Retribution' }],
          },
        },
        {
          name: 'Boss 2',
          normal: false,
          heroic: false,
          pullsByDifficulty: { normal: 5 },
          bestPercent: 12.3,
        },
      ],
    },
    {
      name: 'Other Raid',
      bosses: [
        {
          name: 'Boss 3',
          normal: true,
          heroic: true,
          pullsByDifficulty: { normal: 2, heroic: 7 },
        },
      ],
    },
  ]

  const mockSummary = { total: 3, normal: 2, heroic: 1, mythic: 0 }

  it('renders all raid instance names', () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    expect(wrapper.text()).toContain('Test Raid')
    expect(wrapper.text()).toContain('Other Raid')
  })

  it('renders all bosses', () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    expect(wrapper.text()).toContain('Boss 1')
    expect(wrapper.text()).toContain('Boss 2')
    expect(wrapper.text()).toContain('Boss 3')
  })

  it('marks killed bosses with active pips', () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    // Boss 1: N active. Boss 3: N + HC active = 3 active pips
    expect(wrapper.findAll('.boss-status .pip.active').length).toBe(3)
  })

  it('dims unkilled bosses', () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    const entries = wrapper.findAll('.boss-entry')
    // Boss 2 is unkilled — should not have .killed class
    expect(entries[1].classes()).not.toContain('killed')
  })

  it('shows kill date and per-difficulty pull counts', () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    expect(wrapper.text()).toContain('March 18th')
    expect(wrapper.text()).toContain('Pulls: 3 N')
    expect(wrapper.text()).toContain('Pulls: 2 N & 7 HC')
  })

  it('shows best percent for unkilled bosses', () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    expect(wrapper.text()).toContain('12.3%')
  })

  it('gives expandable boss rows role=button, tabindex, and aria-expanded', () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    const bossRows = wrapper.findAll('.boss-row')
    // Boss 1 has a roster → should be interactive
    expect(bossRows[0].attributes('role')).toBe('button')
    expect(bossRows[0].attributes('tabindex')).toBe('0')
    expect(bossRows[0].attributes('aria-expanded')).toBe('false')
    // Boss 2 has no roster → should not be interactive
    expect(bossRows[1].attributes('role')).toBeUndefined()
    expect(bossRows[1].attributes('tabindex')).toBeUndefined()
    expect(bossRows[1].attributes('aria-expanded')).toBeUndefined()
  })

  it('labels an unkilled boss roster as a best pull roster', () => {
    const raids = [
      {
        name: 'Test Raid',
        bosses: [
          {
            name: 'Boss 4',
            normal: false,
            heroic: false,
            bestPercent: 8.5,
            roster: {
              tanks: [{ name: 'Phruity', class: 'druid', spec: 'Guardian' }],
              healers: [],
              dps: [],
            },
          },
        ],
      },
    ]
    const wrapper = mount(RaidProgressionBox, {
      props: { raids, summary: { total: 1, normal: 0, heroic: 0, mythic: 0 } },
    })
    const row = wrapper.find('.boss-row')
    expect(row.attributes('role')).toBe('button')
    expect(row.attributes('aria-label')).toBe('Boss 4 best pull roster')
  })

  it('updates aria-expanded to true after toggle', async () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    const bossRow = wrapper.findAll('.boss-row')[0]
    expect(bossRow.attributes('aria-expanded')).toBe('false')
    await bossRow.trigger('click')
    expect(bossRow.attributes('aria-expanded')).toBe('true')
  })

  it('expands roster on Enter keydown', async () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    expect(wrapper.find('.roster-panel').exists()).toBe(false)
    await wrapper.findAll('.boss-row')[0].trigger('keydown.enter')
    expect(wrapper.find('.roster-panel').exists()).toBe(true)
  })

  it('expands roster on Space keydown', async () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    expect(wrapper.find('.roster-panel').exists()).toBe(false)
    await wrapper.findAll('.boss-row')[0].trigger('keydown.space')
    expect(wrapper.find('.roster-panel').exists()).toBe(true)
  })

  it('expands roster grouped by role on click', async () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    expect(wrapper.find('.roster-panel').exists()).toBe(false)

    await wrapper.findAll('.boss-row')[0].trigger('click')

    expect(wrapper.find('.roster-panel').exists()).toBe(true)
    expect(wrapper.findAll('.role-group').length).toBe(3)
    expect(wrapper.text()).toContain('Phruity')
    expect(wrapper.text()).toContain('Proto')
    expect(wrapper.text()).toContain('Aurielle')
  })

  const mythicRaids = [
    {
      name: 'Mythic Raid',
      bosses: [{ name: 'Mythic Boss', normal: true, heroic: true, mythic: true }],
    },
  ]
  const mythicSummary = { total: 1, normal: 1, heroic: 1, mythic: 1 }

  it('labels the mythic pip "M" for a normal mythic raid', () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mythicRaids, summary: mythicSummary },
    })
    const mythicPip = wrapper.find('.boss-status .pip.mythic')
    expect(mythicPip.exists()).toBe(true)
    expect(mythicPip.text()).toBe('M')
    expect(mythicPip.attributes('title')).toBe('Mythic')
  })

  it('labels the mythic pip "MX" for a Mythic Flex raid', () => {
    const wrapper = mount(RaidProgressionBox, {
      props: {
        raids: [{ ...mythicRaids[0], mythicFlex: true }],
        summary: mythicSummary,
      },
    })
    const mythicPip = wrapper.find('.boss-status .pip.mythic')
    expect(mythicPip.text()).toBe('MX')
    expect(mythicPip.attributes('title')).toBe('Mythic Flex')
  })

  it('shows the MX pip for a Mythic Flex raid even with no mythic kills', () => {
    const upcomingFlex = [
      {
        name: 'Sporefall',
        mythicFlex: true,
        bosses: [{ name: 'Rotmire', normal: false, heroic: false, mythic: false }],
      },
    ]
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: upcomingFlex, summary: { total: 1, normal: 0, heroic: 0, mythic: 0 } },
    })
    const mythicPip = wrapper.find('.boss-status .pip.mythic')
    expect(mythicPip.exists()).toBe(true)
    expect(mythicPip.text()).toBe('MX')
    expect(mythicPip.classes()).not.toContain('active')
  })

  it('keeps non-flex raids labelled "M" when shown alongside a Mythic Flex raid', () => {
    const mixed = [
      {
        name: 'Sporefall',
        mythicFlex: true,
        bosses: [{ name: 'Rotmire', normal: false, heroic: false, mythic: true }],
      },
      {
        name: 'Old Tier',
        bosses: [{ name: 'Old Boss', normal: true, heroic: true, mythic: true }],
      },
    ]
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mixed, summary: { total: 2, normal: 1, heroic: 1, mythic: 2 } },
    })
    const pips = wrapper.findAll('.boss-status .pip.mythic')
    expect(pips.map((p) => p.text())).toEqual(['MX', 'M'])
  })

  it('opens raids not cleared on heroic and collapses heroic-cleared ones', () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    expect(wrapper.find('h3.instance-name').exists()).toBe(false)
    const toggles = wrapper.findAll('.instance-toggle')
    expect(toggles.map((t) => t.attributes('aria-expanded'))).toEqual(['true', 'false'])

    const lists = wrapper.findAll('.boss-list')
    expect(lists[0].attributes('style') || '').not.toContain('display: none')
    expect(lists[1].attributes('style')).toContain('display: none')
  })

  it('collapses an open raid on click', async () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    const toggle = wrapper.findAll('.instance-toggle')[0]
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.findAll('.boss-list')[0].attributes('style')).toContain('display: none')
  })

  it('shows per-difficulty kill tallies on a collapsed raid header', () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    const tallies = wrapper.findAll('.instance-toggle')[1].findAll('.pip.tally')
    expect(tallies.map((t) => t.text())).toEqual(['1/1 N', '1/1 HC'])
  })

  it('expands a heroic-cleared raid on click', async () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    const toggle = wrapper.findAll('.instance-toggle')[1]
    await toggle.trigger('click')

    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.findAll('.boss-list')[1].attributes('style') || '').not.toContain(
      'display: none',
    )

    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.findAll('.boss-list')[1].attributes('style')).toContain('display: none')
  })

  it('fills the progress bar with the health taken off, not the health left', () => {
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mockRaids, summary: mockSummary },
    })
    // Boss 2 sits at bestPercent 12.3, so the pull got 87.7% of the way there.
    const bar = wrapper.find('.difficulty-bar')
    expect(bar.attributes('style')).toContain('width: 87.7%')
  })

  it('reserves the mythic tally column for raids that have no mythic tier', () => {
    const mixedRaids = [
      {
        name: 'Flex Raid',
        mythicFlex: true,
        bosses: [{ name: 'Flex Boss', normal: true, heroic: false, mythic: false }],
      },
      {
        name: 'Plain Raid',
        bosses: [{ name: 'Plain Boss', normal: true, heroic: true }],
      },
    ]
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: mixedRaids, summary: { total: 2, normal: 2, heroic: 1, mythic: 0 } },
    })
    // The plain raid gets an empty third pip so its N and HC sit under the
    // flex raid's.
    const tallies = wrapper.findAll('.instance-toggle')[1].findAll('.pip.tally')
    expect(tallies).toHaveLength(3)
    expect(tallies[2].classes()).toContain('placeholder')
    expect(tallies[2].text()).toBe('')
    expect(tallies[2].attributes('aria-hidden')).toBe('true')
  })

  it('uses the "MX" label in pull text for a Mythic Flex raid', () => {
    const flexRaids = [
      {
        name: 'Flex Raid',
        mythicFlex: true,
        bosses: [
          {
            name: 'Flex Boss',
            normal: true,
            heroic: true,
            mythic: true,
            pullsByDifficulty: { normal: 2, heroic: 4, mythic: 9 },
          },
        ],
      },
    ]
    const wrapper = mount(RaidProgressionBox, {
      props: { raids: flexRaids, summary: mythicSummary },
    })
    expect(wrapper.text()).toContain('Pulls: 2 N & 4 HC & 9 MX')
  })

  it('shows the refresh button only when a refresh worker is configured', () => {
    const props = { raids: mockRaids, summary: mockSummary }
    vi.stubEnv('VITE_REFRESH_WORKER_URL', '')
    expect(mount(RaidProgressionBox, { props }).find('.refresh-btn').exists()).toBe(false)
    vi.stubEnv('VITE_REFRESH_WORKER_URL', 'https://worker.test/refresh')
    expect(mount(RaidProgressionBox, { props }).find('.refresh-btn').exists()).toBe(true)
    vi.unstubAllEnvs()
  })
})
