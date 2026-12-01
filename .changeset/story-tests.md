---
'@jig-ts/core': minor
'@jig-ts/ember': minor
'@jig-ts/harnessed': minor
'@jig-ts/test': minor
---

Stories as tests: `jigStoryTests` from `@jig-ts/test` makes one QUnit test for each story,
which fails on a story error, a failed play step or a request with no mock. A harness with
`static states` adds a "Harness state" control that puts the component in each state.
