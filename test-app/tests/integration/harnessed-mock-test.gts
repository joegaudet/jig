import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { find, render, settled, waitUntil } from '@ember/test-helpers'
import { waitFor } from '@switchyard-ts/core'
import { buildRegistry, installNetworkGuard, Stage } from '@jig-ts/core'
import type { CanvasMessage, NetworkRequest, StoryModule } from '@jig-ts/core'
import { StoryRunner, storyViewFor } from '@jig-ts/ember'
import { harnessed } from '@jig-ts/harnessed'
import { harnessedMocks, http, json, serverError, SCENARIO_CONTROL } from '@jig-ts/harnessed/mock'
import type { MockPlayContext } from '@jig-ts/harnessed/mock'
import { ScopedHarness } from '@harnessed-ts/core'
import { msw } from '@jig-ts/msw'
import NameList from 'test-app/components/name-list'

const people = http.get('/api/things', () => json([{ name: 'Ada' }, { name: 'Grace' }]))
const list = <template><NameList @url="/api/things" /></template>
const other = <template><NameList @url="/api/other" /></template>

/** A harness that gives its backend to each story that names it. */
class PeopleHarness extends ScopedHarness {
  get mocks() {
    return [http.get('/api/things', () => json([{ name: 'From the harness' }]))]
  }
}

const stories: Record<string, StoryModule> = {
  'answered.story.gts': { story: { name: 'Mock/Answered', mocks: [people] }, template: list },
  'unhandled.story.gts': { story: { name: 'Mock/Unhandled', mocks: [people] }, template: other },
  'play.story.gts': {
    story: {
      name: 'Mock/Play',
      mocks: [people],
      play: (async ({ mocks }: MockPlayContext) => {
        await mocks.waitFor('GET /api/things')
        if (mocks.calls('GET /api/things').length !== 1) throw new Error('expected one call')
        if (mocks.lastCall()?.handler !== 'GET /api/things') throw new Error('no handler name')
      }) as (context: never) => Promise<void>,
    },
    template: list,
  },
  'scenarios.story.gts': {
    story: {
      name: 'Mock/Scenarios',
      scenarios: {
        loaded: [people],
        empty: [http.get('/api/things', () => json([]))],
        error: [http.get('/api/things', () => serverError())],
      },
    },
    template: list,
  },
  'mixed.story.gts': {
    story: { name: 'Mock/Mixed', mocks: [people], setup: msw() },
    template: list,
  },
  'harness.story.gts': {
    story: { name: 'Mock/Harness', harness: PeopleHarness },
    template: list,
  },
  'global.story.gts': { story: { name: 'Mock/Global' }, template: list },
}
const registry = buildRegistry(stories)

module('Integration | harnessed mocks', function (hooks) {
  setupRenderingTest(hooks)

  async function stage(owner: object, mocks: unknown[] = []) {
    const reports: CanvasMessage[] = []
    const runner = new StoryRunner({
      owner,
      registry,
      report: message => reports.push(message),
      plugins: [harnessed(), harnessedMocks()],
      mocks,
    })
    await render(storyViewFor(runner))
    const finished = () =>
      waitFor(
        runner.machine,
        m =>
          (m.matches(Stage.Ready) && !m.shouldPlay) || m.matches(Stage.Played) || m.matches(Stage.Failed),
      )
    const show = async (name: string, args = {}) => {
      runner.show(name, args)
      await finished()
      await waitUntil(() => find('[data-testid="list-status"]')?.textContent !== 'loading')
      await settled()
    }
    const requests = () =>
      reports.flatMap(r => (r.type === 'request' ? [r.request] : [])) as NetworkRequest[]
    return { runner, show, finished, requests, reports }
  }

  test('a story whose mock answers: the component gets the data, the panel gets the request', async function (assert) {
    const { runner, show, requests } = await stage(this.owner)
    await show('Mock/Answered')
    assert.false(runner.failed)
    assert.dom('[data-testid="list-status"]').hasText('loaded')
    assert.dom('[data-testid="names"]').hasText('AdaGrace')
    assert.deepEqual(
      requests().map(({ method, url, status, handler }) => ({ method, url, status, handler })),
      [{ method: 'GET', url: '/api/things', status: 200, handler: 'GET /api/things' }],
    )
    await runner.clear()
    runner.machine.stop()
  })

  test('the mock is in this window only while the story is on the stage', async function (assert) {
    const restore = installNetworkGuard({ block: [/^\/api\//] })
    try {
      const { runner, show } = await stage(this.owner)
      await show('Mock/Answered')
      assert.strictEqual((await fetch('/api/things')).status, 200, 'the mock answers')
      await runner.clear()
      assert.strictEqual((await fetch('/api/things')).status, 404, 'the guard blocks it again')
      runner.machine.stop()
    } finally {
      restore()
    }
  })

  test('a request that no handler answers is blocked and reported, with no guard', async function (assert) {
    const { runner, show, reports, requests } = await stage(this.owner)
    await show('Mock/Unhandled')
    assert.true(
      find('[data-testid="list-status"]')?.textContent?.startsWith('failed:'),
      'the request fails at the network level',
    )
    assert.deepEqual(
      reports.flatMap(r => (r.type === 'blocked' ? [`${r.method} ${new URL(r.url).pathname}`] : [])),
      ['GET /api/other'],
    )
    assert.deepEqual(requests(), [], 'the blocked report is its only row')
    await runner.clear()
    runner.machine.stop()
  })

  test('play receives the mock, and asserts on its calls', async function (assert) {
    const { runner, finished } = await stage(this.owner)
    runner.show('Mock/Play')
    await finished()
    assert.true(runner.stage.matches(Stage.Played), runner.machine.error ?? 'played')
    await runner.clear()
    runner.machine.stop()
  })

  test('a scenario change installs the other handlers and renders the story again', async function (assert) {
    const { runner, show } = await stage(this.owner)
    await show('Mock/Scenarios')
    assert.dom('[data-testid="names"]').hasText('AdaGrace')
    const run = runner.run
    runner.setArgs({ [SCENARIO_CONTROL]: 'empty' })
    await waitUntil(() => runner.run > run && runner.stage.matches(Stage.Ready))
    await waitUntil(() => find('[data-testid="list-status"]')?.textContent !== 'loading')
    assert.dom('[data-testid="list-status"]').hasText('loaded')
    assert.dom('[data-testid="names"] li').doesNotExist()
    runner.setArgs({ [SCENARIO_CONTROL]: 'error' })
    await waitUntil(() => find('[data-testid="list-status"]')?.textContent === 'failed: 500')
    assert.dom('[data-testid="list-status"]').hasText('failed: 500')
    await runner.clear()
    runner.machine.stop()
  })

  test('a story with mocks and an msw(...) setup fails with a clear message', async function (assert) {
    const { runner, finished } = await stage(this.owner)
    runner.show('Mock/Mixed')
    await finished()
    assert.true(runner.failed)
    assert.true(
      runner.machine.error?.includes('has `mocks` and the `msw(...)` setup'),
      runner.machine.error ?? '',
    )
    await runner.clear()
    runner.machine.stop()
  })

  test('a harness with `get mocks()` gives its backend to the story', async function (assert) {
    const { runner, show } = await stage(this.owner)
    await show('Mock/Harness')
    assert.dom('[data-testid="names"]').hasText('From the harness')
    await runner.clear()
    runner.machine.stop()
  })

  test('mocks for every story come from the runner options, and a story can override them', async function (assert) {
    const { runner, show } = await stage(this.owner, [
      http.get('/api/things', () => json([{ name: 'Global' }])),
    ])
    await show('Mock/Global')
    assert.dom('[data-testid="names"]').hasText('Global')
    await show('Mock/Answered')
    assert.dom('[data-testid="names"]').hasText('AdaGrace')
    await runner.clear()
    runner.machine.stop()
  })
})
