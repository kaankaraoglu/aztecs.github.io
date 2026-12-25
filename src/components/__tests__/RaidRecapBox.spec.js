import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import RaidRecapBox from '../RaidRecapBox.vue'

const boss = (overrides) => ({
  name: 'Sszorak',
  difficulty: 'heroic',
  killed: true,
  pulls: 1,
  bestPercent: null,
  mythicFlex: false,
  ...overrides,
})
const mountRecap = (overrides = {}) =>
  mount(RaidRecapBox, {
    props: {
      recap: {
        startedAt: '2026-10-18T17:05:00.000Z',
        durationMinutes: 160,
        report: 'https://www.warcraftlogs.com/reports/abc',
        pulls: 16,
        bosses: [
          boss(),
          boss({
            name: "Ula'tek",
            killed: false,
            pulls: 15,
            bestPercent: 12,
            difficulty: 'mythic',
          }),
        ],
        mostDeaths: { name: 'Aerioth', class: 'priest', count: 9 },
        ...overrides,
      },
    },
  })

describe('RaidRecapBox', () => {
  it('shows the date, totals and log link', () => {
    const wrapper = mountRecap()
    expect(wrapper.find('.recap-date').text()).toMatch(/Sun,? 18 Oct/)
    expect(wrapper.find('.recap-summary').text()).toBe('1 boss killed · 16 pulls · 2h 40m')
    expect(wrapper.find('.recap-link').attributes('href')).toContain('/reports/abc')
  })

  it('shows each boss with its result and pulls', () => {
    const [killed, wiped] = mountRecap().findAll('.recap-boss')
    expect(killed.find('.boss-result').attributes('aria-label')).toBe('Killed')
    expect(killed.find('.boss-pulls').text()).toBe('1 pull')
    expect(wiped.find('.boss-result').attributes('aria-label')).toBe('Not killed')
    expect(wiped.find('.boss-pulls').text()).toBe('15 pulls, best 12.0%')
    expect(wiped.find('.boss-difficulty').text()).toBe('Mythic')
  })

  it('labels Mythic Flex bosses', () => {
    const wrapper = mountRecap({ bosses: [boss({ difficulty: 'mythic', mythicFlex: true })] })
    expect(wrapper.find('.boss-difficulty').text()).toBe('Mythic Flex')
  })

  it('names the player with the most deaths, or leaves the line out', () => {
    expect(mountRecap().find('.recap-deaths').text()).toBe('Most deaths: Aerioth, 9')
    expect(mountRecap({ mostDeaths: null }).find('.recap-deaths').exists()).toBe(false)
  })
})
