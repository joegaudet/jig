# @jig-ts/test

[Jig](https://ember-workbench.dev/jig/) stories as tests. Each story becomes one QUnit test in the
app's own test run: it renders, runs its play function, and fails on an error or on a
request that the story did not mock.

```ts
// tests/stories-test.ts
import { jigStoryTests } from '@jig-ts/test'
import { harnessed } from '@jig-ts/harnessed'

jigStoryTests({
  stories: import.meta.glob('../app/**/*.story.{gts,md}', { eager: true }),
  plugins: [harnessed()],
  block: [/^\/api\//],
})
```

A story opts out with `parameters: { test: { skip: true } }`.

With `harnessedMocks()` from `@jig-ts/harnessed/mock` in `plugins`, `play` receives the mock
of the story as `mocks`, and `mocks: [...]` gives mocks to every story, as `startJig({ mocks })`
does on the Jig page.
