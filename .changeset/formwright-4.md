---
'@jig-ts/ember': patch
---

Accept Formwright 4. `@jig-ts/ember` accepts `@ember-formwright/ember` at `^2.0.1 || ^4.0.0`. Before, it accepted only `^2.0.1`.

An app that uses the Joinery skin of Formwright 4 now gets one copy of Formwright. The gate passes with Formwright 4.0.0, with no change to the code. The released Formwright 4 accepts only Switchyard `^0.1.0`, so an app on Switchyard 0.8 gets a second copy of Switchyard until the next release of Formwright.
