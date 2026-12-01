---
'@jig-ts/harnessed': patch
---

Harnessed mocks answer for the app's own origin only, by default. A request to another host,
such as a Google Fonts stylesheet, is no longer blocked in a story with mocks. A story can set
its own `scope` in `mockOptions`.
