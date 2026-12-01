import { createServer } from 'miragejs'
import { mirage } from '@jig-ts/mirage'
import NameList from 'test-app/components/name-list'

export const story = {
  name: 'Examples/Data/Mirage',
  setup: mirage(() =>
    createServer({
      environment: 'test',
      routes() {
        this.get('/api/people', () => [{ name: 'Ada' }, { name: 'Grace' }])
      },
    }),
  ),
}

export const template = <template><NameList @url="/api/people" /></template>
