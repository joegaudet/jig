import type { A11yViolation } from '@jig-ts/core'

/**
 * Rules about a whole page. A story is one part of a page, so they only add noise: a
 * component is not "outside a landmark" in the app that uses it.
 */
const PAGE_RULES = ['region', 'landmark-one-main', 'page-has-heading-one', 'bypass']

/** Checks an element with axe-core. axe loads on the first call, in the canvas only. */
export async function checkA11y(element: HTMLElement): Promise<A11yViolation[]> {
  const { default: axe } = await import('axe-core')
  const results = await axe.run(element, {
    rules: Object.fromEntries(PAGE_RULES.map(id => [id, { enabled: false }])),
    resultTypes: ['violations'],
  })
  return results.violations.map(violation => ({
    id: violation.id,
    impact: violation.impact ?? 'minor',
    help: violation.help,
    helpUrl: violation.helpUrl,
    // The last selector of a target is the one in the element's own document.
    targets: violation.nodes.map(node => String(node.target.at(-1))),
  }))
}

const MARK = 'data-jig-highlight'
const STYLE_ID = 'jig-highlight-style'

/** Marks the elements of `selector` with an outline, and removes the mark before. */
export function highlight(doc: Document, selector: string | null): void {
  for (const element of doc.querySelectorAll(`[${MARK}]`)) element.removeAttribute(MARK)
  if (!selector) return
  if (!doc.getElementById(STYLE_ID)) {
    const style = doc.createElement('style')
    style.id = STYLE_ID
    style.textContent = `[${MARK}] { outline: 3px solid #f59e0b !important; outline-offset: 2px !important; }`
    doc.head.append(style)
  }
  let elements: Element[]
  try {
    elements = [...doc.querySelectorAll(selector)]
  } catch {
    return
  }
  for (const element of elements) element.setAttribute(MARK, '')
  elements[0]?.scrollIntoView({ block: 'nearest' })
}
