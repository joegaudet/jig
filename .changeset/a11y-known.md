---
'@jig-ts/core': minor
'@jig-ts/ember': minor
---

A story can accept a known accessibility problem: `parameters.a11y.known` lists the axe rule, a
selector and the reason. The Accessibility panel shows those targets under "Known exceptions"
and does not count them; every other rule and element stays checked. `checkA11y` takes the list
as its second argument and marks each kept problem with `known`.
