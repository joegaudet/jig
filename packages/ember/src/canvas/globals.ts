import type { Background, Globals } from '@jig-ts/core'

const GRID =
  'linear-gradient(rgb(128 128 128 / 22%) 1px, transparent 1px), linear-gradient(90deg, rgb(128 128 128 / 22%) 1px, transparent 1px)'

/**
 * Puts the toolbar values on the canvas page: the theme as `data-theme` (and `color-scheme`)
 * on `<html>`, the background and the grid on `<body>`.
 */
export function applyGlobals(doc: Document, globals: Globals, backgrounds: Background[]): void {
  const root = doc.documentElement
  if (globals.theme) {
    root.dataset['theme'] = globals.theme
    root.style.colorScheme = globals.theme === 'dark' ? 'dark' : 'light'
  } else {
    delete root.dataset['theme']
    root.style.colorScheme = ''
  }
  const background = backgrounds.find(item => item.id === globals.background)
  doc.body.style.backgroundColor = background?.value ?? ''
  doc.body.style.backgroundImage = globals.grid ? GRID : ''
  doc.body.style.backgroundSize = globals.grid ? '16px 16px' : ''
}
