# @jig-ts/harnessed

[Jig](https://ember-workbench.dev/jig/) with [harnessed](https://ember-workbench.dev/harnessed/).

- A story names its `harness`, and its `play` function drives the component through it. Each
  harness call is a step in the Interactions panel.
- `JigHarness` drives the Jig shell: select a story, set a control, read the actions log.
  Its panels have harnesses too (`jig.a11y`, `jig.machines`, `jig.source`), and
  `DocsPageHarness` reads a docs page.

```ts
// jig/main.ts
import { harnessed } from '@jig-ts/harnessed'

startJig({ ..., plugins: [harnessed()] })
```

```gts
export const story = {
  name: 'UI/Counter',
  harness: CounterHarness,
  play: async ({ harness }: PlayContext<CounterHarness>) => {
    await harness.add()
  },
}
```

## Mock the backend: `@jig-ts/harnessed/mock`

A story declares its backend with the handlers of
[`@harnessed-ts/mock`](https://ember-workbench.dev/harnessed/), the same handlers that the app's
harnessed tests use. Install `@harnessed-ts/mock` and `@mswjs/interceptors` (optional peers:
an app without mocks does not need them).

```ts
// jig/main.ts, and the story tests
import { harnessedMocks } from '@jig-ts/harnessed/mock'

startJig({ ..., plugins: [harnessed(), harnessedMocks()], mocks: [SessionApi] })
```

```gts
import { http, notFound } from '@jig-ts/harnessed/mock'
import type { MockPlayContext } from '@jig-ts/harnessed/mock'

export const story = {
  name: 'App/User card',
  mocks: [UsersApi],
  mockOptions: { latency: 200 },
  scenarios: { found: [], missing: [http.get('/api/users/:id', () => notFound())] },
  play: async ({ mocks }: MockPlayContext) => {
    await mocks.waitFor('GET /api/users/:id')
  },
}
```

- The mocks install in the canvas before the story renders, and go when the story goes. In
  order: `startJig({ mocks })`, the `get mocks()` of the story's harness, the story's
  `mocks`, then the selected scenario. A later one wins.
- `scenarios` adds a `mockScenario` select control. `mockLatency` and `mockOffline` controls
  come with any story that has mocks. A change installs the mocks again and shows the story
  again.
- `play` receives the mock as `mocks`. `jigStoryTests` gives it too.
- A request that no handler answers fails at the network level. The shell shows it as
  blocked, and the story test fails, as for a request that the network guard blocks.
- The Network panel lists each request: method, path, status, handler and time. A blocked
  request is red.
- A story with `mocks` and an `msw(...)` or `mirage(...)` setup fails: use one mock system.
