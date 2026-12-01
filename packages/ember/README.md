# @jig-ts/ember

[Jig](https://joegaudet.com/jig/) for Ember apps: the shell, the canvas and the story helpers.

```ts
// jig/main.ts
import { startJig } from '@jig-ts/ember'
import '@jig-ts/ember/jig.css'
import compatModules from '@embroider/virtual/compat-modules'
import App from 'my-app/app'
import config from 'my-app/config/environment'

startJig({
  App,
  config,
  modules: compatModules,
  stories: import.meta.glob('../app/**/*.story.gts', { eager: true }),
})
```

Full guide: https://joegaudet.com/jig/guide/
