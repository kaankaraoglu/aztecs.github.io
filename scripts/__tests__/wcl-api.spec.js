import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getToken, graphql, toRealmSlug } from '../wcl-api.js'

describe('toRealmSlug', () => {
  it('splits realms WCL reports with the space removed', () => {
    expect(toRealmSlug('TwistingNether')).toBe('twisting-nether')
    expect(toRealmSlug('DefiasBrotherhood')).toBe('defias-brotherhood')
    expect(toRealmSlug('BurningLegion')).toBe('burning-legion')
  })

  it('splits realms that still carry their space', () => {
    expect(toRealmSlug('Twisting Nether')).toBe('twisting-nether')
    expect(toRealmSlug('Argent Dawn')).toBe('argent-dawn')
  })

  it('drops apostrophes without splitting the name there', () => {
    expect(toRealmSlug("Al'Akir")).toBe('alakir')
    expect(toRealmSlug("Kil'jaeden")).toBe('kiljaeden')
    expect(toRealmSlug("C'Thun")).toBe('cthun')
  })

  it('leaves single-word realms alone', () => {
    expect(toRealmSlug('Kazzak')).toBe('kazzak')
    expect(toRealmSlug('Draenor')).toBe('draenor')
    expect(toRealmSlug('Skullcrusher')).toBe('skullcrusher')
  })
})

describe('rate limiting', () => {
  const limited = () => new Response('', { status: 429, headers: { 'Retry-After': '13' } })
  const ok = (body) => new Response(JSON.stringify(body))

  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv('WCL_CLIENT_ID', 'id')
    vi.stubEnv('WCL_CLIENT_SECRET', 'secret')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('retries the token request after the wait WCL asks for', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(limited())
      .mockResolvedValueOnce(ok({ access_token: 'token' }))
    vi.stubGlobal('fetch', fetchMock)

    const token = getToken()
    await vi.advanceTimersByTimeAsync(12_999)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    await expect(token).resolves.toBe('token')
  })

  it('gives up on the token after three attempts', async () => {
    const fetchMock = vi.fn(async () => limited())
    vi.stubGlobal('fetch', fetchMock)

    const token = getToken()
    await vi.runAllTimersAsync()
    await expect(token).resolves.toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('retries queries, then throws when WCL keeps refusing', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(limited())
      .mockResolvedValueOnce(ok({ data: 1 }))
    vi.stubGlobal('fetch', fetchMock)
    const query = graphql('token', '{}')
    await vi.runAllTimersAsync()
    await expect(query).resolves.toEqual({ data: 1 })

    fetchMock.mockImplementation(async () => limited())
    const failing = expect(graphql('token', '{}')).rejects.toThrow('GraphQL request failed: 429')
    await vi.runAllTimersAsync()
    await failing
  })
})
