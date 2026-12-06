import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { click, render, settled } from '@ember/test-helpers'
import { waitFor } from '@switchyard-ts/core'
import { buildRegistry, Stage } from '@jig-ts/core'
import type { StoryModule } from '@jig-ts/core'
import { checkA11y, StoryRunner, StoryView, withDocs } from '@jig-ts/ember'

const stories = import.meta.glob('../../app/stories/*.story.{gts,md}', { eager: true })
const docs = import.meta.glob('../../app/stories/*.docs.md', { eager: true })

module('Integration | docs pages', function (hooks) {
  setupRenderingTest(hooks)

  test('each folder with stories gets a Docs entry', function (assert) {
    const names = buildRegistry(withDocs(stories, docs) as Record<string, StoryModule>).names
    assert.true(names.includes('UI/Docs'))
    assert.true(names.includes('UI/Counter/Docs'))
    assert.true(names.includes('App/Greeting/Docs'))
    assert.true(names.includes('Markdown/Docs'))
    assert.false(names.includes('Docs'), 'not for stories at the top level')
  })

  test('autodocs off keeps only the folders with a docs file', function (assert) {
    const names = buildRegistry(
      withDocs(stories, docs, { autodocs: false }) as Record<string, StoryModule>,
    ).names
    assert.deepEqual(
      names.filter(name => name.endsWith('/Docs')),
      ['Markdown/Docs', 'UI/Docs'],
    )
  })

  test('a docs page shows the prose, each story, and its controls', async function (assert) {
    const registry = buildRegistry(withDocs(stories, docs) as Record<string, StoryModule>)
    const runner = new StoryRunner({ owner: this.owner, registry })
    await render(<template><StoryView @runner={{runner}} /></template>)
    runner.show('UI/Docs')
    await waitFor(runner.machine, m => m.matches(Stage.Ready))
    await settled()

    assert.dom('[data-jig-docs] h1').hasText('UI')
    assert.dom('[data-jig-docs-prose] strong').hasText('UI')
    assert.dom('[data-jig-docs-story]').exists({ count: 4 }, 'Button, Counter, Disclosure, Link')
    assert.dom('[data-jig-docs-story="UI/Button"] button.demo-button').hasText('Save')
    assert.dom('[data-jig-docs-story="UI/Button"] a').hasAttribute('href', './#/story/UI/Button')
    assert.dom('[data-jig-docs-story="UI/Button"] a').hasAttribute('target', '_top')
    assert.dom('[data-jig-docs-story="UI/Button"] [data-jig-docs-controls] tbody tr').exists({ count: 3 })
    assert
      .dom('[data-jig-docs-story="UI/Button"] [data-jig-docs-controls] tbody tr:first-child')
      .includesText('label')
      .includesText('string')
      .includesText('Save')
    assert.dom('[data-jig-docs-story="UI/Button"] details pre').includesText("name: 'UI/Button'")
  })

  test('a docs page highlights the source of each story, and the code of its prose', async function (assert) {
    await show(this.owner, 'UI/Docs')
    const source = '[data-jig-docs-story="UI/Button"] details pre code'
    assert.dom(`${source} .jig-code-keyword`).exists()
    assert.dom(source).includesText("name: 'UI/Button'")
    await show(this.owner, 'Markdown/Docs')
    assert.dom('[data-jig-docs-prose] pre code.language-gts .jig-code-keyword').exists()
    assert.dom('[data-jig-docs-prose] pre').includesText('<DemoButton @size="sm">Live button</DemoButton>')
  })

  test('the code of a docs page has enough contrast', async function (assert) {
    await show(this.owner, 'Markdown/Docs')
    const page = document.querySelector('[data-jig-docs]') as HTMLElement
    for (const pre of page.querySelectorAll('pre')) pre.closest('details')?.setAttribute('open', '')
    await settled()
    const contrast = (await checkA11y(page)).filter(v => v.id === 'color-contrast')
    assert.deepEqual(contrast, [])
    assert.dom('[data-jig-docs] pre .jig-code-comment, [data-jig-docs] pre .jig-code-keyword').exists()
  })

  test('a story source without highlight from the Vite plugin shows as text', async function (assert) {
    const old = {
      story: { name: 'Old/Plain' },
      template: <template>Plain</template>,
      __jigSource: "export const story = { name: 'Old/Plain' } // <b>",
    }
    const registry = buildRegistry(withDocs({ old }) as Record<string, StoryModule>)
    const runner = new StoryRunner({ owner: this.owner, registry })
    await render(<template><StoryView @runner={{runner}} /></template>)
    runner.show('Old/Docs')
    await waitFor(runner.machine, m => m.matches(Stage.Ready))
    await settled()
    assert.dom('[data-jig-docs-story="Old/Plain"] details pre').hasText(old.__jigSource)
    assert.dom('[data-jig-docs-story="Old/Plain"] details pre span').doesNotExist()
  })

  test('a docs page lists the actions of each story, with their descriptions', async function (assert) {
    await show(this.owner, 'UI/Docs')
    const button = '[data-jig-docs-story="UI/Button"]'
    assert.dom(`${button} [data-jig-docs-actions] caption`).hasText('Actions')
    assert.dom(`${button} [data-jig-docs-actions] tbody tr`).exists({ count: 1 })
    assert
      .dom(`${button} [data-jig-docs-actions] tbody tr`)
      .includesText('onClick')
      .includesText('Called when the button is clicked.')
    assert.dom(`${button} [data-jig-docs-controls] caption`).hasText('Controls')
    const counter = '[data-jig-docs-story="UI/Counter"]'
    assert.dom(`${counter} [data-jig-docs-actions] tbody tr`).exists({ count: 1 })
    assert.dom(`${counter} [data-jig-docs-actions] tbody td:last-child`).hasText('')
    assert
      .dom('[data-jig-docs-story="UI/Disclosure"]')
      .hasAttribute('data-jig-docs-actions-listed', '', 'a story without actions says so too')
    assert.dom('[data-jig-docs-story="UI/Disclosure"] [data-jig-docs-actions]').doesNotExist()
  })

  test('a story with setup is not shown inline: the page links to it', async function (assert) {
    const registry = buildRegistry(withDocs(stories, docs) as Record<string, StoryModule>)
    const runner = new StoryRunner({ owner: this.owner, registry })
    await render(<template><StoryView @runner={{runner}} /></template>)
    runner.show('App/Greeting/Docs')
    await waitFor(runner.machine, m => m.matches(Stage.Ready))
    await settled()
    assert
      .dom('[data-jig-docs-story="App/Greeting/Signed in"]')
      .includesText('This story has a setup')
    assert.dom('[data-jig-docs-story="App/Greeting/Signed out"] [data-testid="greeting"]').exists()
  })

  test('a docs file for a folder with no stories is a page of its own, in its order', function (assert) {
    const guide = {
      a: { title: 'Guide/Testing', order: 2, default: '<p>Tests</p>' },
      b: { title: 'Guide/Install', order: 1, default: '<p>Install</p>' },
    }
    const names = buildRegistry(withDocs(stories, guide) as Record<string, StoryModule>).names
    assert.deepEqual(
      names.filter(name => name.startsWith('Guide')),
      ['Guide/Install', 'Guide/Testing'],
    )
  })

  async function show(owner: object, name: string) {
    const registry = buildRegistry(withDocs(stories, docs) as Record<string, StoryModule>)
    const runner = new StoryRunner({ owner, registry })
    await render(<template><StoryView @runner={{runner}} /></template>)
    runner.show(name)
    await waitFor(runner.machine, m => m.matches(Stage.Ready))
    await settled()
    return registry
  }

  test('a *.story.md story renders with its controls, actions and source', async function (assert) {
    const registry = await show(this.owner, 'Markdown/Badge')
    const module = registry.get('Markdown/Badge')!.module
    assert.deepEqual(Object.keys(module.story.props!.__controls), ['label', 'tone', 'count'])
    assert.dom('[data-testid="badge"]').includesText('New (3)')
    assert.dom('[data-testid="badge"]').hasAttribute('data-tone', 'info')
    await click('[data-testid="badge"] button')
    assert.deepEqual(
      (module.story.actions!.__log as { name: string }[]).map(entry => entry.name),
      ['onDismiss'],
    )
    assert.true(module.__jigSource!.startsWith('---\nname: Markdown/Badge'))
  })

  test('a Kolay-style docs page embeds a story, renders a live block, and shows its code', async function (assert) {
    await show(this.owner, 'Markdown/Docs')
    assert.dom('[data-jig-docs-prose] [data-testid="badge"]').includesText('New (3)')
    assert.dom('[data-jig-docs-prose] [data-jig-docs-live] button.demo-button').hasText('Live button')
    assert.dom('[data-jig-docs-prose] pre').includesText('<DemoButton @size="sm">Live button</DemoButton>')
    assert.dom('[data-jig-docs-prose] code').exists('code is text, not a template')
    assert
      .dom('[data-jig-docs-story="Markdown/Badge"] [data-jig-docs-story-prose] strong')
      .hasText('badge', 'the prose of the story file')
  })
})
