---
'@jig-ts/core': patch
'@jig-ts/ember': patch
'@jig-ts/harnessed': patch
'@jig-ts/test': patch
---

Accept Harnessed 0.11 and Switchyard 0.8. An app on these versions now gets one copy of each, with no peer conflict.

- `@jig-ts/harnessed` accepts `@harnessed-ts/core`, `@harnessed-ts/dom` and the optional peer `@harnessed-ts/mock` at `^0.10.0 || ^0.11.0`.
- `@jig-ts/core`, `@jig-ts/ember` and `@jig-ts/test` accept `@switchyard-ts/*` at `>=0.5.0 <0.9.0`.

The ranges keep the old versions, so an app on Harnessed 0.10 or Switchyard 0.5 continues to work. The gate passes with Harnessed 0.11.0 and Switchyard 0.8.0. The maintainer can change the ranges to accept only the new versions.
