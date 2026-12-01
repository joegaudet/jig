import { module, test } from 'qunit'
import { defaultBackgrounds } from '@jig-ts/core'
import { applyGlobals } from '@jig-ts/ember'

module('Integration | canvas globals', function () {
  const page = () => document.implementation.createHTMLDocument('canvas')

  test('it sets the theme on the root element', function (assert) {
    const doc = page()
    applyGlobals(doc, { theme: 'dark' }, defaultBackgrounds)
    assert.strictEqual(doc.documentElement.dataset['theme'], 'dark')
    assert.strictEqual(doc.documentElement.style.colorScheme, 'dark')
    applyGlobals(doc, {}, defaultBackgrounds)
    assert.strictEqual(doc.documentElement.dataset['theme'], undefined)
    assert.strictEqual(doc.documentElement.style.colorScheme, '')
  })

  test('it sets the background and the grid, and removes them', function (assert) {
    const doc = page()
    applyGlobals(doc, { background: 'dark', grid: true }, defaultBackgrounds)
    assert.strictEqual(doc.body.style.backgroundColor, 'rgb(15, 23, 42)')
    assert.true(doc.body.style.backgroundImage.includes('linear-gradient'))
    applyGlobals(doc, { background: 'none-such' }, defaultBackgrounds)
    assert.strictEqual(doc.body.style.backgroundColor, '')
    assert.strictEqual(doc.body.style.backgroundImage, '')
  })
})
