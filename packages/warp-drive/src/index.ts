import type { StoryContext, StorySetup } from '@jig-ts/core'

/** The part of the WarpDrive (ember-data) store that the setup uses. */
export interface Store {
  push(document: unknown): unknown
}

/** A record as the store gives it. */
interface Unloadable {
  unloadRecord(): void
}

type Owner = { lookup(name: string): unknown }

/**
 * A story setup that pushes JSON:API documents into the app's store before the story renders,
 * and unloads those records when the story goes. A function gets the story context.
 *
 *     setup: storeRecords({ data: { type: 'user', id: '1', attributes: { name: 'Ada' } } })
 */
export function storeRecords(
  ...documents: (((context: StoryContext) => unknown) | object)[]
): StorySetup {
  return context => {
    const store = (context.owner as Owner).lookup('service:store') as Store | undefined
    if (!store) throw new Error('storeRecords: the app has no store service.')
    const pushed = documents.flatMap(document => {
      const result = store.push(typeof document === 'function' ? document(context) : document)
      return (Array.isArray(result) ? result : [result]) as Unloadable[]
    })
    return () => {
      for (const record of pushed) record?.unloadRecord?.()
    }
  }
}
