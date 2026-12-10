# @jig-ts/warp-drive

A story setup for [Jig](https://ember-workbench.dev/jig/).

```gts
import { storeRecords } from '@jig-ts/warp-drive'

export const story = {
  name: 'Users/Card',
  setup: storeRecords({ data: { type: 'user', id: '1', attributes: { name: 'Ada' } } }),
}
```

The records go into the app's `store` service before the story renders, and are unloaded
when the story goes. A function in place of a document gets the story context.
