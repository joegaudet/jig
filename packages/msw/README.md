# @jig-ts/msw

A story setup for [Jig](https://ember-workbench.dev/jig/).

```gts
import { http, HttpResponse } from 'msw'
import { msw } from '@jig-ts/msw'

export const story = {
  name: 'Examples/Things',
  setup: msw(http.get('/api/things', () => HttpResponse.json([{ name: 'Bolt' }]))),
}
```

The handlers run in the page through `@mswjs/interceptors`: no service worker file, so it
works from any folder and in tests. A request that no handler answers goes on to Jig's
network guard.

A story uses one mock system. A story with harnessed `mocks` (`@jig-ts/harnessed/mock`) and
this setup fails with a clear message.
