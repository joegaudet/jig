---
title: Guide/Mock the backend with harnessed
order: 10
---

If your app has [harnessed](https://ember-workbench.dev/harnessed/) tests, a story can use the same
mocks. A story mock and a test mock are then one definition. Install `@harnessed-ts/mock` and
`@mswjs/interceptors`, and add the plugin to the Jig page and to the story tests:

```ts
// jig/main.ts
import { harnessed } from '@jig-ts/harnessed'
import { harnessedMocks } from '@jig-ts/harnessed/mock'

startJig({ ..., block: [/^\/api\//], plugins: [harnessed(), harnessedMocks()] })
```

## Mocks in a story

`mocks` takes what `api.use()` takes: route handlers, API harnesses, MSW handlers and HAR
recordings. `mockOptions` takes the options of `mock()`, for example `latency`.

```gts
import { http, json, notFound } from '@jig-ts/harnessed/mock'
import type { MockPlayContext } from '@jig-ts/harnessed/mock'

export const story = {
  name: 'App/User card',
  mocks: [UsersApi],
  mockOptions: { latency: 200 },
  play: async ({ mocks }: MockPlayContext) => {
    await mocks.waitFor('GET /api/users/:id')
    if (!mocks.lastCall('GET /api/users/:id')) throw new Error('no request')
  },
}
```

The mocks install in the canvas before the story renders, and go when the story goes. They
come from four places. A later one wins:

1. `startJig({ mocks })` and `jigStoryTests({ mocks })`: mocks for every story.
2. The `get mocks()` of the story's `harness`: mocks for each story that names it.
3. The story's `mocks`.
4. The selected scenario.

## Generated mocks

[Millwork codegen](https://ember-workbench.dev/millwork/codegen/) reads an OpenAPI, JSON:API or
GraphQL contract and writes `app/generated/mocks.ts`. That file has an `ApiHarness` for each
tag, a factory for each type and the contract. A story uses them with no other code:

```gts
import { harnesses, openapi, orderFactory } from 'my-app/generated/mocks'

export const story = {
  name: 'Orders/Order card',
  mocks: harnesses,
  mockOptions: {
    openapi,
    state: { orders: [orderFactory.with('shipped').build()], customers: [] },
  },
}
```

The app's tests can use the same `harnesses`. Then the stories and the tests have one mock
definition, and it comes from the contract.

## Scenarios

`scenarios` names sets of mocks. The plugin adds a **Mock scenario** select control, with the
first scenario as the default. A change installs the other set and shows the story again.
Each story with mocks also gets **Mock latency** and **Offline** controls. Open
**Examples/Data/Harnessed** and use its controls.

```gts
export const story = {
  name: 'Examples/Data/Harnessed',
  scenarios: {
    loaded: [http.get('/api/crew', () => json([{ name: 'Ada' }]))],
    empty: [http.get('/api/crew', () => json([]))],
    error: [http.get('/api/crew', () => serverError())],
  },
}
```

## The Network panel and the guard

The **Network** panel lists each request of the story: the method, the path, the status, the
handler that answered and the time. A request that no handler answers fails at the network
level, as the network guard does it: the row is red, the shell lists the request, and the
story test fails. This is true also for a URL that `block` does not name.

The mocks answer for the app's own origin only. A request to another host, such as a font or a
CDN script, goes on as usual. To change that, set `scope` in `mockOptions`, for example
`mockOptions: { scope: ['/api/**', 'https://api.example.com/**'] }`.

## One mock system for each story

`@jig-ts/msw` and `@jig-ts/mirage` stay. A harnessed mock can also run MSW handlers, so use
harnessed mocks when the app already uses harnessed. A story with `mocks` and an `msw(...)` or
`mirage(...)` setup fails with a message that tells you to use one system.
