---
'@jig-ts/core': minor
'@jig-ts/ember': minor
'@jig-ts/harnessed': minor
'@jig-ts/test': minor
'@jig-ts/msw': patch
'@jig-ts/mirage': patch
---

Harnessed mocks: `harnessedMocks()` from `@jig-ts/harnessed/mock` installs the `mocks` of a
story (the handlers of `@harnessed-ts/mock`) in the canvas before it renders. `scenarios` adds
a `mockScenario` control, `play` receives the mock as `mocks`, and a Network panel lists each
request. `startJig({ mocks })` and `jigStoryTests({ mocks })` give mocks to every story. A
request that no handler answers goes to the network guard. A story with `mocks` and an
`msw(...)` or `mirage(...)` setup fails with a clear message.
