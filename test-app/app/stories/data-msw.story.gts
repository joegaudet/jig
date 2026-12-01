import { http, HttpResponse } from 'msw'
import { msw } from '@jig-ts/msw'
import NameList from 'test-app/components/name-list'

export const story = {
  name: 'Examples/Data/MSW',
  setup: msw(http.get('/api/things', () => HttpResponse.json([{ name: 'Bolt' }, { name: 'Nut' }]))),
}

export const template = <template><NameList @url="/api/things" /></template>
