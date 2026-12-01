import { Stage } from '@jig-ts/core'
import type { Args, CanvasMessage } from '@jig-ts/core'
import type { StoryRunner } from './runner.ts'

const PACE = 700
const LOOP_PAUSE = 2200
const CURSOR_STYLE =
  'position: fixed; z-index: 2147483647; width: 18px; height: 18px; margin: -9px 0 0 -9px; border-radius: 50%; ' +
  'background: rgb(245 158 11 / 85%); box-shadow: 0 0 0 4px rgb(245 158 11 / 30%); pointer-events: none; ' +
  'transition: left 450ms ease, top 450ms ease; left: 50%; top: 50%;'
const CAPTION_STYLE =
  'position: fixed; z-index: 2147483647; left: 50%; bottom: 12px; transform: translateX(-50%); max-width: 90%; ' +
  'padding: 6px 12px; border-radius: 999px; font: 13px/1.4 ui-monospace, Menlo, monospace; color: #fff; ' +
  'background: rgb(15 23 42 / 88%); pointer-events: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;'

/**
 * Showcase mode, for `<jig-showcase>`: the play function runs at a pace that a person can
 * follow, a caption names each step, and a cursor moves to each element that the play
 * function uses. The story then starts again. With reduced motion it plays once.
 * Returns the handler for the runner's reports.
 */
export function startShowcase(
  runner: StoryRunner,
  name: string,
  args: Args,
): (message: CanvasMessage) => void {
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  runner.pace = calm ? 0 : PACE

  const caption = document.createElement('div')
  caption.setAttribute('data-jig-caption', '')
  caption.setAttribute('aria-hidden', 'true')
  caption.style.cssText = CAPTION_STYLE
  caption.hidden = true
  const cursor = document.createElement('div')
  cursor.setAttribute('data-jig-cursor', '')
  cursor.setAttribute('aria-hidden', 'true')
  cursor.style.cssText = CURSOR_STYLE
  if (calm) cursor.style.transition = 'none'
  document.body.append(caption, cursor)

  const moveTo = (event: Event) => {
    const target = event.target
    if (!(target instanceof Element) || target === document.documentElement) return
    const box = target.getBoundingClientRect()
    cursor.style.left = `${box.left + box.width / 2}px`
    cursor.style.top = `${box.top + box.height / 2}px`
  }
  document.addEventListener('pointerdown', moveTo, true)
  document.addEventListener('focusin', moveTo, true)

  return message => {
    if (message.type === 'step' && message.step.status === 'pending') {
      caption.textContent = message.step.label
      caption.hidden = false
    }
    if (message.type === 'phase' && message.phase === 'loading') caption.hidden = true
    const done =
      (message.type === 'phase' && message.phase === 'played') || message.type === 'failed'
    if (done && !calm) {
      setTimeout(() => {
        if (runner.machine.matches(Stage.Played) || runner.machine.matches(Stage.Failed)) {
          runner.show(name, args)
        }
      }, LOOP_PAUSE)
    }
  }
}
