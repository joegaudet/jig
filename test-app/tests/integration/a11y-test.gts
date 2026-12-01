import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { checkA11y, highlight } from '@jig-ts/ember'

module('Integration | checkA11y', function (hooks) {
  setupRenderingTest(hooks)

  test('it lists the problems in an element, with selectors for their targets', async function (assert) {
    await render(
      <template>
        <div data-testid="root">
          <button type="button" data-testid="nameless"></button>
          <button type="button">Named</button>
        </div>
      </template>,
    )
    const violations = await checkA11y(document.querySelector('[data-testid="root"]') as HTMLElement)
    const rule = violations.find(v => v.id === 'button-name')
    assert.ok(rule, 'button-name is reported')
    assert.strictEqual(rule?.targets.length, 1)
    assert.strictEqual(document.querySelector(rule!.targets[0]!)?.getAttribute('data-testid'), 'nameless')
    assert.true(rule!.helpUrl.startsWith('https://'))
  })

  test('a known exception is kept apart, with its reason, and the other targets stay problems', async function (assert) {
    await render(
      <template>
        <div data-testid="root">
          <button type="button" class="upstream"></button>
          <button type="button" data-testid="nameless"></button>
        </div>
      </template>,
    )
    const known = [{ rule: 'button-name', selector: '.upstream', reason: 'Upstream draws it so.' }]
    const violations = await checkA11y(document.querySelector('[data-testid="root"]') as HTMLElement, known)
    const rules = violations.filter(v => v.id === 'button-name')
    const open = rules.find(v => !v.known)
    const kept = rules.find(v => v.known)
    assert.strictEqual(open?.targets.length, 1)
    assert.strictEqual(document.querySelector(open!.targets[0]!)?.getAttribute('data-testid'), 'nameless')
    assert.strictEqual(kept?.known, 'Upstream draws it so.')
    assert.true(document.querySelector(kept!.targets[0]!)?.classList.contains('upstream'))
  })

  test('an element with no problems gives an empty list', async function (assert) {
    await render(<template><div data-testid="ok"><button type="button">Save</button></div></template>)
    const violations = await checkA11y(document.querySelector('[data-testid="ok"]') as HTMLElement)
    assert.deepEqual(violations.map(v => v.id), [])
  })

  test('highlight marks the elements of a selector, and null removes the mark', async function (assert) {
    await render(<template><p data-testid="a">A</p><p data-testid="b">B</p></template>)
    highlight(document, '[data-testid="a"]')
    assert.dom('[data-testid="a"]').hasAttribute('data-jig-highlight')
    highlight(document, '[data-testid="b"]')
    assert.dom('[data-testid="a"]').doesNotHaveAttribute('data-jig-highlight')
    assert.dom('[data-testid="b"]').hasAttribute('data-jig-highlight')
    highlight(document, null)
    assert.dom('[data-jig-highlight]').doesNotExist()
    highlight(document, '((not a selector')
    assert.dom('[data-jig-highlight]').doesNotExist('a bad selector marks nothing')
  })
})
