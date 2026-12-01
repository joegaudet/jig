import { renderSettled } from '@ember/renderer'
import { _backburner } from '@ember/runloop'
import { getPendingWaiterState } from '@ember/test-waiters'

/** Waiter items that are Jig's own: the phase of the story machine that is in progress. */
let held = 0

/**
 * Runs a phase of the story machine. Switchyard holds a test waiter for the phase, and the
 * phase itself calls `settled()`: without this count it would wait for itself.
 */
export async function holding<T>(work: () => T | Promise<T>): Promise<T> {
  held++
  try {
    return await work()
  } finally {
    held--
  }
}

/** How many operations test waiters wait for now. */
function pendingItems(): number {
  return Object.values(getPendingWaiterState().waiters).reduce<number>(
    (sum, info) => sum + (Array.isArray(info) ? info.length : 1),
    0,
  )
}

/** Whether Ember has work in progress: a run loop, a timer or a test waiter. */
const busy = () =>
  Boolean(_backburner.currentInstance) || _backburner.hasTimers() || pendingItems() > held

/**
 * Resolves when Ember has no more work: the render is complete, and no run loop, timer or
 * test waiter is pending. It is what `settled()` of `@ember/test-helpers` waits for, without
 * a test context. A story with an endless timer is "settled" after `timeout`.
 */
export async function settled(timeout = 2000): Promise<void> {
  const deadline = Date.now() + timeout
  for (;;) {
    await renderSettled()
    if (!busy() || Date.now() > deadline) return
    await new Promise(resolve => setTimeout(resolve, 10))
  }
}
