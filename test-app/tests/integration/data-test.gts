import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render, settled } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { buildRegistry, installNetworkGuard } from '@jig-ts/core'
import type { StoryModule } from '@jig-ts/core'
import { StoryRunner, storyViewFor } from '@jig-ts/ember'
import { runStory } from '@jig-ts/test'
import { storeRecords } from '@jig-ts/warp-drive'
import { NameListHarness } from 'test-app/components/name-list.harness'

const registry = buildRegistry(
  import.meta.glob<StoryModule>('../../app/stories/*.story.gts', { eager: true }),
)

module('Integration | data adapters', function (hooks) {
  setupRenderingTest(hooks)

  async function show(owner: object, name: string) {
    const runner = new StoryRunner({ owner, registry })
    await render(storyViewFor(runner))
    const result = await runStory(runner, name)
    const list = new NameListHarness(ember())
    // The `should` reads again until the backend mock answers.
    await list.status.should.equal('loaded')
    return { runner, result, list }
  }

  test('msw answers the requests of one story, and stops after it', async function (assert) {
    const restore = installNetworkGuard({ block: [/^\/api\//] })
    try {
      const { runner, list } = await show(this.owner, 'Examples/Data/MSW')
      await list.names.should.eql(['Bolt', 'Nut'])
      await runner.clear()
      assert.strictEqual((await fetch('/api/things')).status, 404, 'the guard blocks it again')
    } finally {
      restore()
    }
  })

  test('mirage answers the requests of one story, and shuts down after it', async function (assert) {
    const { runner, list } = await show(this.owner, 'Examples/Data/Mirage')
    await list.names.should.eql(['Ada', 'Grace'])
    await runner.clear()
    assert.notOk((window as { server?: unknown }).server, 'no Mirage server is left')
  })

  test('storeRecords pushes records into the store, and unloads them after the story', async function (assert) {
    const unloaded: string[] = []
    const pushed: unknown[] = []
    this.owner.register('service:store', {
      create: () => ({
        push(document: { data: { id: string } }) {
          pushed.push(document)
          return { id: document.data.id, unloadRecord: () => unloaded.push(document.data.id) }
        },
      }),
    })
    const setup = storeRecords(
      { data: { type: 'user', id: '1' } },
      ({ name }) => ({ data: { type: 'note', id: name } }),
    )
    const cleanup = await setup({ name: 'n1', args: {}, owner: this.owner, element: document.body })
    assert.strictEqual(pushed.length, 2)
    ;(cleanup as () => void)()
    assert.deepEqual(unloaded, ['1', 'n1'])
    await settled()
  })
})
