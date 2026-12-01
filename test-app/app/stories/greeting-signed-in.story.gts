import { mockServices } from '@jig-ts/ember'
import Greeting from 'test-app/components/greeting'

export const story = {
  name: 'App/Greeting/Signed in',
  setup: mockServices(() => ({ session: { user: { name: 'Ada' } } })),
}

export const template = <template><Greeting /></template>
