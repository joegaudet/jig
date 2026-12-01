import { http, json, serverError } from '@jig-ts/harnessed/mock'
import type { MockPlayContext } from '@jig-ts/harnessed/mock'
import NameList from 'test-app/components/name-list'

const people = http.get('/api/crew', () => json([{ name: 'Ada' }, { name: 'Grace' }]))

export const story = {
  name: 'Examples/Data/Harnessed',
  // The same handlers as the app's harnessed tests use. Each scenario is a set of mocks.
  scenarios: {
    loaded: [people],
    empty: [http.get('/api/crew', () => json([]))],
    error: [http.get('/api/crew', () => serverError())],
  },
  play: async ({ mocks, step }: MockPlayContext) => {
    await step('the list asks for the crew once', async () => {
      await mocks.waitFor('GET /api/crew')
      const calls = mocks.calls('GET /api/crew').length
      if (calls !== 1) throw new Error(`expected 1 request, saw ${calls}`)
    })
  },
}

export const template = <template><NameList @url="/api/crew" /></template>
