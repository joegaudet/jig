import { module, test } from 'qunit'
import { addFavicon } from '@jig-ts/ember'

module('Integration | favicon', function () {
  test('gives a page with no icon the Jig mark', function (assert) {
    const doc = document.implementation.createHTMLDocument('page')
    addFavicon(doc)
    const link = doc.head.querySelector<HTMLLinkElement>('link[rel="icon"]')
    assert.strictEqual(link?.type, 'image/svg+xml')
    assert.true(link?.href.startsWith('data:image/svg+xml,'), 'an inline SVG')
  })

  test("keeps the page's own icon", function (assert) {
    const doc = document.implementation.createHTMLDocument('page')
    doc.head.innerHTML = '<link rel="shortcut icon" href="/mine.ico">'
    addFavicon(doc)
    assert.strictEqual(doc.head.querySelectorAll('link[rel~="icon"]').length, 1)
    assert.true(doc.head.querySelector<HTMLLinkElement>('link')!.href.endsWith('/mine.ico'))
  })
})
