import { describe, it, expect } from 'vitest'
import { reportFingerprint } from '../report-fingerprint.js'

const a = { code: 'a', fights: [1, 2] }
const b = { code: 'b', fights: [1] }

describe('reportFingerprint', () => {
  it('ignores report order', () => {
    expect(reportFingerprint([a, b], 1)).toBe(reportFingerprint([b, a], 1))
  })

  it('changes with a new report, new fights or a new version', () => {
    const base = reportFingerprint([a], 1)
    expect(reportFingerprint([a, b], 1)).not.toBe(base)
    expect(reportFingerprint([{ ...a, fights: [1, 2, 3] }], 1)).not.toBe(base)
    expect(reportFingerprint([a], 2)).not.toBe(base)
  })
})
