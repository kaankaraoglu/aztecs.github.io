import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { useSplashText } from '../useSplashText'

const Host = {
  setup: useSplashText,
  template: '<p>{{ currentSplash }}</p>',
}

describe('useSplashText', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('never shows the same message twice in a row, across reshuffles', async () => {
    const wrapper = mount(Host)
    await wrapper.vm.$nextTick()
    let previous = wrapper.text()
    for (let i = 0; i < 60; i++) {
      await vi.advanceTimersByTimeAsync(3000)
      const current = wrapper.text()
      if (i > 0) expect(current).not.toBe(previous)
      previous = current
    }
  })

  it('stays on one message when reduced motion is preferred', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const wrapper = mount(Host)
    await wrapper.vm.$nextTick()
    const first = wrapper.text()
    await vi.advanceTimersByTimeAsync(10_000)
    expect(first).not.toBe('')
    expect(wrapper.text()).toBe(first)
  })

  it('leaves no timers running after unmount', async () => {
    const wrapper = mount(Host)
    await vi.advanceTimersByTimeAsync(3100)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
