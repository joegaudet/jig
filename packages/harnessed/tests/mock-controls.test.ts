import { describe, expect, it } from 'vitest'
import { MOCK_SYSTEM } from '@jig-ts/core'
import {
  LATENCY_CONTROL,
  mixedMockSystem,
  mockControls,
  mockKey,
  mockOptionsFor,
  mocksFor,
  OFFLINE_CONTROL,
  SCENARIO_CONTROL,
} from '../src/mock-controls'

const users = { name: 'users' }
const orders = { name: 'orders' }
const failing = { name: 'failing' }

describe('mockControls', () => {
  it('adds no control to a story without mocks', () => {
    expect(mockControls({})).toEqual({})
  })

  it('adds latency and offline controls to a story with mocks', () => {
    const controls = mockControls({ mocks: [users], mockOptions: { latency: 200 } })
    expect(Object.keys(controls)).toEqual([LATENCY_CONTROL, OFFLINE_CONTROL])
    expect(controls[LATENCY_CONTROL]).toMatchObject({ type: 'number', defaultValue: 200, min: 0 })
    expect(controls[OFFLINE_CONTROL]).toMatchObject({ type: 'boolean', defaultValue: false })
  })

  it('adds a select of the scenarios, with the first one as the default', () => {
    const controls = mockControls({ scenarios: { loaded: [users], error: [failing] } })
    expect(controls[SCENARIO_CONTROL]).toMatchObject({
      type: 'select',
      defaultValue: 'loaded',
      options: ['loaded', 'error'],
    })
    expect(Object.keys(controls)).toEqual([SCENARIO_CONTROL, LATENCY_CONTROL, OFFLINE_CONTROL])
  })
})

describe('mocksFor', () => {
  it('puts the global mocks first, then the story mocks, then the selected scenario', () => {
    const story = { mocks: [users], scenarios: { loaded: [orders], error: [failing] } }
    expect(mocksFor(story, { [SCENARIO_CONTROL]: 'error' }, [orders])).toEqual([
      orders,
      users,
      failing,
    ])
  })

  it('uses the first scenario when the args select none, or one that is not there', () => {
    const story = { scenarios: { loaded: [orders], error: [failing] } }
    expect(mocksFor(story, {}, [])).toEqual([orders])
    expect(mocksFor(story, { [SCENARIO_CONTROL]: 'gone' }, [])).toEqual([orders])
  })
})

describe('mockOptionsFor', () => {
  const guard = () => {}

  it('uses the given unhandled policy, and takes the latency control', () => {
    expect(
      mockOptionsFor({ mockOptions: { latency: 200 } }, { [LATENCY_CONTROL]: 50 }, guard),
    ).toEqual({ onUnhandled: guard, latency: 50 })
  })

  it("is responsible for the app's own origin only, so a font or a CDN is not blocked", () => {
    expect(mockOptionsFor({}, {}, guard, 'http://localhost:4200')).toEqual({
      onUnhandled: guard,
      scope: 'http://localhost:4200/**',
    })
  })

  it('keeps the options of the story, and its own onUnhandled', () => {
    const own = () => {}
    expect(
      mockOptionsFor({ mockOptions: { onUnhandled: own, scope: '/api/**' } }, {}, guard),
    ).toEqual({
      onUnhandled: own,
      scope: '/api/**',
    })
  })
})

describe('mixedMockSystem', () => {
  const tagged = (system: string) => Object.assign(() => {}, { [MOCK_SYSTEM]: system })

  it('names the other mock system of a story that also has mocks', () => {
    expect(mixedMockSystem({ mocks: [users], setup: tagged('msw') })).toBe('msw')
    expect(
      mixedMockSystem({ scenarios: { a: [users] }, setup: [() => {}, tagged('mirage')] }),
    ).toBe('mirage')
  })

  it('is undefined when the story uses one system', () => {
    expect(mixedMockSystem({ setup: tagged('msw') })).toBeUndefined()
    expect(mixedMockSystem({ mocks: [users], setup: () => {} })).toBeUndefined()
  })
})

describe('mockKey', () => {
  const story = { mocks: [users], scenarios: { loaded: [orders], error: [failing] } }

  it('is the same for the default args and for no args', () => {
    expect(mockKey(story, {})).toBe(
      mockKey(story, {
        [SCENARIO_CONTROL]: 'loaded',
        [LATENCY_CONTROL]: 0,
        [OFFLINE_CONTROL]: false,
      }),
    )
  })

  it('changes with the scenario, the latency and offline', () => {
    const base = mockKey(story, {})
    expect(mockKey(story, { [SCENARIO_CONTROL]: 'error' })).not.toBe(base)
    expect(mockKey(story, { [LATENCY_CONTROL]: 100 })).not.toBe(base)
    expect(mockKey(story, { [OFFLINE_CONTROL]: true })).not.toBe(base)
  })
})
