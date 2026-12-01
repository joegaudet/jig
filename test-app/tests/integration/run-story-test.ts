import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { buildRegistry } from '@jig-ts/core'
import type { StoryModule } from '@jig-ts/core'
import { StoryRunner, storyViewFor } from '@jig-ts/ember'
import { harnessed } from '@jig-ts/harnessed'
import { runStory } from '@jig-ts/test'

const registry = buildRegistry(
  import.meta.glob<StoryModule>('../../app/stories/*.story.gts', { eager: true }),
)

module('Integration | runStory', function (hooks) {
  setupRenderingTest(hooks)

  async function run(owner: object, name: string) {
    const runner = new StoryRunner({ owner, registry, plugins: [harnessed()] })
    await render(storyViewFor(runner))
    return runStory(runner, name)
  }

  test('a story that renders is ok, with or without a play function', async function (assert) {
    assert.deepEqual(await run(this.owner, 'UI/Button'), { name: 'UI/Button', ok: true })
    assert.true((await run(this.owner, 'UI/Counter/Adds twice')).ok)
  })

  test('a story that fails in setup or in play is not ok, with the reason', async function (assert) {
    const broken = await run(this.owner, 'Examples/Broken')
    assert.false(broken.ok)
    assert.true(broken.error?.includes('fails in its setup'))
    assert.deepEqual(await run(this.owner, 'Examples/Failing play'), {
      name: 'Examples/Failing play',
      ok: false,
      error: 'expected 5, saw 1',
    })
  })
})
