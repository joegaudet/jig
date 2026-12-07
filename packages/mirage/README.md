# @jig-ts/mirage

A story setup for [Jig](https://ember-workbench.dev/jig/).

```gts
import { createServer } from 'miragejs'
import { mirage } from '@jig-ts/mirage'

export const story = {
  name: 'Examples/People',
  setup: mirage(() =>
    createServer({ environment: 'test', routes() { this.get('/api/people', () => [{ name: 'Ada' }]) } }),
  ),
}
```

The server starts before the story renders and shuts down when the story goes.

A story uses one mock system. A story with harnessed `mocks` (`@jig-ts/harnessed/mock`) and
this setup fails with a clear message.
