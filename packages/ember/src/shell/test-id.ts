import { modifier } from 'ember-modifier'

/**
 * Marks an element for harnesses, in the two common conventions: `data-testid="<id>"` and a
 * `data-test-<id>` attribute. A harness finds it with `testId('<id>')` under each of them.
 */
export const tid = modifier((element: Element, [id]: [string]) => {
  element.setAttribute('data-testid', id)
  element.setAttribute(`data-test-${id}`, '')
})
