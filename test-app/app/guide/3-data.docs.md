---
title: Guide/Setup and mocks
order: 3
---

`setup` runs before the story renders. It can return a cleanup, which runs when the story
goes. Each story gets its own setup: mocks from one story never reach the next.

| Setup                                  | Package              |
| -------------------------------------- | -------------------- |
| `mockServices(() => ({ session: … }))` | `@jig-ts/ember`      |
| `msw(http.get('/api/x', () => …))`     | `@jig-ts/msw`        |
| `mirage(() => createServer({ … }))`    | `@jig-ts/mirage`     |
| `storeRecords({ data: { … } })`        | `@jig-ts/warp-drive` |

## The network guard

The `block` option of `startJig` names what a story must not reach: an origin, or a pattern
for a path. A blocked request gets a 404 that names it, the shell lists it, and a story test
fails. The guard is under the mocks, so a mocked request never gets to it.
