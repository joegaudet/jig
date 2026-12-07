# @jig-ts/ember

[Jig](https://ember-workbench.dev/jig/) for Ember apps: the shell, the canvas and the story helpers.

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
  stories: import.meta.glob('../app/**/*.story.{gts,md}', { eager: true }),
})
```

A story is a `*.story.gts` file, or a `*.story.md` file with its controls in the front matter
and its template in a `gts` fence. A `*.docs.md` page is a template: `<Story @name="UI/Button" />`
shows a live story in it.

Full guide: https://ember-workbench.dev/jig/guide/
